import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getClip, getDb, getProject, nowIso } from '@/lib/db';
import { jsonError, previewUnavailable, sameOrigin } from '@/lib/http';
import { toJobDTO } from '@/lib/serialize';
import { enqueueJob } from '@/lib/worker';
import type { JobRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const clip = getClip(id);
  if (!clip || clip.user_id !== user.id) return jsonError(404, 'Clip not found.');
  const project = getProject(clip.project_id);
  if (!project) return jsonError(404, 'Project not found.');

  const db = getDb();
  const active = db
    .prepare("SELECT * FROM jobs WHERE clip_id = ? AND type = 'render' AND status IN ('queued','running') ORDER BY created_at DESC LIMIT 1")
    .get(clip.id) as JobRow | undefined;
  if (active) {
    return NextResponse.json({ job: toJobDTO(active), alreadyRunning: true }, { status: 202 });
  }
  const runningCount = (
    db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE user_id = ? AND type = 'render' AND status IN ('queued','running')").get(user.id) as { n: number }
  ).n;
  if (runningCount >= 4) {
    return jsonError(429, 'You already have 4 exports in progress. Wait for one to finish.');
  }

  db.prepare("UPDATE clips SET status = 'rendering', error = NULL, updated_at = ? WHERE id = ?").run(nowIso(), clip.id);
  const job = enqueueJob({ type: 'render', userId: user.id, projectId: clip.project_id, clipId: clip.id });
  return NextResponse.json({ job: toJobDTO(job) }, { status: 202 });
}
