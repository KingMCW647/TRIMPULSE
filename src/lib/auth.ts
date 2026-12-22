import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { countUsers, getDb, getUserByEmail, getUserById, nowIso, uid } from './db';
import { isWorkersRuntime } from './runtime';
import type { PublicUser, UserRow } from './types';

const COOKIE_NAME = 'trimpulse_session';
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, { N: 16384, r: 8, p: 1 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function shouldBeAdmin(email: string, isFirstUser: boolean): boolean {
  return isFirstUser || adminEmails().includes(email.toLowerCase());
}

export function createUser(input: { email: string; name: string; password: string }): UserRow {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const isFirst = countUsers() === 0;
  const user: UserRow = {
    id: uid(),
    email,
    name: input.name.trim() || email.split('@')[0],
    password_hash: hashPassword(input.password),
    plan: 'free',
    role: shouldBeAdmin(email, isFirst) ? 'admin' : 'user',
    created_at: nowIso(),
  };
  db.prepare(
    'INSERT INTO users (id, email, name, password_hash, plan, role, created_at) VALUES (@id, @email, @name, @password_hash, @plan, @role, @created_at)'
  ).run(user);
  return user;
}

export function createSession(userId: string): string {
  const db = getDb();
  const id = randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 3600 * 1000);
  db.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    id,
    userId,
    now.toISOString(),
    expires.toISOString()
  );
  return id;
}

export async function setSessionCookie(sessionId: string): Promise<void> {
  const store = await cookies();
  const appUrl = process.env.APP_URL || '';
  store.set(COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && appUrl.startsWith('https://'),
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

export function destroySession(sessionId: string): void {
  getDb().prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

export async function getSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(): Promise<UserRow | null> {
  // The Sites preview has no database, so nobody can be signed in there.
  if (isWorkersRuntime()) return null;
  const sessionId = await getSessionId();
  if (!sessionId) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?`
    )
    .get(sessionId, nowIso()) as UserRow | undefined;
  if (!row) return null;
  // Keep ADMIN_EMAILS in sync on each request.
  if (row.role !== 'admin' && adminEmails().includes(row.email.toLowerCase())) {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(row.id);
    row.role = 'admin';
  }
  return row;
}

export async function requireUser(): Promise<UserRow> {
  if (isWorkersRuntime()) redirect('/');
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export function isAdmin(user: Pick<UserRow, 'role' | 'email'>): boolean {
  return user.role === 'admin' || adminEmails().includes(user.email.toLowerCase());
}

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    plan: user.plan,
    role: isAdmin(user) ? 'admin' : user.role,
    createdAt: user.created_at,
  };
}

/** Deterministic short fingerprint used for rate-limit keys. */
export function fingerprint(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

export function findUserForLogin(email: string, password: string): UserRow | null {
  const user = getUserByEmail(email);
  if (!user) {
    // Burn similar CPU time so account existence is not obvious from timing.
    hashPassword(password);
    return null;
  }
  return verifyPassword(password, user.password_hash) ? user : null;
}

export function touchUser(id: string): UserRow | undefined {
  return getUserById(id);
}
