import { NextResponse } from 'next/server';
import { isWorkersRuntime, PREVIEW_MESSAGE } from './runtime';

export function jsonError(status: number, error: string, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json({ error, ...(extra ?? {}) }, { status });
}

/**
 * Returns a 503 in the Sites preview, where the studio backend (SQLite, FFmpeg,
 * Python worker, files on disk) is not available. Call it first in every API
 * handler. Returns null on the Node server so the handler runs normally.
 */
export function previewUnavailable(): NextResponse | null {
  if (!isWorkersRuntime()) return null;
  return jsonError(503, PREVIEW_MESSAGE, { code: 'preview_only' });
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Defense-in-depth CSRF check for mutating routes. Cookies are SameSite=Lax
 * already; this also rejects requests from other origins that carry an Origin
 * header. Requests without an Origin header (curl, server-to-server) pass.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const candidates = [
      req.headers.get('x-forwarded-host')?.split(',')[0]?.trim(),
      req.headers.get('host'),
      process.env.APP_URL ? new URL(process.env.APP_URL).host : null,
    ];
    if (candidates.some((host) => host && host === originHost)) return true;
    // Some reverse proxies rewrite Host and X-Forwarded-Host. Browsers still
    // report whether the request came from the same origin; a cross-site page
    // can never set this to "same-origin".
    if (req.headers.get('sec-fetch-site') === 'same-origin') return true;
    return false;
  } catch {
    return false;
  }
}

export function isEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) && value.length <= 254;
}
