import 'server-only';
import Stripe from 'stripe';
import { getDb } from './db';
import {
  INTERVAL_META,
  getInterval,
  getPlan,
  isBillingInterval,
  isPlanId,
  priceFor,
  type BillingInterval,
  type PlanId,
} from './plans';
import type { UserRow } from './types';

let client: Stripe | null = null;

export function billingEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export class BillingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new BillingError('Billing is not configured on this deployment yet.', 503);
  if (!client) {
    client = new Stripe(key);
  }
  return client;
}

/** For the webhook route: throws a plain Error if Stripe is not configured. */
export function getStripe(): Stripe {
  return stripeClient();
}

export function baseUrl(req?: Request): string {
  const configured = process.env.APP_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (req) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    if (host) return `${proto}://${host}`;
    return new URL(req.url).origin;
  }
  return 'http://localhost:3000';
}

function stripeCustomerId(userId: string): string | null {
  const row = getDb().prepare('SELECT stripe_customer_id FROM subscriptions WHERE user_id = ?').get(userId) as
    | { stripe_customer_id: string | null }
    | undefined;
  return row?.stripe_customer_id ?? null;
}

export async function createCheckoutUrl(user: UserRow, planIdRaw: string, intervalRaw: unknown, req?: Request): Promise<string> {
  if (!isPlanId(planIdRaw)) throw new BillingError('Unknown plan.', 400);
  if (!isBillingInterval(intervalRaw)) throw new BillingError('Choose weekly, monthly or yearly billing.', 400);
  const planId: PlanId = planIdRaw;
  const interval: BillingInterval = getInterval(intervalRaw);
  const plan = getPlan(planId);
  const amount = priceFor(plan, interval);
  if (!plan.selfServe || amount <= 0) throw new BillingError('This plan is not available through self-serve checkout.', 400);
  const stripe = stripeClient();
  const base = baseUrl(req);
  const customer = stripeCustomerId(user.id);

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    ...(customer ? { customer } : { customer_email: user.email }),
    client_reference_id: user.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(amount * 100),
          recurring: { interval },
          product_data: { name: `TrimPulse ${plan.name} (${INTERVAL_META[interval].adjective})` },
        },
      },
    ],
    allow_promotion_codes: true,
    subscription_data: { metadata: { user_id: user.id, plan: plan.id, interval } },
    metadata: { user_id: user.id, plan: plan.id, interval },
    success_url: `${base}/settings?checkout=success`,
    cancel_url: `${base}/settings?checkout=cancelled`,
  });
  if (!session.url) throw new BillingError('Stripe did not return a checkout link.', 502);
  return session.url;
}

export async function createPortalUrl(user: UserRow, req?: Request): Promise<string> {
  const stripe = stripeClient();
  const customer = stripeCustomerId(user.id);
  if (!customer) throw new BillingError('No billing account yet. Choose a paid plan first.', 400);
  const session = await stripe.billingPortal.sessions.create({
    customer,
    return_url: `${baseUrl(req)}/settings`,
  });
  return session.url;
}
