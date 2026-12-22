import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { PricingCards } from '@/components/PricingCards';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { FAQS } from '@/content/faq';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, faqPageLd, pageMetadata } from '@/lib/seo';
import { billingEnabled } from '@/lib/stripe';

export const metadata: Metadata = pageMetadata({
  title: 'Pricing',
  description:
    'TrimPulse pricing: 1 credit = 1 minute of uploaded video. Free, $8, $17, $35, $59 and $68 plans, billed weekly, monthly or yearly. Clean 1080p exports from $8, every feature on every plan, self-serve billing by Stripe.',
  path: '/pricing',
  keywords: [
    'TrimPulse pricing',
    'AI video editor pricing',
    'AI clipping tool cost',
    'video credit pricing',
    'pay per minute video editing',
    'short clip export pricing',
  ],
});

const ROWS: { label: string; values: Record<string, string> }[] = [
  {
    label: 'Price / month (monthly billing)',
    values: { free: '$0', starter: '$8', creator: '$17', pro: '$35', studio: '$59', agency: '$68' },
  },
  {
    label: 'Credits each month',
    values: { free: '15', starter: '120', creator: '400', pro: '1,000', studio: '2,500', agency: '6,000' },
  },
  {
    label: 'Clips per upload',
    values: { free: '3', starter: '4', creator: '6', pro: '8', studio: '10', agency: '12' },
  },
  {
    label: 'Longest single upload',
    values: { free: '15 min', starter: '60 min', creator: '2 hr', pro: '3 hr', studio: '4 hr', agency: '8 hr' },
  },
  {
    label: 'Largest file',
    values: { free: '300 MB', starter: '600 MB', creator: '1 GB', pro: '1.5 GB', studio: '2 GB', agency: '3 GB' },
  },
  {
    label: 'Storage included',
    values: { free: '2.5 GB', starter: '25.5 GB', creator: '100.5 GB', pro: '250.5 GB', studio: '500.5 GB', agency: '1,000.5 GB' },
  },
  {
    label: 'Export quality',
    values: {
      free: '720p + watermark',
      starter: '1080p, no watermark',
      creator: '1080p, no watermark',
      pro: '1080p, no watermark',
      studio: '1080p, no watermark',
      agency: '1080p, no watermark',
    },
  },
  {
    label: 'All caption styles and music tracks',
    values: { free: 'Yes', starter: 'Yes', creator: 'Yes', pro: 'Yes', studio: 'Yes', agency: 'Yes' },
  },
  {
    label: '9:16, 1:1 and 16:9 exports',
    values: { free: 'Yes', starter: 'Yes', creator: 'Yes', pro: 'Yes', studio: 'Yes', agency: 'Yes' },
  },
  {
    label: 'SRT file and cover image',
    values: { free: 'Yes', starter: 'Yes', creator: 'Yes', pro: 'Yes', studio: 'Yes', agency: 'Yes' },
  },
];

const PLAN_COLUMNS = [
  { id: 'free', name: 'Free' },
  { id: 'starter', name: 'Starter' },
  { id: 'creator', name: 'Advanced' },
  { id: 'pro', name: 'Creator' },
  { id: 'studio', name: 'Professional' },
  { id: 'agency', name: 'Studio' },
];

/** Pricing questions reused from the single FAQ source of truth. */
const PRICING_FAQS = [FAQS[3], FAQS[4], FAQS[10], FAQS[7], FAQS[8]];

