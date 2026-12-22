import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Cookie policy',
  description:
    'Which cookies and browser storage TrimPulse uses: a sign-in cookie, a cookie that stores your notice choice, a theme preference, and Stripe cookies on Stripe pages. No analytics or advertising cookies.',
  path: '/cookies',
});

const TOC = [
  { id: 'approach', title: 'How we use cookies' },
  { id: 'cookies-we-set', title: 'Cookies we set' },
  { id: 'browser-storage', title: 'Browser storage we use' },
  { id: 'third-party', title: 'Third-party cookies' },
  { id: 'controls', title: 'How to control cookies' },
  { id: 'tracking', title: 'Tracking and Do Not Track' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact' },
];

export default function CookiesPage() {
  return (
    <div className="min-h-screen">
      <SiteNav minimal />
      <main id="main" className="container-tp section">
        <div className="mx-auto max-w-[760px]">
          <span className="eyebrow">Legal</span>
          <h1 className="h1-tp mt-4">Cookie policy</h1>
          <p className="mt-3 text-sm text-muted">Last updated: 22 December 2026</p>
          <p className="lead-tp mt-6 max-w-[680px]">
            TrimPulse uses the smallest set of cookies that makes the service work: one cookie that keeps you signed in, a small
            cookie that remembers you closed the cookie notice, and a browser setting for light or dark mode. We do not use
            analytics, advertising, profiling or cross-site tracking cookies.
          </p>

          <nav aria-label="On this page" className="mt-8 rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">On this page</p>
            <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
              {TOC.map((item, i) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="link text-ink-2">
                    {i + 1}. {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="prose-tp mt-10">
            <section id="approach" className="scroll-mt-24">
              <h2>1. How we use cookies</h2>
              <p>
                Cookies are small files a website stores in your browser. Some are &ldquo;strictly necessary&rdquo;: without them a
                signed-in app cannot work. Under the ePrivacy rules and similar laws, strictly necessary cookies do not need
                consent.
              </p>
              <p>
                We show a small cookie notice on your first visit. It explains what we use. Clicking &ldquo;Got it&rdquo; sets one
                functional cookie that remembers your choice for a year, so the notice does not appear on every page. We set no
                analytics or advertising cookies, so there is nothing optional to opt into today.
              </p>
              <p>
                The only third-party cookies you can meet are set by Stripe on Stripe&rsquo;s own pages when you go through
                Checkout or the Billing Portal. Section 4 explains those.
              </p>
            </section>

            <section id="cookies-we-set" className="scroll-mt-24">
              <h2>2. Cookies we set</h2>
              <div className="not-prose mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
                <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                  <caption className="sr-only">Cookies set by TrimPulse</caption>
                  <thead>
                    <tr className="border-b border-line bg-bg-elev">
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Name
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Purpose
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Type
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Duration
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-ink-2">
                    <tr>
                      <td className="align-top px-4 py-3">
                        <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px] text-ink">trimpulse_session</code>
                      </td>
                      <td className="align-top px-4 py-3">
                        Keeps you signed in after you log in. It holds a random session ID; it is HTTP-only, so page scripts cannot
                        read it, and SameSite=Lax limits it to this site.
                      </td>
                      <td className="align-top px-4 py-3">Strictly necessary</td>
                      <td className="align-top px-4 py-3">30 days after login, or until you sign out</td>
                    </tr>
                    <tr className="border-t border-line">
                      <td className="align-top px-4 py-3">
                        <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px] text-ink">trimpulse_cookie_consent</code>
                      </td>
                      <td className="align-top px-4 py-3">
                        Remembers that you closed the cookie notice. It stores only the value &ldquo;essential&rdquo; and is set
                        only when you click &ldquo;Got it&rdquo; in the notice.
                      </td>
                      <td className="align-top px-4 py-3">Functional (notice choice)</td>
                      <td className="align-top px-4 py-3">12 months, or until you use &ldquo;Cookie settings&rdquo;</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm text-muted">
                We do not set any analytics, advertising, personalisation or social media cookies of our own.
              </p>
            </section>

            <section id="browser-storage" className="scroll-mt-24">
              <h2>3. Browser storage we use</h2>
              <p>
                Local storage works like a cookie but is never sent to our servers automatically. We use one entry to remember your
                display preference:
              </p>
              <div className="not-prose mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
                <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                  <caption className="sr-only">Browser local storage entries used by TrimPulse</caption>
                  <thead>
                    <tr className="border-b border-line bg-bg-elev">
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Key
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Purpose
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Type
                      </th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                        Duration
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-ink-2">
                    <tr>
                      <td className="align-top px-4 py-3">
                        <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px] text-ink">trimpulse-theme</code>
                      </td>
                      <td className="align-top px-4 py-3">
                        Remembers whether you chose light or dark mode. It stores only &ldquo;light&rdquo; or &ldquo;dark&rdquo; and
                        is never sent to the server.
                      </td>
                      <td className="align-top px-4 py-3">Functional preference</td>
                      <td className="align-top px-4 py-3">Until you clear site data in your browser</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="third-party" className="scroll-mt-24">
              <h2>4. Third-party cookies on Stripe pages</h2>
              <p>
                When you click a paid plan you are taken to Stripe&rsquo;s hosted Checkout, and the Billing Portal also runs on
                Stripe. Stripe may set cookies on its own domains (such as stripe.com and js.stripe.com) to process your payment,
                prevent fraud and keep the checkout working. Those cookies are set by Stripe, under Stripe&rsquo;s control; TrimPulse
                never receives your card details. Read Stripe&rsquo;s cookie policy at{' '}
                <a href="https://stripe.com/legal/cookies-policy" target="_blank" rel="noopener noreferrer">
                  stripe.com/legal/cookies-policy
                </a>
                .
              </p>
            </section>

            <section id="controls" className="scroll-mt-24">
              <h2>5. How to control cookies</h2>
              <ul>
                <li>
                  Every major browser lets you view, block and delete cookies and local storage from its privacy or site-data
                  settings. Deleting site data removes the theme preference.
                </li>
                <li>
                  Blocking or deleting the <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px] text-ink">trimpulse_session</code>{' '}
                  cookie means you cannot stay signed in: you will have to log in again on each visit.
                </li>
                <li>
                  To stop Stripe cookies on checkout pages, allow them only for Stripe when you pay. Blocking them can stop
                  Checkout from working.
                </li>
                <li>
                  Click &ldquo;Cookie settings&rdquo; in the footer to delete the{' '}
                  <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px] text-ink">trimpulse_cookie_consent</code> cookie
                  and show the cookie notice again.
                </li>
                <li>Signing out ends your session and clears the session cookie from your browser.</li>
              </ul>
            </section>

            <section id="tracking" className="scroll-mt-24">
              <h2>6. Tracking and Do Not Track</h2>
              <p>
                We do not track you across other websites and we do not build advertising profiles. There are no third-party
                trackers, pixels or fingerprinting scripts on TrimPulse pages. Because we do not track, browser Do Not Track and
                Global Privacy Control signals do not change anything: there is nothing to turn off.
              </p>
            </section>

            <section id="changes" className="scroll-mt-24">
              <h2>7. Changes to this policy</h2>
              <p>
                If we ever add a cookie that is not strictly necessary (for example analytics), we will update this page, ask for
                your consent where the law requires it, and you will be able to say no without losing the service. The &ldquo;Last
                updated&rdquo; date shows when this page last changed.
              </p>
            </section>

            <section id="contact" className="scroll-mt-24">
              <h2>8. Contact</h2>
              <p>
                Questions about cookies or this policy? Use the <Link href="/contact">contact page</Link> and choose the privacy
                topic. See also the <Link href="/privacy">Privacy policy</Link> and the <Link href="/terms">Terms of service</Link>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
      <JsonLd
        data={breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Cookie policy', path: '/cookies' },
        ])}
      />
    </div>
  );
}
