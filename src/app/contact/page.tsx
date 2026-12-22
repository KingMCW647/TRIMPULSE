import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/ContactForm';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description:
    'Contact the TrimPulse team about plans and billing, a bug report, a partnership or a privacy request. Send a message through the contact form.',
  path: '/contact',
  keywords: ['contact TrimPulse', 'TrimPulse support', 'TrimPulse billing question'],
});

const REASONS = [
  {
    title: 'Plans and billing',
    body: 'Questions about credits, an invoice, upgrading or cancelling. Include the email on your account.',
  },
  {
    title: 'Bug reports',
    body: 'Tell us what you did, what you expected and what happened instead. The project name helps.',
  },
  {
    title: 'Partnerships',
    body: 'Agencies, podcast networks, coaches and tools that want to work with TrimPulse.',
  },
  {
    title: 'Privacy requests',
    body: 'Ask for a copy of your account data or deletion of your account. Mention the email you signed up with.',
  },
];

export default async function ContactPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}

      <main id="main">
        <section className="relative overflow-hidden">
          <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden="true" />
          <div className="container-tp relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            {/* Intro */}
            <div>
              <span className="eyebrow">Contact</span>
              <h1 className="h1-tp mt-5">Talk to a human.</h1>
              <p className="lead-tp mt-6 max-w-[520px]">
                Questions about a plan, a bill, a bug or something you want the editor agent to do? Send a message. It goes
                straight to the TrimPulse team’s inbox in the database.
              </p>

              <ul className="mt-9 grid gap-5 sm:grid-cols-2">
                {REASONS.map((item) => (
                  <li key={item.title} className="border-t border-line pt-4">
                    <h2 className="text-[15px] font-semibold text-ink">{item.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.body}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-9 rounded-2xl border border-line bg-bg-elev px-5 py-4 text-sm leading-relaxed text-muted">
                Looking for a quick answer? The <Link href="/faq" className="link font-semibold text-ink">FAQ</Link> covers
                credits, exports, privacy and how the agent works. For account-specific help, sign in and write from the email
                you used, or include it in your message.
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {user ? (
                  <Link href="/dashboard" className="btn btn-dark">
                    Back to your studio
                  </Link>
                ) : (
                  <>
                    <Link href="/signup" className="btn btn-primary">
                      Start free
                    </Link>
                    <Link href="/pricing" className="btn btn-ghost">
                      See pricing
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Form card */}
            <div className="card self-start p-6 sm:p-8">
              <ContactForm preview={preview} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <JsonLd data={[breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])]} />
    </div>
  );
}
