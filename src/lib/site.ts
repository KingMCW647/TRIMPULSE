export const SITE = {
  name: 'TrimPulse',
  tagline: 'The all-in-one AI editor agent for creators',
  description:
    'TrimPulse is the all-in-one AI editor agent for creators. Upload one long video and the agent transcribes it, finds the best moments, edits short clips with word-timed captions, reframes them to 9:16, 1:1 and 16:9, adds music that lowers under your voice, and exports the clip as MP4, plus an SRT subtitle file and a cover image.',
  locale: 'en_US',
} as const;

/** Public production URL used when no SITE_URL or APP_URL is configured. */
const DEFAULT_SITE_URL = 'https://trimpulse-nt40aj.freebuff.site';

/**
 * Public origin of the deployment for canonical URLs, sitemap, robots and JSON-LD.
 * Order: SITE_URL (or NEXT_PUBLIC_SITE_URL) → APP_URL (when not localhost) → production URL.
 */
export function siteUrl(): string {
  const explicit = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const app = (process.env.APP_URL || '').trim();
  if (app && !/localhost|127\.0\.0\.1/i.test(app)) return app.replace(/\/+$/, '');
  return DEFAULT_SITE_URL;
}

export function absUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl()}${path.startsWith('/') ? '' : '/'}${path}`;
}
