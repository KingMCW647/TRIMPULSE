import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { FAQS } from '@/content/faq';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, faqPageLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'FAQ',
  description:
    'Straight answers about TrimPulse: how the AI editor agent works, how credits and billing work, what exports include, and what happens to your videos.',
  path: '/faq',
  keywords: ['TrimPulse FAQ', 'AI editor agent questions', 'video clipping credits', 'TrimPulse pricing questions'],
});

function anchorFor(index: number): string {
  return `q-${index + 1}`;
}

export default async function FaqPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}

      <main id="main">
        <section className="relative overflow-hidden border-b border-line">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[360px]" aria-hidden="true" />
          <div className="container-tp relative py-16 sm:py-20">
            <div className="max-w-[760px]">
              <span className="eyebrow">FAQ</span>
              <h1 className="h1-tp mt-5">Questions, answered plainly.</h1>
              <p className="lead-tp mt-6 max-w-[620px]">
                Everything below is about how TrimPulse works today: the editor agent, credits, exports, privacy and billing. If
                your question is not here, send it through the{' '}
                <Link href="/contact" className="link font-semibold text-ink">
                  contact page
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container-tp grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
            {/* On this page */}
            <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">On this page</p>
              <ol className="mt-4 flex flex-wrap gap-2 lg:flex-col lg:gap-0.5">
                {FAQS.map((item, i) => (
                  <li key={item.q}>
                    <a
                      href={`#${anchorFor(i)}`}
                      className="focus-ring block rounded-lg py-1.5 text-sm leading-snug text-muted transition hover:text-ink lg:pr-2"
                    >
                      {item.q}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/* Questions */}
            <div className="border-t border-line">
              {FAQS.map((item, i) => (
                <section key={item.q} id={anchorFor(i)} className="scroll-mt-24 border-b border-line py-7">
                  <h2 className="h3-tp">{item.q}</h2>
                  <p className="mt-3 max-w-[680px] text-[1.02rem] leading-relaxed text-ink-2">{item.a}</p>
                </section>
              ))}

              <div className="card mt-10 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div>
                  <h2 className="h3-tp">Still have a question?</h2>
                  <p className="mt-2 max-w-[420px] text-sm leading-relaxed text-muted">
                    Ask about plans, billing, a bug or anything the agent should do. You can also start free and see the studio
                    with your own video.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-3">
                  <Link href="/contact" className="btn btn-ghost">
                    Contact us
                  </Link>
                  <Link href={user ? '/dashboard' : '/signup'} className="btn btn-primary">
                    {user ? 'Open studio' : 'Start free'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <JsonLd data={[faqPageLd(FAQS), breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])]} />
    </div>
  );
}
