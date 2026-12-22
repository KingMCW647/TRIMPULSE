import { NextResponse } from 'next/server';
import { getDb, nowIso, uid } from '@/lib/db';
import { isEmail, jsonError, previewUnavailable, readJson, sameOrigin } from '@/lib/http';
import { clientIp, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const CONTACT_TOPICS = ['General question', 'Billing and plans', 'Bug report', 'Partnership', 'Privacy request'] as const;

/** Stores a message from the /contact form in the database for the operator. */
export async function POST(req: Request) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  if (!sameOrigin(req)) return jsonError(403, 'Cross-origin request rejected.');
  const limit = rateLimit(`contact:${clientIp(req)}`, 5, 10 * 60 * 1000);
  if (!limit.ok) return jsonError(429, `Too many messages. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`);

  const body = await readJson<{ name?: unknown; email?: unknown; topic?: unknown; message?: unknown }>(req);
  if (!body) return jsonError(400, 'Send a JSON body.');
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const topic = typeof body.topic === 'string' && (CONTACT_TOPICS as readonly string[]).includes(body.topic) ? body.topic : 'General question';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!isEmail(email)) return jsonError(400, 'Enter a valid email address.');
  if (message.length < 10) return jsonError(400, 'Write a message with at least 10 characters.');
  if (message.length > 2000) return jsonError(400, 'Keep the message under 2,000 characters.');

  getDb()
    .prepare('INSERT INTO contact_messages (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(uid(), name, email, topic, message, nowIso());

  return NextResponse.json({ ok: true }, { status: 201 });
}
