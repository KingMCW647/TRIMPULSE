import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StudioClient } from '@/components/StudioClient';
import { requireUser, toPublicUser } from '@/lib/auth';
import { getDb, getProject, listClips } from '@/lib/db';
import { getPlan } from '@/lib/plans';
import { toClipDTO, toJobDTO, toProjectDTO } from '@/lib/serialize';
import type { JobRow } from '@/lib/types';
import { getUsageSummary } from '@/lib/usage';

export const metadata: Metadata = { title: 'Studio' };
export const dynamic = 'force-dynamic';

export default async function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const project = getProject(id);
  if (!project || project.user_id !== user.id) notFound();

  const clips = listClips(project.id);
  const job = getDb()
    .prepare("SELECT * FROM jobs WHERE project_id = ? AND type = 'analyze' ORDER BY created_at DESC LIMIT 1")
    .get(project.id) as JobRow | undefined;
  const plan = getPlan(user.plan);
  const usage = getUsageSummary(user.id, user.plan);

  return (
    <StudioClient
      initialProject={toProjectDTO(project, clips.length)}
      initialClips={clips.map(toClipDTO)}
      initialJob={job ? toJobDTO(job) : null}
      user={toPublicUser(user)}
      watermark={plan.watermark}
      usage={usage}
    />
  );
}
