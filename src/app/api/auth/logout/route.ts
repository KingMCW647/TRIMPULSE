import { NextResponse } from 'next/server';
import { clearSessionCookie, destroySession, getSessionId } from '@/lib/auth';
import { jsonError, previewUnavailable, sameOrigin } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const sessionId = await getSessionId();
  if (sessionId) destroySession(sessionId);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
