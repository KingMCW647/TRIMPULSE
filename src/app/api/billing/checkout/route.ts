import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { jsonError, previewUnavailable, readJson, sameOrigin } from '@/lib/http';
import { isBillingInterval } from '@/lib/plans';
import { BillingError, createCheckoutUrl } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to change your plan.');
  const body = await readJson<{ plan?: unknown; interval?: unknown }>(req);
  if (!body || typeof body.plan !== 'string') return jsonError(400, 'Choose a plan.');
  const interval = body.interval === undefined ? 'month' : body.interval;
  if (!isBillingInterval(interval)) return jsonError(400, 'Choose weekly, monthly or yearly billing.');
  try {
    const url = await createCheckoutUrl(user, body.plan, interval, req);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof BillingError) return jsonError(err.status, err.message);
    console.error('[billing] checkout failed', err);
    return jsonError(502, 'Could not start checkout. Try again in a moment.');
  }
}
