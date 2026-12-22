import { NextResponse } from 'next/server';
import { getCurrentUser, toPublicUser } from '@/lib/auth';
import { billingEnabled } from '@/lib/stripe';
import { jsonError, previewUnavailable } from '@/lib/http';
import { getUsageSummary } from '@/lib/usage';
import { planSummary } from '@/lib/serialize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  return NextResponse.json({
    user: toPublicUser(user),
    usage: getUsageSummary(user.id, user.plan),
    plan: planSummary(user.plan),
    billingEnabled: billingEnabled(),
  });
}
