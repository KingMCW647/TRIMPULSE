import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PlanList } from '@/components/PlanList';
import { PreviewBanner } from '@/components/PreviewBanner';
import { QuickSignupForm } from '@/components/QuickSignupForm';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { CAPABILITIES } from '@/content/features';
import { LANDING_FAQS } from '@/content/faq';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { faqPageLd, pageMetadata, softwareApplicationLd } from '@/lib/seo';
import { billingEnabled } from '@/lib/stripe';

export const metadata: Metadata = pageMetadata({
  fullTitle: 'TrimPulse — The all-in-one AI editor agent for creators',
  title: 'TrimPulse — The all-in-one AI editor agent',
  description:
    'TrimPulse is the all-in-one AI editor agent. Upload one long video and get captioned, reframed, ready-to-post clips. Start free with 15 credits, no card needed.',
  path: '/',
  keywords: [
    'AI editor agent',
    'all-in-one AI video editor',
    'AI clipping tool',
    'turn long video into short clips',
    'auto captions for short clips',
    'reframe video to 9:16',
    'podcast clips',
    'TrimPulse',
  ],
});

function Check({ className = '' }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`shrink-0 text-accent ${className}`}>
      <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEPS = [
  {
    n: '01',
    title: 'Upload and transcribe',
    body: 'Pick an MP4, MOV or WebM file that fits your plan’s limits. TrimPulse separates the audio and turns the speech into text with Whisper, an open-source speech model.',
    notes: ['MP4, MOV or WebM', 'Transcription runs on our servers'],
  },
  {
    n: '02',
    title: 'The agent finds the moments',
    body: 'The agent scans the transcript for strong openings, specific numbers, direct “you” language, a good length and a clean ending. Each pick comes with its reasons in plain English.',
    notes: ['A score with reasons you can read', 'Cuts start and end on whole sentences'],
  },
  {
    n: '03',
    title: 'Polish and export',
    body: 'Change the trim, the part of the frame that stays in view, the caption style or the music if you like. Export the clip as MP4, plus an SRT subtitle file and a cover image. If you change nothing, the draft is ready to post.',
    notes: ['Punch, Clean or Karaoke captions', 'MP4, SRT subtitles and cover image'],
  },
];

const COMPARE_POINTS = [
  {
    title: 'One credit, one minute',
    body: 'A 42-minute podcast costs 42 credits, no matter how many clips you cut from it. Your credits reset each month, and there are no add-on packs or per-feature charges.',
  },
  {
    title: 'Failed jobs are refunded',
    body: 'Edits and exports are included in your plan, so a failed export never costs credits. If an upload fails during processing, your credits go back to your balance automatically.',
  },
  {
    title: 'Clean 1080p from $8',
    body: 'The Starter plan removes the watermark and exports clean 1080p, from $8 a month or $79 a year. Vertical, square and landscape versions come from the same edit. Cancel any time from the billing portal.',
  },
];

const COMPETITORS = [
  { name: 'OpusClip Starter', price: 15 },
  { name: 'Submagic Starter', price: 19 },
  { name: 'VEED Creator', price: 25 },
];

