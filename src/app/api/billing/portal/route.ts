import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { jsonError, previewUnavailable, sameOrigin } from '@/lib/http';
import { BillingError, createPortalUrl } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to manage billing.');
  try {
    const url = await createPortalUrl(user, req);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof BillingError) return jsonError(err.status, err.message);
    console.error('[billing] portal failed', err);
    return jsonError(502, 'Could not open the billing portal. Try again in a moment.');
  }
}
