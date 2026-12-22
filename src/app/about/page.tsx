import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'About',
  description:
    'TrimPulse is an all-in-one AI editor agent for creators: one upload becomes captioned, reframed, export-ready short clips. Read what it is, what we believe and how it is built.',
  path: '/about',
  keywords: ['about TrimPulse', 'AI editor agent', 'AI video editing for creators'],
});

const FACTS = [
  { label: 'What it is', value: 'An all-in-one AI editor agent for short clips' },
  { label: 'The meter', value: '1 credit = 1 minute of uploaded video' },
  { label: 'Plans', value: 'Free, then $8 to $68 per month; weekly, monthly or yearly billing' },
];

export default async function AboutPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden="true" />
          <div className="container-tp relative py-16 sm:py-24">
            <div className="max-w-[760px]">
              <span className="eyebrow">About</span>
              <h1 className="h1-tp mt-5">An editor agent that does the cut for you.</h1>
              <p className="lead-tp mt-6 max-w-[640px]">
                TrimPulse is an all-in-one AI editor agent for creators. You upload one long video. The agent reads the speech,
                finds the strongest moments, cuts short clips, writes the captions, sets the framing, adds music and exports
                files you can post. This page explains what it is, what we believe and how it is built.
              </p>
            </div>

            <dl className="mt-12 grid gap-4 sm:grid-cols-3">
              {FACTS.map((fact) => (
                <div key={fact.label} className="card p-5">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{fact.label}</dt>
                  <dd className="mt-2 text-[15px] font-semibold leading-snug text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Article */}
        <section className="section">
          <div className="container-tp">
            <div className="prose-tp">
              <h2>What TrimPulse is</h2>
              <p>
                TrimPulse is a browser-based video studio run by an AI editor agent. It is made for creators who record long
                videos — podcasts, coaching calls, streams, webinars — and need short clips for YouTube Shorts, TikTok and
                Instagram Reels.
              </p>
              <p>
                The agent does the first edit end to end. It transcribes your video with Whisper, an open-source speech
                model, scores promising moments on rules it can explain, cuts each clip on whole sentences, and writes a
                title, hook and description for every pick. Then it builds word-timed captions in one of three styles,
                reframes the clip to 9:16, 1:1 or 16:9, and offers three original music tracks that lower under your voice.
                Every clip arrives in the
                studio as an editable draft with an MP4, an SRT subtitle file and a cover image ready to export.
              </p>
              <p>
                You are still the editor. You can rename a clip, change where it starts and ends, drag the focus slider to
                choose what stays in frame, switch the caption style or turn captions off. If you change nothing, the
                suggested edit is ready to post.
              </p>

              <h2>Why we built it</h2>
              <p>
                Turning one long recording into a week of clips is slow, repetitive work. Find a moment, cut it cleanly, add
                captions, reframe it three times, add music, export each version. Most creators do not want a more complicated
                editing program — they want the edit done.
              </p>
              <p>
                The tools that promise to help often make the meter harder to read: credits that vanish on every action,
                1080p locked behind a higher tier, exports billed again, and scores that claim to predict virality. We wanted
                the opposite: one upload, finished clips, and pricing anyone can check with a calculator.
              </p>

              <blockquote>
                You upload once. The agent handles the rest. You pay for the minutes you upload, and nothing else.
              </blockquote>

              <h2>What we believe</h2>
              <ul>
                <li>
                  <strong>Credits should match reality.</strong> One credit is one minute of uploaded video, rounded up per
                  upload. Edits, caption changes, music tracks and exports are included. Unused credits reset monthly and do not
                  roll over. If processing fails after credits were charged, the upload is refunded to your balance.
                </li>
                <li>
                  <strong>Scores should be readable.</strong> Every suggested clip lists its reasons in plain English: an
                  opening question or strong phrase, specific numbers, direct “you” language, a length in the 25–45 second
                  range and a clean ending. That score is a reading of the transcript, not a forecast of views, engagement or
                  income.
                </li>
                <li>
                  <strong>Your footage stays yours.</strong> Uploads, clips and exports are private to your account. Speech is
                  transcribed on the app’s own server, so your video does not need to leave its infrastructure. We do not
                  train AI on your videos or transcripts. Delete a project and its files are removed from storage.
                </li>
                <li>
                  <strong>Pricing should be honest.</strong> Free gives you 15 credits with no card. Clean 1080p exports
                  with no watermark start at $8 a month, or $2 a week. Every plan is self-serve through Stripe, billed weekly,
                  monthly or yearly, and you can change or cancel from the billing portal at any time.
                </li>
              </ul>

              <h2>How it is built</h2>
              <p>
                TrimPulse is a Next.js application with a SQLite database for accounts, projects, clips, usage records and
                subscriptions. Video is rendered with FFmpeg in one pass: trim, reframe, burned-in captions, music mixing with a
                sidechain compressor, loudness normalisation, H.264 video and AAC audio. Speech-to-text runs locally with an
                open Whisper model, so there is no per-minute transcription bill and no user API key.
              </p>
              <p>
                Payments are handled by Stripe Checkout and the Stripe billing portal; card details never reach our servers. An
                optional AI editor can be switched on by the operator to refine clip selection and titles. When it is on, only
                transcript text is sent to the language model — never your video or audio.
              </p>
              <p>
                The hosted TrimPulse site serves the marketing pages only. Uploads, transcription, rendering and billing run on the
                full TrimPulse Node server.
              </p>

              <h2>Who it is for</h2>
              <p>
                Podcasters who publish episodes every week. Coaches and consultants who record long trainings. Streamers who
                want Shorts from a four-hour session. Small agencies that clip for several clients and need a predictable
                per-minute cost.
              </p>

              <h2>Where to go next</h2>
              <p>
                See <Link href="/features">everything the editor agent does</Link>, check{' '}
                <Link href="/pricing">the plans and every limit</Link>, or read the <Link href="/blog">TrimPulse blog</Link> for
                practical guides on clipping, captions and aspect ratios. Questions are welcome on the{' '}
                <Link href="/contact">contact page</Link>.
              </p>
            </div>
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
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/55">Try the agent</span>
              <h2 className="mt-4 font-serif text-[2.1rem] font-normal leading-[1.05] tracking-[-0.02em] sm:text-[2.9rem]">
                See what the agent does with your next video.
              </h2>
              <p className="mt-4 max-w-[500px] text-[1.02rem] leading-relaxed text-white/70">
                Start free with 15 credits. No card needed.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn btn-primary btn-lg">
                  Start free
                </Link>
                <Link href="/features" className="btn btn-lg border-white/20 bg-transparent text-white hover:bg-white/10">
                  Explore features
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <JsonLd data={[breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])]} />
    </div>
  );
}