const COMPARE_ROWS: string[][] = [
  ['Monthly allowance', '120 credits', '150 credits (1 credit = 1 uploaded minute)', '45 credits ≈ 15 videos, 2-min max each', '500 credits / month'],
  ['Clean 1080p export', 'Included', 'Included', 'Included (1080p30 on Starter)', 'Included on Creator'],
  ['Aspect ratios', 'Vertical, square and landscape on every paid plan', '9:16 on Starter; 1:1 and 16:9 need Pro', 'Vertical-first', 'Multiple formats'],
  ['How you are charged', 'One credit per uploaded minute. Edits and exports are included.', 'Credits are spent on uploaded minutes.', 'Credits per upload and per AI action.', 'Credits per use; no rollover.'],
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}
      <JsonLd data={[softwareApplicationLd(), faqPageLd(LANDING_FAQS)]} />

      <main id="main">
        {/* ------------------------------------------------------------ Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[640px]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-40 right-[4%] h-[460px] w-[460px] rounded-full opacity-60 blur-[110px]"
            style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
            aria-hidden="true"
          />
          <div className="container-tp relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pb-24 lg:pt-20">
            <div>
              <div
                className="rise inline-flex max-w-[520px] items-start gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-2"
                style={{ ['--d' as string]: '0ms' }}
              >
                <span className="relative mt-1.5 flex h-2 w-2 shrink-0">
                  <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-accent" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                </span>
                <span>
                  <span className="font-semibold text-ink">AI edits your clips.</span> It finds the best moments, cuts them, adds
                  captions, music and framing, and exports them ready to post.
                </span>
              </div>
              <h1 className="display rise mt-6" style={{ ['--d' as string]: '80ms' }}>
                One upload. A week of <span className="text-accent">edited clips.</span>
              </h1>
              <p className="lead-tp rise mt-6 max-w-[540px]" style={{ ['--d' as string]: '160ms' }}>
                TrimPulse reads your long video, finds the strongest moments, cuts and captions them, reframes them for vertical
                video, adds music that lowers itself when you speak, and exports clips ready to post.
              </p>
              <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ ['--d' as string]: '220ms' }}>
                <Link href={user ? '/dashboard' : '#signup'} className="btn btn-primary btn-lg">
                  {user ? 'Open your studio' : 'Start free'} <Arrow />
                </Link>
                <Link href="#how" className="link text-sm font-semibold text-ink">
                  See how the agent works <span aria-hidden="true">→</span>
                </Link>
              </div>
              <ul className="rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted" style={{ ['--d' as string]: '280ms' }}>
                {['15 credits free', 'No card needed', 'Failed jobs refunded'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="!h-4 !w-4" /> {item}
                  </li>
                ))}
              </ul>
            </div>

            <div id="signup" className="w-full scroll-mt-24">
              <div
                className="rise mx-auto w-full max-w-[460px] rounded-[26px] border border-line bg-bg-elev p-6 shadow-[var(--shadow-lg)] sm:p-8"
                style={{ ['--d' as string]: '200ms' }}
              >
                {user ? (
                  <div>
                    <span className="eyebrow">Welcome back</span>
                    <h2 className="h2-tp mt-3">Open your studio.</h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">
                      You are signed in{user.name ? `, ${user.name}` : ''}. Pick up your projects, clips and exports.
                    </p>
                    <Link href="/dashboard" className="btn btn-primary btn-lg mt-6 w-full">
                      Open your studio <Arrow />
                    </Link>
                    <Link href="/pricing" className="btn btn-ghost mt-3 w-full">
                      View plans
                    </Link>
                  </div>
                ) : (
                  <>
                    <span className="eyebrow">Start free</span>
                    <h2 className="h2-tp mt-3">Give the agent its first video.</h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">
                      Create an account in a few seconds. 15 credits are included each month.
                    </p>
                    <QuickSignupForm preview={preview} />
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ Built-for line */}
        <div className="border-b border-line">
          <div className="container-tp flex flex-col items-center gap-1.5 py-5 text-center sm:flex-row sm:justify-center sm:gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Built for</span>
            <span className="text-sm text-ink-2">YouTube Shorts, TikTok, Instagram Reels, Podcasts, Webinars and Streams</span>
          </div>
        </div>

        {/* ------------------------------------------------------ Capabilities */}
        <section id="features" className="section scroll-mt-24">
          <div className="container-tp">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
              <div>
                <span className="eyebrow">What the agent does</span>
                <h2 className="h2-tp mt-4 max-w-[460px]">Seven jobs, handled in one upload.</h2>
              </div>
              <div>
                <p className="lead-tp max-w-[520px]">
                  TrimPulse is not a single-purpose tool. It runs the whole edit — finding the moments, cutting, captioning,
                  reframing, adding music and exporting — and every choice stays editable.
                </p>
                <Link href="/features" className="link mt-4 inline-flex gap-1.5 text-sm font-semibold text-ink">
                  See every feature <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>

            <ol className="mt-12 border-t border-line">
              {CAPABILITIES.map((cap, i) => (
                <li key={cap.slug} className="border-b border-line last:border-b-0">
                  <div className="grid gap-x-8 gap-y-3 py-7 md:grid-cols-[64px_minmax(0,0.9fr)_minmax(0,1.1fr)] md:py-8">
                    <span
                      className="font-serif text-[1.5rem] italic leading-none text-accent md:text-[1.75rem]"
                      aria-hidden="true"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{cap.tag}</p>
                      <h3 className="mt-2 font-serif text-[1.6rem] leading-[1.1] tracking-[-0.015em] text-ink sm:text-[1.85rem]">
                        {cap.title}
                      </h3>
                    </div>
                    <div className="md:pt-1">
                      <p className="text-[15px] leading-relaxed text-ink-2">{cap.summary}</p>
                      <p className="mt-3 text-[13px] leading-relaxed text-muted">{cap.bullets.join(' · ')}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------------ How */}
        <section id="how" className="section scroll-mt-24 border-t border-line bg-bg-elev">
          <div className="container-tp grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <span className="eyebrow">How it works</span>
              <h2 className="h2-tp mt-4">From long video to finished clips in three steps.</h2>
              <p className="lead-tp mt-5">
                No editing software and no extra accounts to connect. Sign up, upload once, and let the agent do the first cut.
              </p>
              <Link href={user ? '/dashboard' : '/signup'} className="link mt-7 inline-flex gap-1.5 text-sm font-semibold text-ink">
                {user ? 'Open your studio' : 'Start free'} <span aria-hidden="true">→</span>
              </Link>
              <p className="mt-2 text-sm text-muted">15 credits included · No card needed</p>
            </div>

            <ol>
              {STEPS.map((step) => (
                <li key={step.n} className="border-t border-line py-9 first:border-t-0 first:pt-0 last:pb-0">
                  <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-8">
                    <span
                      className="font-serif text-[3.4rem] leading-[0.9] tracking-[-0.03em] text-accent sm:text-[4.2rem]"
                      aria-hidden="true"
                    >
                      {step.n}
                    </span>
                    <div>
                      <h3 className="font-serif text-[1.7rem] leading-[1.1] tracking-[-0.015em] text-ink sm:text-[2rem]">
                        {step.title}
                      </h3>
                      <p className="mt-3 max-w-[500px] text-[15px] leading-relaxed text-muted">{step.body}</p>
                      <p className="mt-4 text-[13px] leading-relaxed text-ink-2">{step.notes.join('  ·  ')}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* -------------------------------------------------------- Compare */}
        <section id="compare" className="section scroll-mt-24 border-t border-line">
          <div className="container-tp">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
              <div>
                <span className="eyebrow">How our pricing compares</span>
                <h2 className="h2-tp mt-4 max-w-[560px]">You pay for the minutes you upload. Not for every click.</h2>
              </div>
              <p className="lead-tp max-w-[540px]">
                Many clipping tools now hide their prices behind credit systems or hold 1080p back for higher tiers. TrimPulse
                keeps it simple: one credit is one minute of uploaded video, rounded up per upload, every export is included, and
                you pick weekly, monthly or yearly billing.
              </p>
            </div>

            <dl className="mt-10 grid border-t border-line md:grid-cols-3 md:gap-x-10">
              {COMPARE_POINTS.map((point, i) => (
                <div key={point.title} className="border-b border-line py-6 md:border-b-0 md:pb-0">
                  <dt className="font-serif text-[1.3rem] leading-snug tracking-[-0.01em] text-ink">
                    <span className="mr-3 font-serif text-sm italic text-accent">{String(i + 1).padStart(2, '0')}</span>
                    {point.title}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted">{point.body}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-10 text-xs text-muted md:hidden">Swipe the table sideways to compare all four tools.</p>
            <div className="mt-3 overflow-x-auto md:mt-12">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <caption className="sr-only">
                  TrimPulse Starter compared with entry plans from OpusClip, Submagic and VEED (public pricing, 21 December
                  2026)
                </caption>
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="w-[18%] border-b border-line pb-4 pr-4 align-bottom text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Entry plan
                    </th>
                    <th scope="col" className="border-t-2 border-accent px-5 pb-4 pt-3 align-bottom">
                      <span className="block font-serif text-[1.25rem] leading-none tracking-[-0.01em] text-ink">
                        TrimPulse Starter
                      </span>
                      <span className="mt-1.5 block font-serif text-[1.7rem] leading-none tracking-[-0.02em] text-accent">
                        $8<span className="ml-1 font-sans text-xs font-medium text-muted">/mo</span>
                      </span>
                    </th>
                    {COMPETITORS.map((competitor) => (
                      <th
                        key={competitor.name}
                        scope="col"
                        className="border-t-2 border-transparent px-5 pb-4 pt-3 align-bottom"
                      >
                        <span className="block font-serif text-[1.25rem] leading-none tracking-[-0.01em] text-ink-2">
                          {competitor.name}
                        </span>
                        <span className="mt-1.5 block font-serif text-[1.7rem] leading-none tracking-[-0.02em] text-ink-2">
                          ${competitor.price}
                          <span className="ml-1 font-sans text-xs font-medium text-muted">/mo</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row) => (
                    <tr key={row[0]} className="border-t border-line">
                      <th
                        scope="row"
                        className="py-4 pr-4 align-top text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
                      >
                        {row[0]}
                      </th>
                      <td className="px-5 py-4 align-top font-medium text-ink">{row[1]}</td>
                      <td className="px-5 py-4 align-top text-muted">{row[2]}</td>
                      <td className="px-5 py-4 align-top text-muted">{row[3]}</td>
                      <td className="px-5 py-4 align-top text-muted">{row[4]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 max-w-[620px] text-xs leading-relaxed text-muted">
              Competitor prices and limits come from their public pricing pages on 21 December 2026. The TrimPulse column shows
              Starter billed monthly; $2 a week or $79 a year are also available. They change often — check each vendor before you
              buy.
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- Pricing */}
        <section id="pricing" className="section scroll-mt-24 border-t border-line bg-bg-elev">
          <div className="container-tp">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
              <div>
                <span className="eyebrow">Pricing</span>
                <h2 className="h2-tp mt-4 max-w-[480px]">Start free. Upgrade when you need more.</h2>
              </div>
              <p className="lead-tp max-w-[520px]">
                One credit is one minute of uploaded video, rounded up per upload. All caption styles, aspect ratios, music
                tracks and exports are included on every plan. Pick weekly, monthly or yearly billing.
              </p>
            </div>

            <div className="mt-10">
              <PlanList
                loggedIn={Boolean(user)}
                currentPlan={user?.plan ?? null}
                billingEnabled={billingEnabled()}
              />
            </div>
            <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">Every plan is self-serve. Change or cancel any time from the billing portal.</p>
              <Link href="/pricing" className="link text-sm font-semibold text-ink">
                Compare all 6 plans and limits <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- FAQ */}
        <section id="faq" className="section scroll-mt-24 border-t border-line">
          <div className="container-tp grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <span className="eyebrow">Questions, answered</span>
              <h2 className="h2-tp mt-4">The short answers.</h2>
              <p className="lead-tp mt-5">
                What TrimPulse does, what it costs, and what it will never promise. Every answer is written in plain words.
              </p>
              <div className="mt-7 flex flex-col items-start gap-2 text-sm">
                <Link href="/faq" className="link font-semibold text-ink">
                  See all 12 questions <span aria-hidden="true">→</span>
                </Link>
                <Link href="/contact" className="link text-muted">
                  Ask us something else
                </Link>
              </div>
            </div>

            <dl className="border-t border-line">
              {LANDING_FAQS.map((item, i) => (
                <div key={item.q} className="border-b border-line py-6">
                  <dt className="font-serif text-[1.35rem] leading-[1.25] tracking-[-0.01em] text-ink sm:text-[1.45rem]">
                    <span className="mr-3 font-serif text-[0.95rem] italic text-accent" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {item.q}
                  </dt>
                  <dd className="mt-2.5 text-[15px] leading-relaxed text-muted">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------------------------------------------------------- Final CTA */}
        <section className="relative overflow-hidden bg-[#08120f] text-[#f2f7f4]">
          <div
            className="pointer-events-none absolute -right-24 -top-40 h-[440px] w-[440px] rounded-full opacity-60 blur-[100px]"
            style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
            aria-hidden="true"
          />
          <div className="container-tp relative grid gap-10 py-20 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Ready when you are</span>
              <h2 className="mt-5 max-w-[620px] font-serif text-[2.35rem] font-normal leading-[1.03] tracking-[-0.02em] sm:text-[3.3rem]">
                Your next week of posts is already <span className="italic text-[#2de6a2]">in your footage.</span>
              </h2>
            </div>
            <div>
              <p className="max-w-[420px] text-[1.02rem] leading-relaxed text-white/70">
                Give the agent one long video and get back a ranked set of captioned, reframed, export-ready clips. Start free
                with 15 credits.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href={user ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                  {user ? 'Open your studio' : 'Start free'} <Arrow />
                </Link>
                <Link href="/pricing" className="link px-1 text-sm font-semibold text-white/80 hover:text-white">
                  See pricing <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className="mt-4 text-sm text-white/55">No card needed · Failed jobs refunded · Cancel any time</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
