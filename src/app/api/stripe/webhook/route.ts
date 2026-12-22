import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { applySubscription, getSubscription } from '@/lib/billing';
import { getDb, nowIso } from '@/lib/db';
import { jsonError, previewUnavailable } from '@/lib/http';
import { isPlanId } from '@/lib/plans';
import { getStripe } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function userIdByCustomer(customerId: string | null): string | null {
  if (!customerId) return null;
  const row = getDb().prepare('SELECT user_id FROM subscriptions WHERE stripe_customer_id = ?').get(customerId) as
    | { user_id: string }
    | undefined;
  return row?.user_id ?? null;
}

function periodEnd(sub: Stripe.Subscription): string | null {
  // Stripe moved current_period_end between API versions; read it defensively.
  const raw = sub as unknown as { current_period_end?: number };
  return typeof raw.current_period_end === 'number' ? new Date(raw.current_period_end * 1000).toISOString() : null;
}

type Interval = 'week' | 'month' | 'year';

function normalizeInterval(value: unknown): Interval | null {
  return value === 'week' || value === 'month' || value === 'year' ? value : null;
}

/** Billing interval of a Stripe subscription (weekly, monthly or yearly). */
function intervalOf(sub: Stripe.Subscription): Interval | null {
  return normalizeInterval(sub.items?.data?.[0]?.price?.recurring?.interval) ?? normalizeInterval(sub.metadata?.interval);
}

function customerIdOf(value: string | Stripe.Customer | Stripe.DeletedCustomer | null): string | null {
  if (!value) return null;
  return typeof value === 'string' ? value : value.id;
}

/**
 * Stripe webhook. Configure the endpoint in the Stripe dashboard as
 * `${APP_URL}/api/stripe/webhook` and subscribe to:
 *   checkout.session.completed
 *   customer.subscription.created
 *   customer.subscription.updated
 *   customer.subscription.deleted
 *   invoice.payment_failed
 */
export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get('stripe-signature');
  if (!process.env.STRIPE_SECRET_KEY || !secret) return jsonError(503, 'Billing is not configured.');
  if (!signature) return jsonError(400, 'Missing Stripe signature.');

  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.warn('[stripe] invalid webhook signature', err instanceof Error ? err.message : err);
    return jsonError(400, 'Invalid signature.');
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== 'subscription') break;
        const userId = session.client_reference_id || session.metadata?.user_id;
        const plan = session.metadata?.plan || '';
        if (!userId || !isPlanId(plan)) break;
        const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null;
        let currentPeriodEnd: string | null = null;
        let subInterval: Interval | null = null;
        if (subId) {
          try {
            const sub = await getStripe().subscriptions.retrieve(subId);
            currentPeriodEnd = periodEnd(sub);
            subInterval = intervalOf(sub);
          } catch {
            currentPeriodEnd = null;
          }
        }
        applySubscription({
          userId,
          plan,
          status: 'active',
          customerId: customerIdOf(session.customer),
          subscriptionId: subId,
          interval: subInterval ?? normalizeInterval(session.metadata?.interval),
          currentPeriodEnd,
        });
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = customerIdOf(sub.customer);
        const userId = sub.metadata?.user_id || userIdByCustomer(customerId);
        if (!userId) break;
        const existing = getSubscription(userId);
        const plan = sub.metadata?.plan || existing?.plan || 'free';
        if (!isPlanId(plan)) break;
        applySubscription({
          userId,
          plan,
          status: sub.status,
          customerId,
          subscriptionId: sub.id,
          interval: intervalOf(sub) ?? existing?.billing_interval ?? null,
          currentPeriodEnd: periodEnd(sub),
        });
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = customerIdOf(sub.customer);
        const userId = sub.metadata?.user_id || userIdByCustomer(customerId);
        if (!userId) break;
        applySubscription({
          userId,
          plan: 'free',
          status: 'canceled',
          customerId,
          subscriptionId: sub.id,
        });
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subId = (invoice as unknown as { subscription?: string | null }).subscription ?? null;
        if (!subId) break;
        try {
          const sub = await getStripe().subscriptions.retrieve(subId);
          const userId = sub.metadata?.user_id || userIdByCustomer(customerIdOf(sub.customer));
          if (userId) {
            getDb().prepare("UPDATE subscriptions SET status = 'past_due', updated_at = ? WHERE user_id = ?").run(nowIso(), userId);
          }
        } catch (err) {
          console.warn('[stripe] could not read failed-payment subscription', err);
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error('[stripe] webhook handler failed', err);
    return jsonError(500, 'Webhook handler failed.');
  }

  return NextResponse.json({ received: true });
}
