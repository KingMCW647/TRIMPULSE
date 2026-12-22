import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getClip, getDb, nowIso } from '@/lib/db';
import { jsonError, previewUnavailable, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { normalizeSettings, parseCaptions, parseSettings, sanitizeCaptions, toClipDTO, toJobDTO } from '@/lib/serialize';
import type { ClipSettings, JobRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const clip = getClip(id);
  if (!clip || clip.user_id !== user.id) return jsonError(404, 'Clip not found.');
  const job = getDb()
    .prepare("SELECT * FROM jobs WHERE clip_id = ? AND type = 'render' ORDER BY created_at DESC LIMIT 1")
    .get(clip.id) as JobRow | undefined;
  return NextResponse.json({ clip: toClipDTO(clip), job: job ? toJobDTO(job) : null });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const clip = getClip(id);
  if (!clip || clip.user_id !== user.id) return jsonError(404, 'Clip not found.');
  const limit = rateLimit(`clip-patch:${user.id}`, 240, 60 * 1000);
  if (!limit.ok) return jsonError(429, 'Saving too fast. Try again in a moment.');

  const body = await readJson<{
    title?: unknown;
    hook?: unknown;
    description?: unknown;
    captions?: unknown;
    settings?: unknown;
  }>(req);
  if (!body) return jsonError(400, 'Send a JSON body.');

  const sets: string[] = [];
  const params: unknown[] = [];
  let renderAffecting = false;

  if (typeof body.title === 'string') {
    const title = body.title.replace(/\s+/g, ' ').trim().slice(0, 120);
    if (title && title !== clip.title) {
      sets.push('title = ?');
      params.push(title);
    }
  }
  if (typeof body.hook === 'string') {
    const hook = body.hook.replace(/\s+/g, ' ').trim().slice(0, 300);
    if (hook !== clip.hook) {
      sets.push('hook = ?');
      params.push(hook);
    }
  }
  if (typeof body.description === 'string') {
    const description = body.description.replace(/\r\n/g, '\n').trim().slice(0, 1200);
    if (description !== clip.description) {
      sets.push('description = ?');
      params.push(description);
    }
  }
  if (body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)) {
    const prev = parseSettings(clip);
    const next = normalizeSettings(body.settings as Partial<ClipSettings>, prev, clip.start_sec, clip.end_sec);
    if (JSON.stringify(next) !== JSON.stringify(prev)) {
      sets.push('settings_json = ?');
      params.push(JSON.stringify(next));
      renderAffecting = true;
    }
  }
  if (Array.isArray(body.captions)) {
    const prevCaptions = parseCaptions(clip);
    const nextCaptions = sanitizeCaptions(body.captions, prevCaptions, clip.start_sec, clip.end_sec);
    if (JSON.stringify(nextCaptions) !== JSON.stringify(prevCaptions)) {
      sets.push('captions_json = ?');
      params.push(JSON.stringify(nextCaptions));
      renderAffecting = true;
    }
  }

  if (sets.length === 0) {
    return NextResponse.json({ clip: toClipDTO(clip), saved: false });
  }
  if (renderAffecting && clip.status === 'rendered') {
    // The exported file no longer matches the edit.
    sets.push("status = 'draft'");
  }
  sets.push('updated_at = ?');
  params.push(nowIso(), clip.id);
  getDb().prepare(`UPDATE clips SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  return NextResponse.json({ clip: toClipDTO(getClip(clip.id)!), saved: true });
}
