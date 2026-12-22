import { NextResponse } from 'next/server';
import { createSession, findUserForLogin, setSessionCookie, toPublicUser } from '@/lib/auth';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { isEmail, jsonError, previewUnavailable, readJson, sameOrigin } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const ip = clientIp(req);
  const limit = rateLimit(`login:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.ok) return jsonError(429, `Too many sign-in attempts. Try again in ${limit.retryAfterSec} seconds.`);

  const body = await readJson<{ email?: unknown; password?: unknown }>(req);
  if (!body) return jsonError(400, 'Send a JSON body.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!isEmail(email) || !password) return jsonError(400, 'Enter your email and password.');

  const emailLimit = rateLimit(`login-email:${email}`, 10, 10 * 60 * 1000);
  if (!emailLimit.ok) return jsonError(429, `Too many sign-in attempts for this email. Try again in ${emailLimit.retryAfterSec} seconds.`);

  const user = findUserForLogin(email, password);
  if (!user) return jsonError(401, 'Email or password is incorrect.');

  const sessionId = createSession(user.id);
  await setSessionCookie(sessionId);
  return NextResponse.json({ user: toPublicUser(user) });
}
