import 'server-only';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Transcript, TranscriptSegment, Word } from './types';

const execFileAsync = promisify(execFile);

/**
 * Interpreter to run the worker with. `npm run dev` and `npm run start` put
 * worker/.venv/bin first on PATH, so plain `python3` resolves to the project
 * virtualenv when it exists. Set PYTHON_BIN to point at a specific Python.
 *
 * No concrete virtualenv path is written here on purpose: a path string in
 * bundled code makes the bundler trace the virtualenv, whose python entry is a
 * symlink that points outside the project.
 */
function pythonCommand(): string {
  return process.env.PYTHON_BIN || 'python3';
}

async function runWorker(python: string, script: string, wavPath: string, model: string): Promise<string> {
  const { stdout } = await execFileAsync(python, [script, wavPath, model], {
    timeout: 15 * 60 * 1000,
    maxBuffer: 64 * 1024 * 1024,
    env: {
      ...process.env,
      PYTHONIOENCODING: 'utf-8',
      HF_HUB_DISABLE_PROGRESS_BARS: '1',
      TOKENIZERS_PARALLELISM: 'false',
    },
  });
  return stdout;
}

/**
 * Runs faster-whisper locally (CPU, int8). Returns null when the worker is not
 * installed or fails, so the caller can fall back to a time-based draft.
 */
export async function transcribeAudio(wavPath: string): Promise<Transcript | null> {
  if (process.env.TRANSCRIBE_DISABLED === '1') return null;
  const script = path.join(process.cwd(), 'worker', 'transcribe.py');
  const model = process.env.WHISPER_MODEL || 'base.en';

  let stdout: string;
  try {
    stdout = await runWorker(pythonCommand(), script, wavPath, model);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[transcribe] local transcription failed:', message.slice(0, 400));
    return null;
  }

  try {
    const parsed = JSON.parse(stdout) as {
      language?: string;
      duration?: number;
      segments?: { start?: number; end?: number; text?: string; words?: { start?: number; end?: number; word?: string }[] }[];
    };
    const segments: TranscriptSegment[] = [];
    for (const seg of parsed.segments ?? []) {
      const start = Number(seg.start);
      const end = Number(seg.end);
      const text = String(seg.text ?? '').trim();
      if (!text || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
      const words: Word[] = (seg.words ?? [])
        .map((w) => ({ start: Number(w.start), end: Number(w.end), word: String(w.word ?? '').trim() }))
        .filter((w) => w.word && Number.isFinite(w.start) && Number.isFinite(w.end) && w.end >= w.start);
      if (words.length === 0) {
        const tokens = text.split(/\s+/);
        const step = (end - start) / Math.max(1, tokens.length);
        tokens.forEach((token, i) => {
          words.push({ start: start + i * step, end: start + (i + 1) * step, word: token });
        });
      }
      segments.push({ start, end, text, words });
    }
    if (segments.length === 0) return null;
    return {
      language: parsed.language ?? 'en',
      duration: Number(parsed.duration ?? segments[segments.length - 1].end),
      segments,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[transcribe] could not read worker output:', message.slice(0, 400));
    return null;
  }
}
