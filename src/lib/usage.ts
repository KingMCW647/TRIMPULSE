import { getDb } from './db';
import { getPlan } from './plans';

/**
 * Internal cost model used for unit-economics estimates (the admin dashboard
 * labels these as estimates). Both numbers are conservative assumptions for
 * CPU-only local processing; override with env vars after measuring on your
 * own hardware.
 */
export const COST_MODEL = {
  analysisPerMinuteUsd: Number(process.env.COST_ANALYSIS_PER_MINUTE ?? 0.02),
  renderPerSecondUsd: Number(process.env.COST_RENDER_PER_SECOND ?? 0.0025),
};

export interface UsageSummary {
  planId: string;
  credits: number;
  used: number;
  remaining: number;
  renderSeconds: number;
  estimatedCogsUsd: number;
  periodStart: string;
  resetsAt: string;
}

export function monthWindow(now = new Date()): { startIso: string; endIso: string; resetsAt: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { startIso: start.toISOString(), endIso: end.toISOString(), resetsAt: end.toISOString() };
}

export function creditsForDuration(durationSec: number): number {
  return Math.max(1, Math.ceil(durationSec / 60));
}

export function recordUsage(input: {
  userId: string;
  kind: 'source_minute' | 'analysis_minute' | 'render_second';
  quantity: number;
  unitCostUsd: number;
  meta?: Record<string, unknown>;
  createdAt?: string;
}): void {
  getDb()
    .prepare(
      'INSERT INTO usage_events (user_id, kind, quantity, unit_cost_usd, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      input.userId,
      input.kind,
      input.quantity,
      input.unitCostUsd,
      JSON.stringify(input.meta ?? {}),
      input.createdAt ?? new Date().toISOString()
    );
}

export function getUsageSummary(userId: string, planId: string): UsageSummary {
  const plan = getPlan(planId);
  const { startIso, endIso, resetsAt } = monthWindow();
  const rows = getDb()
    .prepare(
      `SELECT kind, SUM(quantity) AS qty, SUM(quantity * unit_cost_usd) AS cost
       FROM usage_events WHERE user_id = ? AND created_at >= ? AND created_at < ? GROUP BY kind`
    )
    .all(userId, startIso, endIso) as { kind: string; qty: number; cost: number }[];

  let used = 0;
  let renderSeconds = 0;
  let cogs = 0;
  for (const row of rows) {
    if (row.kind === 'source_minute' || row.kind === 'refund_minute') used += row.qty;
    if (row.kind === 'render_second') renderSeconds += row.qty;
    // Source minutes are the billing unit; compute cost is tracked separately.
    if (row.kind === 'analysis_minute' || row.kind === 'render_second') cogs += row.cost;
  }
  return {
    planId: plan.id,
    credits: plan.credits,
    used,
    remaining: Math.max(0, plan.credits - used),
    renderSeconds,
    estimatedCogsUsd: Math.round(cogs * 10000) / 10000,
    periodStart: startIso,
    resetsAt,
  };
}

export function creditsUsedThisMonth(userId: string): number {
  const { startIso, endIso } = monthWindow();
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(quantity), 0) AS qty FROM usage_events
       WHERE user_id = ? AND kind IN ('source_minute', 'refund_minute') AND created_at >= ? AND created_at < ?`
    )
    .get(userId, startIso, endIso) as { qty: number };
  return row.qty;
}

/**
 * Returns the credits charged for a failed upload to the user's monthly
 * balance. Idempotent per project: a second call for the same project is a
 * no-op.
 */
export function refundProjectCredits(userId: string, projectId: string, minutes: number): boolean {
  if (minutes <= 0) return false;
  const db = getDb();
  const existing = db
    .prepare("SELECT meta_json FROM usage_events WHERE user_id = ? AND kind = 'refund_minute'")
    .all(userId) as { meta_json: string }[];
  for (const row of existing) {
    try {
      if ((JSON.parse(row.meta_json) as { projectId?: string }).projectId === projectId) return false;
    } catch {
      // ignore malformed rows
    }
  }
  db.prepare(
    'INSERT INTO usage_events (user_id, kind, quantity, unit_cost_usd, meta_json, created_at) VALUES (?, ?, ?, 0, ?, ?)'
  ).run(userId, 'refund_minute', -Math.abs(minutes), JSON.stringify({ projectId }), new Date().toISOString());
  return true;
}

export function getStorageUsedBytes(userId: string): number {
  const row = getDb()
    .prepare('SELECT COALESCE(SUM(size_bytes), 0) AS total FROM projects WHERE user_id = ?')
    .get(userId) as { total: number };
  return row.total;
}
