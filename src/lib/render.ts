import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { buildAss } from './captions';
import { runFfmpeg } from './ffmpeg';
import { makeTmpDir, removeQuietly } from './storage';
import type { Aspect, CaptionPage, CaptionStyleId, ClipSettings } from './types';

export interface RenderClipInput {
  sourcePath: string;
  outputPath: string;
  posterPath: string;
  clipStart: number;
  clipEnd: number;
  captions: CaptionPage[];
  settings: ClipSettings;
  width: number;
  height: number;
  aspect: Aspect;
  watermark: boolean;
  hasAudio: boolean;
  musicPath: string | null;
}

export interface RenderClipResult {
  durationSec: number;
  width: number;
  height: number;
}

const FONT_FILES: [string, string][] = [
  ['Anton-Regular.ttf', 'Anton-Regular.ttf'],
  ['BarlowCondensed-Bold.ttf', 'BarlowCondensed-Bold.ttf'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCondensed-ExtraBold.ttf'],
  ['InterTight-Variable.ttf', 'InterTight.ttf'],
];

function aspectLabel(aspect: Aspect): Aspect {
  return aspect === '1:1' || aspect === '16:9' ? aspect : '9:16';
}

/**
 * Renders one clip with FFmpeg: crop/scale to the target frame, burn captions
 * from ASS, mix the music bed with automatic ducking, then grab a poster frame.
 */
export async function renderClip(input: RenderClipInput): Promise<RenderClipResult> {
  const {
    sourcePath,
    outputPath,
    posterPath,
    clipStart,
    clipEnd,
    captions,
    settings,
    width,
    height,
    aspect,
    watermark,
    hasAudio,
    musicPath,
  } = input;

  const duration = Math.max(0.5, clipEnd - clipStart);
  const tmpDir = makeTmpDir('render');
  const fontsDir = path.join(tmpDir, 'fonts');
  fs.mkdirSync(/* turbopackIgnore: true */ fontsDir, { recursive: true });
  const publicFonts = path.join(process.cwd(), 'public', 'fonts');
  for (const [src, dest] of FONT_FILES) {
    fs.copyFileSync(/* turbopackIgnore: true */ path.join(publicFonts, src), path.join(fontsDir, dest));
  }

  const safeAspect = aspectLabel(aspect);
  const captionStyle: CaptionStyleId = settings.captionStyle;
  const needsAss = settings.captionsOn || watermark;
  if (needsAss) {
    const ass = buildAss({
      pages: captions,
      width,
      height,
      aspect: safeAspect,
      style: captionStyle,
      clipStart,
      clipEnd,
      captionsOn: settings.captionsOn,
      watermark,
    });
    fs.writeFileSync(/* turbopackIgnore: true */ path.join(tmpDir, 'subs.ass'), ass, 'utf8');
  }

  const fx = Math.min(1, Math.max(0, settings.focusX));
  const fy = 0.42;
  const useMusic = Boolean(musicPath);
  const musicVolume = Math.min(1, Math.max(0, settings.musicVolume));

  try {
    const filters: string[] = [];
    const videoChain = [
      `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase`,
      `crop=${width}:${height}:(iw-ow)*${fx.toFixed(4)}:(ih-oh)*${fy.toFixed(4)}`,
      'setsar=1',
      'fps=30',
      'format=yuv420p',
      ...(needsAss ? ['subtitles=subs.ass:fontsdir=fonts'] : []),
    ].join(',');
    filters.push(`${videoChain}[vout]`);

    const audioFormat = 'aformat=sample_rates=48000:channel_layouts=stereo';
    // Limit peaks, then normalize to about -14 LUFS so every export has a
    // consistent, platform-friendly loudness.
    const master = 'alimiter=limit=0.95:level=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000';
    let audioOut: string[] = [];

    if (hasAudio && useMusic) {
      const fadeStart = Math.max(0, duration - 1.6).toFixed(3);
      filters.push(`[0:a]${audioFormat},highpass=f=80,asplit=2[voice][voiceKey]`);
      filters.push(
        `[1:a]${audioFormat},atrim=duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${musicVolume.toFixed(3)},afade=t=in:st=0:d=0.25,afade=t=out:st=${fadeStart}:d=1.5[mus]`
      );
      if (settings.duckMusic) {
        // Music is the main input and the voice is the sidechain key, so the
        // bed dips under speech. The voice is split because a filter pad can
        // only feed one consumer.
        filters.push('[mus][voiceKey]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350:knee=4[duck]');
        filters.push(
          `[voice][duck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,${master}[aout]`
        );
      } else {
        filters.push(
          `[voice][mus]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,${master}[aout]`
        );
      }
      audioOut = ['-map', '[aout]'];
    } else if (hasAudio) {
      filters.push(`[0:a]${audioFormat},highpass=f=80,${master}[aout]`);
      audioOut = ['-map', '[aout]'];
    } else if (useMusic) {
      const fadeStart = Math.max(0, duration - 1.6).toFixed(3);
      filters.push(
        `[1:a]${audioFormat},atrim=duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${musicVolume.toFixed(3)},afade=t=in:st=0:d=0.25,afade=t=out:st=${fadeStart}:d=1.5,${master}[aout]`
      );
      audioOut = ['-map', '[aout]'];
    }

    const args: string[] = ['-y', '-loglevel', 'error', '-ss', clipStart.toFixed(3), '-t', duration.toFixed(3), '-i', sourcePath];
    if (useMusic && musicPath) {
      args.push('-stream_loop', '-1', '-i', musicPath);
    }
    args.push(
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[vout]',
      ...audioOut,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '21',
      '-pix_fmt',
      'yuv420p',
      '-r',
      '30'
    );
    if (audioOut.length > 0) {
      args.push('-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2');
    }
    args.push('-movflags', '+faststart', '-t', duration.toFixed(3), outputPath);

    await runFfmpeg(args, { cwd: tmpDir, timeoutMs: 8 * 60 * 1000 });

    // Poster frame from the finished output (about 1 second in).
    const posterAt = Math.min(Math.max(0.2, duration * 0.25), 1.2);
    const posterWidth = Math.min(720, width);
    await runFfmpeg(
      ['-y', '-loglevel', 'error', '-ss', posterAt.toFixed(2), '-i', outputPath, '-frames:v', '1', '-q:v', '3', '-vf', `scale=${posterWidth}:-2`, posterPath],
      { cwd: tmpDir, timeoutMs: 60000 }
    );

    return { durationSec: duration, width, height };
  } finally {
    removeQuietly(tmpDir);
  }
}
