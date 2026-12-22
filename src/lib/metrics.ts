import 'server-only';
import { getDb } from './db';
import { getInterval, getPlan, monthlyEquivalent } from './plans';
import { monthWindow } from './usage';

export interface AdminMetrics {
  usersTotal: number;
  usersThisMonth: number;
  planCounts: { plan: string; count: number }[];
  payingUsers: number;
  mrr: number;
  arpa: number | null;
  monthLabel: string;
  projectsTotal: number;
  projectsThisMonth: number;
  clipsTotal: number;
  renderedClips: number;
  sourceMinutes: number;
  renderMinutes: number;
  estimatedCogsUsd: number;
  grossMarginPct: number | null;
  failedJobs30d: number;
  totalJobs30d: number;
  storageBytes: number;
  recentJobs: { id: string; type: string; status: string; message: string; error: string | null; created_at: string }[];
  recentUsers: { email: string; name: string; plan: string; role: string; created_at: string }[];
}

export function getAdminMetrics(): AdminMetrics {
  const db = getDb();
  const now = new Date();
  const { startIso, endIso } = monthWindow(now);
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const usersTotal = (db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n;
  const usersThisMonth = (db.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at >= ?').get(startIso) as { n: number }).n;
  const planCounts = db.prepare('SELECT plan, COUNT(*) AS count FROM users GROUP BY plan ORDER BY count DESC').all() as {
    plan: string;
    count: number;
  }[];

  const activeSubs = db
    .prepare("SELECT plan, billing_interval, COUNT(*) AS count FROM subscriptions WHERE status IN ('active','trialing') GROUP BY plan, billing_interval")
    .all() as { plan: string; billing_interval: string; count: number }[];
  const payingUsers = activeSubs.reduce((n, r) => n + r.count, 0);
  // Normalise every subscription to its monthly value (weekly and yearly included).
  const mrrRaw = activeSubs.reduce(
    (sum, r) => sum + monthlyEquivalent(getPlan(r.plan), getInterval(r.billing_interval)) * r.count,
    0
  );
  const mrr = Math.round(mrrRaw * 100) / 100;
  const arpa = payingUsers > 0 ? mrr / payingUsers : null;

  const projectsTotal = (db.prepare('SELECT COUNT(*) AS n FROM projects').get() as { n: number }).n;
  const projectsThisMonth = (db.prepare('SELECT COUNT(*) AS n FROM projects WHERE created_at >= ?').get(startIso) as { n: number }).n;
  const clipsTotal = (db.prepare('SELECT COUNT(*) AS n FROM clips').get() as { n: number }).n;
  const renderedClips = (db.prepare("SELECT COUNT(*) AS n FROM clips WHERE status = 'rendered'").get() as { n: number }).n;

  const usageRows = db
    .prepare(
      `SELECT kind, SUM(quantity) AS qty, SUM(quantity * unit_cost_usd) AS cost
       FROM usage_events WHERE created_at >= ? AND created_at < ? GROUP BY kind`
    )
    .all(startIso, endIso) as { kind: string; qty: number; cost: number }[];
  let sourceMinutes = 0;
  let renderSeconds = 0;
  let cogs = 0;
  for (const row of usageRows) {
    if (row.kind === 'source_minute' || row.kind === 'refund_minute') sourceMinutes += row.qty;
    if (row.kind === 'render_second') renderSeconds += row.qty;
    if (row.kind === 'analysis_minute' || row.kind === 'render_second') cogs += row.cost;
  }
  const estimatedCogsUsd = Math.round(cogs * 100) / 100;
  const grossMarginPct = mrr > 0 ? Math.round(((mrr - estimatedCogsUsd) / mrr) * 1000) / 10 : null;

  const since30 = new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString();
  const jobRows = db
    .prepare('SELECT status, COUNT(*) AS n FROM jobs WHERE created_at >= ? GROUP BY status')
    .all(since30) as { status: string; n: number }[];
  const totalJobs30d = jobRows.reduce((n, r) => n + r.n, 0);
  const failedJobs30d = jobRows.filter((r) => r.status === 'failed').reduce((n, r) => n + r.n, 0);

  const storageBytes = (db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS n FROM projects').get() as { n: number }).n;
  const recentJobs = db
    .prepare('SELECT id, type, status, message, error, created_at FROM jobs ORDER BY created_at DESC LIMIT 12')
    .all() as AdminMetrics['recentJobs'];
  const recentUsers = db
    .prepare('SELECT email, name, plan, role, created_at FROM users ORDER BY created_at DESC LIMIT 8')
    .all() as AdminMetrics['recentUsers'];

  return {
    usersTotal,
    usersThisMonth,
    planCounts,
    payingUsers,
    mrr,
    arpa,
    monthLabel,
    projectsTotal,
    projectsThisMonth,
    clipsTotal,
    renderedClips,
    sourceMinutes: Math.round(sourceMinutes * 10) / 10,
    renderMinutes: Math.round((renderSeconds / 60) * 10) / 10,
    estimatedCogsUsd,
    grossMarginPct,
    failedJobs30d,
    totalJobs30d,
    storageBytes,
    recentJobs,
    recentUsers,
  };
}
