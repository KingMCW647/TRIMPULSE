import 'server-only';
import { getDb, getUserById, nowIso } from './db';
import { getPlan, isBillingInterval, isPlanId } from './plans';
import type { UserRow } from './types';

export interface SubscriptionRow {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: string;
  status: string;
  billing_interval: string;
  current_period_end: string | null;
  updated_at: string;
}

export function getSubscription(userId: string): SubscriptionRow | undefined {
  return getDb().prepare('SELECT * FROM subscriptions WHERE user_id = ?').get(userId) as SubscriptionRow | undefined;
}

/**
 * Applies a subscription state to the user's plan. Active and trialing
 * subscriptions grant the paid plan; canceled / unpaid / incomplete_expired
 * subscriptions move the account back to Free.
 */
export function applySubscription(input: {
  userId: string;
  plan: string;
  status: string;
  customerId?: string | null;
  subscriptionId?: string | null;
  interval?: string | null;
  currentPeriodEnd?: string | null;
}): UserRow | undefined {
  const db = getDb();
  const user = getUserById(input.userId);
  if (!user) return undefined;
  const now = nowIso();
  const existing = getSubscription(input.userId);
  const active = input.status === 'active' || input.status === 'trialing';
  const planId = active && isPlanId(input.plan) ? input.plan : 'free';
  const interval = isBillingInterval(input.interval)
    ? input.interval
    : existing && isBillingInterval(existing.billing_interval)
      ? existing.billing_interval
      : 'month';
  db.prepare(
    `INSERT INTO subscriptions (user_id, stripe_customer_id, stripe_subscription_id, plan, status, billing_interval, current_period_end, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       stripe_customer_id = COALESCE(excluded.stripe_customer_id, subscriptions.stripe_customer_id),
       stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, subscriptions.stripe_subscription_id),
       plan = excluded.plan,
       status = excluded.status,
       billing_interval = excluded.billing_interval,
       current_period_end = COALESCE(excluded.current_period_end, subscriptions.current_period_end),
       updated_at = excluded.updated_at`
  ).run(
    input.userId,
    input.customerId ?? existing?.stripe_customer_id ?? null,
    input.subscriptionId ?? existing?.stripe_subscription_id ?? null,
    planId,
    input.status,
    interval,
    input.currentPeriodEnd ?? null,
    now
  );
  db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(planId, input.userId);
  return getUserById(input.userId);
}

export function planLabel(user: UserRow): string {
  return getPlan(user.plan).name;
}
