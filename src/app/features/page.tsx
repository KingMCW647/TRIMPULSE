import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { CAPABILITIES, PLATFORMS } from '@/content/features';
import { getCurrentUser } from '@/lib/auth';
import { PLANS, formatPrice } from '@/lib/plans';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Features',
  description:
    'Everything the TrimPulse AI editor agent does: find the strongest moments with readable reasons, add word-timed captions in three styles, reframe to 9:16, 1:1 and 16:9, add music that lowers under your voice, and export MP4, SRT and a cover image.',
  path: '/features',
  keywords: [
    'AI editor agent features',
    'AI clip finder',
    'word-timed captions',
    'reframe 9:16 1:1 16:9',
    'background music for clips',
    'SRT export',
  ],
});

const STEPS = [
  {
    n: '01',
    title: 'Upload and transcribe',
    body: 'Pick an MP4, MOV or WebM file that fits your plan’s size and length limit. TrimPulse separates the audio and turns the speech into text on its own server with Whisper, an open-source speech model. You do not need to connect any AI account.',
  },
  {
    n: '02',
    title: 'The agent finds the moments',
    body: 'The agent scores each moment on strong openings, specific numbers, direct language, length and clean endings. Each pick shows its reasons in plain English, so you can sort the good ones quickly and skip the rest.',
  },
  {
    n: '03',
    title: 'Polish and export',
    body: 'Open a clip in the studio to adjust the trim, the part of the frame in view, the caption style and the music, then export MP4, SRT and a cover JPG. If you change nothing, the suggested edit is ready to post.',
  },
];

