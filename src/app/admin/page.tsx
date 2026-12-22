import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { isAdmin, requireUser, toPublicUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getAdminMetrics } from '@/lib/metrics';
import { getPlan, PLANS } from '@/lib/plans';
import { billingEnabled } from '@/lib/stripe';
import { COST_MODEL, getUsageSummary } from '@/lib/usage';

export const metadata: Metadata = { title: 'Admin' };
export const dynamic = 'force-dynamic';

function money(n: number, digits = 0): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

function fmtBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${bytes} B`;
}

const JOB_PILL: Record<string, string> = {
  done: 'pill-good',
  failed: 'pill-bad',
  running: 'pill-accent',
  queued: 'pill-neutral',
};

export default async function AdminPage() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  const metrics = getAdminMetrics();
  const usage = getUsageSummary(user.id, user.plan);
  const stripeReady = billingEnabled();
  const maxPlanCount = Math.max(1, ...metrics.planCounts.map((p) => p.count));
  const contactMessages = getDb()
    .prepare('SELECT id, name, email, topic, message, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 25')
    .all() as { id: string; name: string; email: string; topic: string; message: string; created_at: string }[];
  const contactTotal = (getDb().prepare('SELECT COUNT(*) AS n FROM contact_messages').get() as { n: number }).n;

  const cards: { label: string; value: string; sub?: string }[] = [
    { label: 'MRR', value: money(metrics.mrr), sub: 'Active Stripe subscriptions × list price' },
    { label: 'ARR', value: money(metrics.mrr * 12), sub: 'MRR × 12' },
    { label: 'Paying accounts', value: String(metrics.payingUsers), sub: metrics.arpa !== null ? `${money(metrics.arpa, 2)} average per account` : 'No paid accounts yet' },
    {
      label: 'Gross margin (est.)',
      value: metrics.grossMarginPct !== null ? `${metrics.grossMarginPct}%` : '—',
      sub: `COGS estimate ${money(metrics.estimatedCogsUsd, 2)} this month`,
    },
    { label: 'Accounts', value: String(metrics.usersTotal), sub: `${metrics.usersThisMonth} joined in ${metrics.monthLabel}` },
    { label: 'Studio activity', value: `${metrics.projectsTotal} videos`, sub: `${metrics.clipsTotal} clips · ${metrics.renderedClips} exported` },
  ];

  return (
    <div className="min-h-screen">
      <AppHeader user={toPublicUser(user)} usage={usage} active="admin" />
      <main className="mx-auto max-w-[1180px] px-4 pb-24 pt-8 sm:px-6">
        <span className="eyebrow">Internal</span>
        <h1 className="mt-2 text-[2rem] font-[640] leading-[1.05] tracking-[-0.04em] sm:text-[2.5rem]">Business dashboard</h1>
        <p className="mt-2 max-w-[680px] text-sm leading-relaxed text-muted">
          Every number here is read live from this deployment&apos;s database. Nothing is mocked. MRR only counts subscriptions that
          Stripe marks active or trialing; manual plan changes are not counted as revenue.
        </p>
        {!stripeReady ? (
          <div className="mt-4 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">
            Stripe is not connected on this deployment. MRR stays at $0 until keys are set and a customer checks out.
          </div>
        ) : null}

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{card.label}</p>
              <p className="mt-2 text-[2rem] font-semibold leading-none tracking-[-0.04em]">{card.value}</p>
              {card.sub ? <p className="mt-2 text-xs leading-relaxed text-muted">{card.sub}</p> : null}
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Plans & usage */}
          <section className="card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Accounts by plan</h2>
            <div className="mt-4 space-y-3">
              {PLANS.map((plan) => {
                const count = metrics.planCounts.find((p) => p.plan === plan.id)?.count ?? 0;
                return (
                  <div key={plan.id} className="flex items-center gap-3 text-sm">
                    <span className="w-16 font-medium">{plan.name}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${Math.round((count / maxPlanCount) * 100)}%`, minWidth: count > 0 ? 6 : 0 }}
                      />
                    </span>
                    <span className="w-8 text-right tabular-nums text-muted">{count}</span>
                  </div>
                );
              })}
            </div>

            <h2 className="mt-8 text-sm font-semibold uppercase tracking-[0.1em] text-muted">Usage in {metrics.monthLabel}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Credits used</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{metrics.sourceMinutes}</dd>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Video minutes exported</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{metrics.renderMinutes}</dd>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Estimated COGS (model)</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{money(metrics.estimatedCogsUsd, 2)}</dd>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Jobs failed, last 30 days</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {metrics.failedJobs30d} <span className="text-sm font-normal text-muted">of {metrics.totalJobs30d}</span>
                </dd>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Projects this month</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{metrics.projectsThisMonth}</dd>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <dt className="text-xs text-muted">Video storage used</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{fmtBytes(metrics.storageBytes)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              COGS = (analysis minutes × ${COST_MODEL.analysisPerMinuteUsd.toFixed(3)}) + (exported seconds × $
              {COST_MODEL.renderPerSecondUsd.toFixed(4)}), using the same model stored on each usage record. Change the env vars
              COST_ANALYSIS_PER_MINUTE and COST_RENDER_PER_SECOND once you measure real infrastructure costs.
            </p>
          </section>

          {/* Recent jobs */}
          <section className="card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Recent jobs</h2>
            {metrics.recentJobs.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No jobs yet. Upload a video to see pipeline activity here.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--line)]">
                {metrics.recentJobs.map((job) => (
                  <li key={job.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {job.type === 'analyze' ? 'Analyze & clip' : 'Render export'}
                        <span className="ml-2 text-xs font-normal text-muted">{new Date(job.created_at).toLocaleString()}</span>
                      </p>
                      {job.error ? <p className="mt-1 line-clamp-2 break-words text-xs text-bad">{job.error}</p> : null}
                    </div>
                    <span className={`pill ${JOB_PILL[job.status] ?? 'pill-neutral'}`}>{job.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Recent accounts */}
        <section className="card mt-6 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Newest accounts</h2>
          {metrics.recentUsers.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No accounts yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                    <th className="py-2 pr-4 font-semibold">Email</th>
                    <th className="py-2 pr-4 font-semibold">Name</th>
                    <th className="py-2 pr-4 font-semibold">Plan</th>
                    <th className="py-2 pr-4 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.recentUsers.map((u) => (
                    <tr key={u.email} className="border-b border-line last:border-b-0">
                      <td className="py-2.5 pr-4">{u.email}</td>
                      <td className="py-2.5 pr-4 text-ink-2">{u.name}</td>
                      <td className="py-2.5 pr-4">
                        <span className="pill pill-neutral">{getPlan(u.plan).name}</span>
                      </td>
                      <td className="py-2.5 pr-4 text-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Contact messages */}
        <section className="card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Contact messages</h2>
            <span className="pill pill-neutral">{contactTotal} total</span>
          </div>
          {contactMessages.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No messages yet. Messages sent from /contact land here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {contactMessages.map((m) => (
                <li key={m.id} className="py-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-accent">{m.topic}</span>
                    <span className="font-medium">{m.name || 'No name'}</span>
                    <a href={`mailto:${m.email}`} className="link text-muted">
                      {m.email}
                    </a>
                    <span className="ml-auto text-xs text-muted">{new Date(m.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-ink-2">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
