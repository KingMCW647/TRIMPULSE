import { CAPABILITIES } from '@/content/features';
import { FAQS } from '@/content/faq';
import { PLANS, formatPrice, priceFor } from '@/lib/plans';
import { SITE, siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * llms.txt: a concise, factual summary for AI answer engines and assistants.
 * See https://llmstxt.org. Keep every claim true to the product.
 */
export function GET() {
  const base = siteUrl();
  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    'TrimPulse is a web app for creators, podcasters, coaches, streamers and small agencies. It is an AI editor agent: one upload becomes a set of editable short clips ready for YouTube Shorts, TikTok and Instagram Reels. The public preview site shows the marketing pages; the full studio (upload, transcription, rendering, billing) runs on the TrimPulse Node server.',
    '',
    '## Key facts',
    '',
    '- Product: TrimPulse, an all-in-one AI editor agent for short-form video clips.',
    '- Pricing (USD): Free $0 (15 credits). Paid plans can be billed weekly, monthly or yearly: Starter $2/wk, $8/mo or $79/yr (120 credits); Advanced $4/wk, $17/mo or $169/yr (400); Creator $8/wk, $35/mo or $349/yr (1,000); Professional $15/wk, $59/mo or $590/yr (2,500); Studio $18/wk, $68/mo or $690/yr (6,000). Yearly billing costs the least per month.',
    '- Credits: 1 credit = 1 minute of uploaded source video, rounded up per upload. Edits, captions, music and exports are included. Unused credits reset monthly and do not roll over. Failed analysis is refunded.',
    '- Export quality: 720p with a small watermark on Free; 1080p with no watermark on every paid plan. Every export includes an MP4, an SRT subtitle file and a cover JPG.',
    '- Speech-to-text runs on TrimPulse servers with an open Whisper model; no API keys are needed. An optional LLM editor can use transcript text only.',
    '- Clip scores are transparent transcript readings, not predictions of views or income.',
    '',
    '## What the editor agent does',
    '',
    ...CAPABILITIES.map((c) => `- ${c.title} — ${c.summary}`),
    '',
    '## Pages',
    '',
    `- [Home](${base}/): what TrimPulse is and how it works`,
    `- [Features](${base}/features): the editor agent in detail`,
    `- [Pricing](${base}/pricing): all six plans and every limit`,
    `- [FAQ](${base}/faq): answers about credits, exports, privacy and AI`,
    `- [Blog](${base}/blog): guides on clipping, captions and aspect ratios`,
    `- [About](${base}/about): what TrimPulse is and how it is built`,
    `- [Contact](${base}/contact): send a message to the team`,
    `- [Privacy](${base}/privacy), [Terms](${base}/terms), [Cookie policy](${base}/cookies)`,
    '',
    '## Plans',
    '',
    ...PLANS.map(
      (p) =>
        `- ${p.name}: $0 (no card needed), or ${formatPrice(priceFor(p, 'week'))}/week, ${formatPrice(priceFor(p, 'month'))}/month or ${formatPrice(priceFor(p, 'year'))}/year; ${p.credits.toLocaleString('en-US')} credits each month, up to ${p.maxClips} clips per upload, uploads up to ${p.maxUploadMB} MB, ${p.storageGB} GB storage, ${p.watermark ? '720p with watermark' : '1080p no watermark'}.`
    ),
    '',
    '## Frequently asked questions',
    '',
    ...FAQS.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
  ];
  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
}
