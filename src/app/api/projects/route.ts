import { NextResponse } from 'next/server';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import fs from 'node:fs';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getProject, nowIso, uid } from '@/lib/db';
import { probeVideo } from '@/lib/ffmpeg';
import { jsonError, previewUnavailable, sameOrigin } from '@/lib/http';
import { getPlan } from '@/lib/plans';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { toProjectDTO } from '@/lib/serialize';
import { ensureStorage, removeQuietly, sourceFilePath, toStoredPath, videoExtension } from '@/lib/storage';
import { creditsForDuration, creditsUsedThisMonth, getStorageUsedBytes, recordUsage } from '@/lib/usage';
import { enqueueJob } from '@/lib/worker';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const rows = getDb()
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM clips c WHERE c.project_id = p.id) AS clip_count
       FROM projects p WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT 100`
    )
    .all(user.id) as (import('@/lib/types').ProjectRow & { clip_count: number })[];
  return NextResponse.json({ projects: rows.map((r) => toProjectDTO(r, r.clip_count)) });
}

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to upload videos.');
  const ipLimit = rateLimit(`upload-ip:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!ipLimit.ok) return jsonError(429, 'Too many uploads from this connection. Try again soon.');
  const userLimit = rateLimit(`upload:${user.id}`, 10, 10 * 60 * 1000);
  if (!userLimit.ok) return jsonError(429, `Too many uploads. Try again in ${userLimit.retryAfterSec} seconds.`);

  const plan = getPlan(user.plan);
  const maxBytes = plan.maxUploadMB * 1024 * 1024;
  const declaredLength = Number(req.headers.get('content-length') || 0);
  if (declaredLength && declaredLength > maxBytes + 2 * 1024 * 1024) {
    return jsonError(413, `Files on the ${plan.name} plan can be at most ${plan.maxUploadMB} MB.`);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, 'Upload the video as multipart form data.');
  }
  const file = form.get('file');
  const titleField = form.get('title');
  if (!(file instanceof File)) return jsonError(400, 'Choose a video file to upload.');
  const ext = videoExtension(file.name);
  if (!ext) return jsonError(415, 'Use an MP4, MOV, M4V, WebM or MKV file.');
  if (file.size <= 0) return jsonError(400, 'That file is empty.');
  if (file.size > maxBytes) return jsonError(413, `Files on the ${plan.name} plan can be at most ${plan.maxUploadMB} MB.`);

  const storageUsed = getStorageUsedBytes(user.id);
  if (storageUsed + file.size > plan.storageGB * 1e9) {
    return jsonError(413, `Storage is full (${plan.storageGB} GB on ${plan.name}). Delete an old project or upgrade your plan.`, {
      code: 'storage_full',
    });
  }

  ensureStorage();
  const projectId = uid();
  const absPath = sourceFilePath(projectId, ext);
  try {
    await pipeline(Readable.fromWeb(file.stream() as never), fs.createWriteStream(/* turbopackIgnore: true */ absPath));
  } catch (err) {
    removeQuietly(absPath);
    console.error('[upload] write failed', err);
    return jsonError(500, 'The upload was interrupted. Try again.');
  }

  let probe;
  try {
    probe = await probeVideo(absPath);
  } catch (err) {
    removeQuietly(absPath);
    console.warn('[upload] probe failed', err instanceof Error ? err.message : err);
    return jsonError(422, 'We could not read this video. Try an MP4 (H.264) file.');
  }

  if (probe.durationSec < 2) {
    removeQuietly(absPath);
    return jsonError(422, 'That video is too short. Upload at least 2 seconds.');
  }
  if (probe.durationSec > plan.maxSourceMinutes * 60) {
    removeQuietly(absPath);
    return jsonError(413, `Uploads on ${plan.name} can be up to ${plan.maxSourceMinutes} minutes. This one is ${Math.ceil(probe.durationSec / 60)} minutes.`);
  }

  const minutes = creditsForDuration(probe.durationSec);
  const used = creditsUsedThisMonth(user.id);
  const remaining = Math.max(0, plan.credits - used);
  if (minutes > remaining) {
    removeQuietly(absPath);
    return jsonError(402, `This upload needs ${minutes} credits and you have ${remaining} left this month.`, {
      code: 'insufficient_credits',
      needed: minutes,
      remaining,
    });
  }

  const titleFromFile = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  const title = (typeof titleField === 'string' && titleField.trim() ? titleField.trim().slice(0, 100) : titleFromFile) || 'Untitled video';
  const now = nowIso();
  const db = getDb();
  db.prepare(
    `INSERT INTO projects (id, user_id, title, original_name, source_path, size_bytes, mime, duration_sec, width, height, has_audio, status, progress, progress_message, credits_used, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploaded', 0.01, 'Waiting in queue', ?, ?, ?)`
  ).run(
    projectId,
    user.id,
    title,
    file.name.slice(0, 200),
    toStoredPath(absPath),
    file.size,
    file.type || 'video/mp4',
    probe.durationSec,
    probe.width,
    probe.height,
    probe.hasAudio ? 1 : 0,
    minutes,
    now,
    now
  );
  recordUsage({ userId: user.id, kind: 'source_minute', quantity: minutes, unitCostUsd: 0, meta: { projectId } });
  const job = enqueueJob({ type: 'analyze', userId: user.id, projectId });
  return NextResponse.json({ project: toProjectDTO(getProject(projectId)!, 0), jobId: job.id }, { status: 201 });
}
