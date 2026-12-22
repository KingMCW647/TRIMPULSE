import { POSTS } from '@/content/blog';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-static';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** RSS 2.0 feed for the TrimPulse blog. */
export function GET() {
  const base = siteUrl();
  const newest = POSTS[0]?.date ?? '2026-12-22';
  const lastBuildDate = new Date(`${newest}T09:00:00Z`).toUTCString();

  const items = POSTS.map((post) => {
    const url = `${base}/blog/${post.slug}`;
    const pubDate = new Date(`${post.date}T09:00:00Z`).toUTCString();
    return [
      '    <item>',
      `      <title>${esc(post.title)}</title>`,
      `      <link>${esc(url)}</link>`,
      `      <guid isPermaLink="true">${esc(url)}</guid>`,
      `      <pubDate>${pubDate}</pubDate>`,
      `      <category>${esc(post.category)}</category>`,
      `      <description>${esc(post.description)}</description>`,
      '    </item>',
    ].join('\n');
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TrimPulse Blog</title>
    <link>${esc(`${base}/blog`)}</link>
    <atom:link href="${esc(`${base}/blog/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>Practical guides on turning long videos into short clips: AI editing workflows, caption styles, aspect ratios, clip scores and honest pricing.</description>
    <language>en</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
