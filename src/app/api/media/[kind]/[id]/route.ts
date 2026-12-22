import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { getCurrentUser } from '@/lib/auth';
import { getClip, getProject } from '@/lib/db';
import { jsonError, previewUnavailable } from '@/lib/http';
import { resolveStoredPath } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MIME_BY_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
};

function streamResponse(filePath: string, mime: string, cache: string, req: Request, downloadName?: string | null): Response {
  const stat = fs.statSync(/* turbopackIgnore: true */ filePath);
  const size = stat.size;
  const headers = new Headers({
    'Content-Type': mime,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
  });
  if (downloadName) {
    const safe = downloadName.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 80) || 'download';
    headers.set('Content-Disposition', `attachment; filename="${safe}"`);
  }

  const range = req.headers.get('range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match) {
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    let start: number;
    let end: number;
    if (match[1] === '' && match[2] !== '') {
      // suffix range: last N bytes
      const suffix = Number(match[2]);
      start = Math.max(0, size - suffix);
      end = size - 1;
    } else {
      start = Number(match[1] || 0);
      end = match[2] === '' ? size - 1 : Math.min(size - 1, Number(match[2]));
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    const stream = fs.createReadStream(/* turbopackIgnore: true */ filePath, { start, end });
    return new Response(Readable.toWeb(stream) as unknown as ReadableStream, { status: 206, headers });
  }

  headers.set('Content-Length', String(size));
  const stream = fs.createReadStream(/* turbopackIgnore: true */ filePath);
  return new Response(Readable.toWeb(stream) as unknown as ReadableStream, { status: 200, headers });
}

export async function GET(req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { kind, id } = await ctx.params;
  const url = new URL(req.url);
  const wantDownload = url.searchParams.get('dl') === '1';

  let filePath: string | null = null;
  let mime = 'application/octet-stream';
  let cache = 'private, no-store';
  let downloadName: string | null = null;

  if (kind === 'source') {
    const project = getProject(id);
    if (!project || project.user_id !== user.id) return jsonError(404, 'File not found.');
    filePath = resolveStoredPath(project.source_path);
    mime = MIME_BY_EXT[path.extname(project.source_path).toLowerCase()] || 'video/mp4';
    cache = 'private, no-store';
  } else if (kind === 'render') {
    const clip = getClip(id);
    if (!clip || clip.user_id !== user.id || !clip.output_path) return jsonError(404, 'File not found.');
    filePath = resolveStoredPath(clip.output_path);
    mime = 'video/mp4';
    cache = 'private, max-age=0, must-revalidate';
    if (wantDownload) downloadName = `${clip.title.slice(0, 60) || 'trimpulse-clip'}.mp4`;
  } else if (kind === 'poster') {
    const clip = getClip(id);
    if (!clip || clip.user_id !== user.id || !clip.poster_path) return jsonError(404, 'File not found.');
    filePath = resolveStoredPath(clip.poster_path);
    mime = 'image/jpeg';
    cache = 'private, max-age=300';
    if (wantDownload) downloadName = `${clip.title.slice(0, 60) || 'trimpulse-clip'}-cover.jpg`;
  } else {
    return jsonError(404, 'File not found.');
  }

  if (!filePath || !fs.existsSync(/* turbopackIgnore: true */ filePath)) return jsonError(404, 'File not found.');
  return streamResponse(filePath, mime, cache, req, downloadName);
}