function Check() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-1 shrink-0 text-accent">
      <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function FeaturesPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[520px]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-40 right-[6%] h-[440px] w-[440px] rounded-full opacity-50 blur-[110px]"
            style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
            aria-hidden="true"
          />
          <div className="container-tp relative grid items-end gap-10 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="eyebrow">Features</span>
              <h1 className="display mt-5">One video in. A week of edited clips out.</h1>
            </div>
            <div>
              <p className="lead-tp">
                TrimPulse is an all-in-one AI editor agent for creators. You give it one long video; it reads the speech, finds
                the strongest moments, cuts the clips, writes the captions, reframes them and exports files you can post.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn btn-primary btn-lg">
                  Start free
                </Link>
                <Link href="/pricing" className="btn btn-ghost btn-lg">
                  See pricing
                </Link>
              </div>
              <p className="mt-4 text-sm text-muted">15 credits free · No card needed · Failed analysis refunded</p>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="section">
          <div className="container-tp">
            <div className="max-w-[680px]">
              <span className="eyebrow">What the agent does</span>
              <h2 className="h2-tp mt-4">Seven things that happen between upload and export.</h2>
              <p className="lead-tp mt-4">
                Each part of the edit is handled by the agent and stays editable in the studio. Nothing here is a promise about
                views — it is the work that turns footage into finished clips.
              </p>
            </div>

            <div className="mt-12">
              {CAPABILITIES.map((cap, i) => (
                <article
                  key={cap.slug}
                  id={cap.slug}
                  className="grid scroll-mt-24 gap-6 border-t border-line py-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-12"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-serif text-[2rem] italic leading-none text-accent">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="pill pill-accent">{cap.tag}</span>
                    </div>
                    <h3 className="h2-tp mt-4">{cap.title}</h3>
                  </div>
                  <div>
                    <p className="text-[1.08rem] font-medium leading-relaxed text-ink">{cap.summary}</p>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{cap.body}</p>
                    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                      {cap.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-sm leading-relaxed text-ink-2">
                          <Check />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="section border-y border-line bg-bg-elev">
          <div className="container-tp">
            <div className="max-w-[640px]">
              <span className="eyebrow">How it works</span>
              <h2 className="h2-tp mt-4">Three steps from footage to finished clips.</h2>
            </div>
            <ol className="mt-10 grid gap-4 lg:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.n} className="card flex flex-col p-6 sm:p-7">
                  <span className="font-serif text-[2.2rem] italic leading-none text-accent">{step.n}</span>
                  <h3 className="h3-tp mt-4">{step.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Platform strip */}
        <section className="border-b border-line bg-bg-elev">
          <div className="container-tp flex flex-wrap items-center justify-center gap-x-8 gap-y-2 py-5 text-sm text-muted">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Built for</span>
            {PLATFORMS.map((platform, i) => (
              <span key={platform} className="flex items-center gap-8">
                {i > 0 ? (
                  <span className="text-line-strong" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                {platform}
              </span>
            ))}
          </div>
        </section>

        {/* Plans strip */}
        <section className="section">
          <div className="container-tp">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-[620px]">
                <span className="eyebrow">Plans</span>
                <h2 className="h2-tp mt-4">Every feature on every plan. You pay for minutes.</h2>
                <p className="lead-tp mt-4">
                  Captions, music tracks, aspect ratios, editing and exports are included from Free to Studio. Only the monthly
                  credits, clip count per upload and resolution change. 1 credit = 1 minute of uploaded video, rounded up per
                  upload. Paid plans are billed weekly, monthly or yearly; yearly costs the least per month.
                </p>
              </div>
              <Link href="/pricing" className="btn btn-dark shrink-0">
                Compare all plans
              </Link>
            </div>

            <div className="mt-10 overflow-hidden rounded-[20px] border border-line bg-surface">
              <div className="hidden grid-cols-[1.2fr_1fr_1fr_auto] gap-4 border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-muted sm:grid">
                <span>Plan</span>
                <span>Credits / mo</span>
                <span>Export</span>
                <span className="text-right">Monthly price</span>
              </div>
              <ul className="divide-y divide-[var(--line)]">
                {PLANS.map((plan) => (
                  <li
                    key={plan.id}
                    className="grid grid-cols-2 items-center gap-x-4 gap-y-1 px-5 py-4 text-sm sm:grid-cols-[1.2fr_1fr_1fr_auto]"
                  >
                    <span className="font-semibold text-ink">{plan.name}</span>
                    <span className="text-right text-ink-2 sm:text-left">
                      {plan.credits.toLocaleString('en-US')} credits
                    </span>
                    <span className="text-ink-2">{plan.watermark ? '720p + watermark' : '1080p, no watermark'}</span>
                    <span className="text-right font-semibold tabular-nums text-ink">
                      {formatPrice(plan.price)}
                      {plan.price > 0 ? <span className="font-normal text-muted"> /mo</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Prices are in USD for monthly billing; weekly and yearly prices are on the pricing page. Unused credits reset on the
              1st of each month (UTC) and do not roll over. Failed analysis is refunded to your monthly balance. Every plan is
              self-serve and can be changed or cancelled from the billing portal.
            </p>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="container-tp pb-20">
          <div className="relative overflow-hidden rounded-[28px] bg-[#08120f] px-6 py-14 text-[#f2f7f4] sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute -right-24 -top-28 h-[380px] w-[380px] rounded-full opacity-60 blur-[90px]"
              style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
              aria-hidden="true"
            />
            <div className="relative max-w-[620px]">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/55">Ready when you are</span>
              <h2 className="mt-4 font-serif text-[2.1rem] font-normal leading-[1.05] tracking-[-0.02em] sm:text-[2.9rem]">
                Give the agent your next long video.
              </h2>
              <p className="mt-4 max-w-[500px] text-[1.02rem] leading-relaxed text-white/70">
                Start free with 15 credits. No card needed. Clean 1080p exports from $8 a month.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn btn-primary btn-lg">
                  Start free
                </Link>
                <Link href="/pricing" className="btn btn-lg border-white/20 bg-transparent text-white hover:bg-white/10">
                  See pricing
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <JsonLd data={[breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Features', path: '/features' }])]} />
    </div>
  );
}
