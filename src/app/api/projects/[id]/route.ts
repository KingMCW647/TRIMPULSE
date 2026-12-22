import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getProject, listClips, nowIso } from '@/lib/db';
import { jsonError, previewUnavailable, sameOrigin } from '@/lib/http';
import { toClipDTO, toJobDTO, toProjectDTO } from '@/lib/serialize';
import { posterFilePath, removeQuietly, renderFilePath, resolveStoredPath } from '@/lib/storage';
import type { JobRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const project = getProject(id);
  if (!project || project.user_id !== user.id) return jsonError(404, 'Project not found.');
  const clips = listClips(project.id);
  const job = getDb()
    .prepare("SELECT * FROM jobs WHERE project_id = ? AND type = 'analyze' ORDER BY created_at DESC LIMIT 1")
    .get(project.id) as JobRow | undefined;
  return NextResponse.json({
    project: toProjectDTO(project, clips.length),
    clips: clips.map(toClipDTO),
    job: job ? toJobDTO(job) : null,
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const project = getProject(id);
  if (!project || project.user_id !== user.id) return jsonError(404, 'Project not found.');

  const db = getDb();
  const clips = listClips(project.id);
  const sourceAbs = resolveStoredPath(project.source_path);
  db.transaction(() => {
    db.prepare("UPDATE jobs SET status = 'failed', error = 'Project deleted', finished_at = ? WHERE project_id = ? AND status IN ('queued','running')").run(nowIso(), project.id);
    db.prepare('DELETE FROM clips WHERE project_id = ?').run(project.id);
    db.prepare('DELETE FROM projects WHERE id = ?').run(project.id);
  })();

  removeQuietly(sourceAbs);
  for (const clip of clips) {
    removeQuietly(renderFilePath(user.id, clip.id));
    removeQuietly(posterFilePath(clip.id));
  }
  return NextResponse.json({ ok: true });
}
