import { NextResponse } from 'next/server';
import { createSession, createUser, setSessionCookie, toPublicUser } from '@/lib/auth';
import { getUserByEmail } from '@/lib/db';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { isEmail, jsonError, previewUnavailable, readJson, sameOrigin } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const limit = rateLimit(`signup:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return jsonError(429, `Too many sign-up attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`);

  const body = await readJson<{ email?: unknown; name?: unknown; password?: unknown }>(req);
  if (!body) return jsonError(400, 'Send a JSON body.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (!isEmail(email)) return jsonError(400, 'Enter a valid email address.');
  if (password.length < 8) return jsonError(400, 'Use a password with at least 8 characters.');
  if (password.length > 200) return jsonError(400, 'That password is too long.');
  if (getUserByEmail(email)) return jsonError(409, 'An account with this email already exists. Sign in instead.');

  const user = createUser({ email, name, password });
  const sessionId = createSession(user.id);
  await setSessionCookie(sessionId);
  return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
}
