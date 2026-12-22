import 'server-only';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

export interface ProbeInfo {
  durationSec: number;
  width: number;
  height: number;
  hasAudio: boolean;
  videoCodec: string | null;
  audioCodec: string | null;
  sizeBytes: number;
}

interface SpawnResult {
  stdout: string;
  stderr: string;
}

function spawnBinary(bin: string, args: string[], opts: { cwd?: string; timeoutMs?: number } = {}): Promise<SpawnResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: opts.cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const maxBuffer = 32 * 1024 * 1024;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`Process timed out after ${opts.timeoutMs}ms`));
    }, opts.timeoutMs ?? 10 * 60 * 1000);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < maxBuffer) stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
      if (stderr.length > 20000) stderr = stderr.slice(-20000);
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.trim().split('\n').slice(-4).join(' | ').slice(-600)}`));
    });
  });
}

export function ffmpegBin(): string {
  if (!ffmpegPath) throw new Error('ffmpeg binary is not available');
  return ffmpegPath;
}

export function ffprobeBin(): string {
  return ffprobeStatic.path;
}

export async function runFfmpeg(args: string[], opts: { cwd?: string; timeoutMs?: number } = {}): Promise<void> {
  await spawnBinary(ffmpegBin(), ['-hide_banner', '-nostdin', ...args], opts);
}

export async function probeVideo(file: string): Promise<ProbeInfo> {
  const { stdout } = await spawnBinary(
    ffprobeBin(),
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file],
    { timeoutMs: 30000 }
  );
  const data = JSON.parse(stdout) as {
    format?: { duration?: string; size?: string };
    streams?: {
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      duration?: string;
      side_data_list?: { rotation?: number }[];
      tags?: { rotate?: string };
    }[];
  };
  const streams = data.streams ?? [];
  const video = streams.find((s) => s.codec_type === 'video');
  const audio = streams.find((s) => s.codec_type === 'audio');
  if (!video || !video.width || !video.height) {
    throw new Error('This file has no readable video track.');
  }
  let width = video.width;
  let height = video.height;
  const rotationRaw = video.side_data_list?.find((d) => typeof d.rotation === 'number')?.rotation ?? Number(video.tags?.rotate ?? 0);
  if (Math.abs(rotationRaw) % 180 === 90) {
    [width, height] = [height, width];
  }
  const durationSec = Number(data.format?.duration ?? video.duration ?? 0);
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error('Could not read the video length.');
  }
  return {
    durationSec,
    width,
    height,
    hasAudio: Boolean(audio),
    videoCodec: video.codec_name ?? null,
    audioCodec: audio?.codec_name ?? null,
    sizeBytes: Number(data.format?.size ?? 0),
  };
}

export async function extractAudio(source: string, wavOut: string): Promise<void> {
  await runFfmpeg(['-y', '-loglevel', 'error', '-i', source, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wavOut], {
    timeoutMs: 5 * 60 * 1000,
  });
}
