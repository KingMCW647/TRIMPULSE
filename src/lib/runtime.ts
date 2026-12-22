/**
 * Hosting environment helpers.
 *
 * Freebuff Sites runs the Next.js server inside a Cloudflare Worker. That
 * runtime has no native SQLite, FFmpeg or Python worker and no persistent
 * disk, so the studio can only run on the Node server (see docs/PRODUCTION.md).
 * In the Sites preview the marketing pages are live and the studio pages and
 * APIs explain that they are not available.
 */

export const PREVIEW_MESSAGE =
  'This hosted site shows the TrimPulse website only. Sign-up, uploads, clip exports and billing need the full TrimPulse server, which is not running here.';

export function isWorkersRuntime(): boolean {
  const scope = globalThis as unknown as Record<PropertyKey, unknown>;
  // OpenNext exposes the Cloudflare bindings under this global symbol.
  if (scope[Symbol.for('__cloudflare-context__')]) return true;
  return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
}