export default async function PricingPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}
      <JsonLd
        data={[
          faqPageLd(PRICING_FAQS),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Pricing', path: '/pricing' },
          ]),
        ]}
      />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[460px]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-40 right-[8%] h-[420px] w-[420px] rounded-full opacity-50 blur-[110px]"
            style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
            aria-hidden="true"
          />
          <div className="container-tp relative py-16 sm:py-20">
            <div className="mx-auto max-w-[760px] text-center">
              <span className="eyebrow">Pricing</span>
              <h1 className="display mt-5">
                Priced by the minute. <span className="text-accent">Not by the mystery credit.</span>
              </h1>
              <p className="lead-tp mx-auto mt-6 max-w-[600px]">
                One credit is one minute of uploaded video, rounded up per upload. Edits, captions, music and exports are included
                on every plan. Failed jobs never cost extra — failed uploads are refunded to your monthly balance. Pick weekly,
                monthly or yearly billing — yearly costs the least per month.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
                <span className="flex items-center gap-2">No card needed for Free</span>
                <span aria-hidden="true">·</span>
                <span>Weekly, monthly or yearly billing</span>
                <span aria-hidden="true">·</span>
                <span>Cancel any time from the billing portal</span>
                <span aria-hidden="true">·</span>
                <span>Prices in USD</span>
              </div>
            </div>
          </div>
        </section>

        {/* Cards */}
        <section className="section-tight">
          <div className="container-tp">
            <div className="mx-auto mb-8 max-w-[640px] text-center">
              <span className="eyebrow">Plans and prices</span>
              <h2 className="h2-tp mt-4">Pick the plan that fits your week.</h2>
              <p className="lead-tp mt-4">Every plan has every feature. Price and limits are the only differences.</p>
            </div>
            <PricingCards loggedIn={Boolean(user)} currentPlan={user?.plan ?? null} billingEnabled={billingEnabled()} />
          </div>
        </section>

        {/* Full comparison */}
        <section className="section border-t border-line bg-bg-elev">
          <div className="container-tp">
            <div className="max-w-[640px]">
              <span className="eyebrow">Compare plans</span>
              <h2 className="h2-tp mt-4">Every limit, side by side.</h2>
              <p className="lead-tp mt-4">These limits are enforced by the server, not just listed on a page.</p>
            </div>
            <div className="mt-8 overflow-hidden rounded-[22px] border border-line bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                  <caption className="sr-only">TrimPulse plan comparison</caption>
                  <thead>
                    <tr className="border-b border-line">
                      <th className="w-[26%] px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Feature</th>
                      {PLAN_COLUMNS.map((col) => (
                        <th
                          key={col.id}
                          className={`px-4 py-4 text-sm font-semibold ${col.id === 'creator' ? 'bg-accent-soft text-ink' : 'text-ink'}`}
                        >
                          {col.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((row) => (
                      <tr key={row.label} className="border-b border-line last:border-b-0">
                        <th scope="row" className="px-5 py-3.5 text-sm font-medium text-ink-2">
                          {row.label}
                        </th>
                        {PLAN_COLUMNS.map((col) => (
                          <td
                            key={col.id}
                            className={`px-4 py-3.5 ${col.id === 'creator' ? 'bg-accent-soft/50 font-medium text-ink' : 'text-ink-2'}`}
                          >
                            {row.values[col.id] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-line px-5 py-3 text-xs text-muted">
                1 credit = 1 minute of uploaded video, rounded up per upload. Unused credits reset on the 1st of each month (UTC)
                and do not roll over, whatever your billing period. Storage includes the 0.5 GB every account gets. Prices in this
                table are for monthly billing; the cards above show weekly and yearly prices too.
              </p>
            </div>
          </div>
        </section>

        {/* How billing works */}
        <section className="section">
          <div className="container-tp">
            <div className="max-w-[640px]">
              <span className="eyebrow">Billing, plainly</span>
              <h2 className="h2-tp mt-4">No surprises on your card.</h2>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                {
                  t: 'When credits are taken',
                  b: 'Credits are deducted when an upload is accepted, after we confirm the file is a readable video and within your limits. If we reject the file, nothing is charged.',
                },
                {
                  t: 'When a job fails',
                  b: 'Exports are included, so a failed export never costs credits. If analysis fails after credits were deducted, the same amount is returned to your monthly balance automatically.',
                },
                {
                  t: 'Changes and cancellation',
                  b: 'Plan changes and cancellations are handled by Stripe’s billing portal. When a paid subscription ends, the account returns to Free limits at the end of the billing period; existing files stay in your library.',
                },
              ].map((item) => (
                <div key={item.t} className="card p-6 sm:p-7">
                  <h3 className="h3-tp">{item.t}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{item.b}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-relaxed text-muted">
              Every plan is self-serve. Payments are processed by Stripe; TrimPulse never sees your card details. Paid plans renew
              every week, month or year, based on the billing period you pick, until you cancel. Read the full rules in the{' '}
              <Link href="/terms" className="link">
                Terms of Service
              </Link>
              .
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="section border-t border-line bg-bg-elev">
          <div className="container-tp grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <span className="eyebrow">Pricing questions</span>
              <h2 className="h2-tp mt-4">Before you upgrade.</h2>
              <p className="lead-tp mt-4">
                Still comparing? Read all questions on the{' '}
                <Link href="/faq" className="link font-semibold text-ink">
                  FAQ page
                </Link>{' '}
                or{' '}
                <Link href="/contact" className="link font-semibold text-ink">
                  ask us directly
                </Link>
                .
              </p>
            </div>
            <div className="space-y-3">
              {PRICING_FAQS.map((item) => (
                <details key={item.q} className="card group p-0">
                  <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 rounded-[20px] px-5 py-4 text-left text-[1.02rem] font-semibold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-muted transition group-open:rotate-45"
                      aria-hidden="true"
                    >
                      <svg width="13" height="13" viewBox="0 0 20 20" fill="none">
                        <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-[15px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container-tp py-16 sm:py-20">
          <div className="relative overflow-hidden rounded-[28px] bg-[#08120f] px-6 py-12 text-[#f2f7f4] sm:px-12 sm:py-14">
            <div
              className="pointer-events-none absolute -right-24 -top-28 h-[340px] w-[340px] rounded-full opacity-60 blur-[90px]"
              style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.5), transparent 65%)' }}
              aria-hidden="true"
            />
            <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
              <div className="max-w-[560px]">
                <h2 className="font-serif text-[1.9rem] font-normal leading-[1.08] tracking-[-0.02em] sm:text-[2.5rem]">
                  Try the whole studio free.
                </h2>
                <p className="mt-3 text-[1.02rem] leading-relaxed text-white/70">
                  15 credits each month, no card needed. Upgrade to Starter for clean 1080p at $8 a month, or $79 a year.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link href={user ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                  {user ? 'Open your studio' : 'Start free'}
                </Link>
                <Link href="/features" className="btn btn-lg border-white/20 bg-transparent text-white hover:bg-white/10">
                  See features
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
