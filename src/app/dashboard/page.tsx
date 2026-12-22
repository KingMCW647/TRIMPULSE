import type { Metadata } from 'next';
import { AppHeader } from '@/components/AppHeader';
import { DashboardClient } from '@/components/DashboardClient';
import { requireUser, toPublicUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { toProjectDTO } from '@/lib/serialize';
import type { ProjectRow } from '@/lib/types';
import { getUsageSummary } from '@/lib/usage';

export const metadata: Metadata = { title: 'Projects' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await requireUser();
  const usage = getUsageSummary(user.id, user.plan);
  const rows = getDb()
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM clips c WHERE c.project_id = p.id) AS clip_count
       FROM projects p WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT 100`
    )
    .all(user.id) as (ProjectRow & { clip_count: number })[];
  const projects = rows.map((r) => toProjectDTO(r, r.clip_count));

  return (
    <div className="min-h-screen">
      <AppHeader user={toPublicUser(user)} usage={usage} active="dashboard" />
      <DashboardClient initialProjects={projects} user={toPublicUser(user)} usage={usage} />
    </div>
  );
}
