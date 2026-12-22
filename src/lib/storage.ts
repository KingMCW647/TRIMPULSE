import fs from 'node:fs';
import path from 'node:path';
import { dataDir } from './db';

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.m4v', '.webm', '.mkv']);

export function storagePaths() {
  const root = dataDir();
  return {
    root,
    uploads: path.join(root, 'uploads'),
    renders: path.join(root, 'renders'),
    posters: path.join(root, 'posters'),
    tmp: path.join(root, 'tmp'),
  };
}

export function ensureStorage(): void {
  const p = storagePaths();
  for (const dir of [p.uploads, p.renders, p.posters, p.tmp]) {
    fs.mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  }
}

export function videoExtension(filename: string): string | null {
  const ext = path.extname(filename || '').toLowerCase();
  return VIDEO_EXTENSIONS.has(ext) ? ext : null;
}

export function sourceFilePath(projectId: string, ext: string): string {
  return path.join(storagePaths().uploads, `${projectId}${ext}`);
}

export function renderFilePath(userId: string, clipId: string): string {
  const dir = path.join(storagePaths().renders, userId);
  fs.mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  return path.join(dir, `${clipId}.mp4`);
}

export function posterFilePath(clipId: string): string {
  return path.join(storagePaths().posters, `${clipId}.jpg`);
}

export function makeTmpDir(prefix: string): string {
  const dir = path.join(storagePaths().tmp, `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  return dir;
}

export function removeQuietly(target: string | null | undefined): void {
  if (!target) return;
  try {
    fs.rmSync(/* turbopackIgnore: true */ target, { recursive: true, force: true });
  } catch {
    // best effort cleanup
  }
}

/** Resolve a stored relative path inside the data directory; null if it escapes. */
export function resolveStoredPath(relativePath: string): string | null {
  const root = path.resolve(storagePaths().root);
  const resolved = path.resolve(root, relativePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

export function toStoredPath(absolutePath: string): string {
  return path.relative(storagePaths().root, absolutePath);
}
