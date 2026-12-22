import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isWorkersRuntime } from '@/lib/runtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Liveness probe for the container / reverse proxy. No secrets, no user data. */
export async function GET() {
  if (isWorkersRuntime()) {
    // Hosted Worker site: the Worker is alive, but the studio database is not part of it.
    return NextResponse.json({ ok: true, runtime: 'workers-site', database: false, time: new Date().toISOString() });
  }
  try {
    getDb().prepare('SELECT 1').get();
    return NextResponse.json({ ok: true, database: true, time: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false, database: false }, { status: 503 });
  }
}
