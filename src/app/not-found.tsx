import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteNav } from '@/components/SiteNav';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page is not on TrimPulse. Go back to the home page, see pricing, or read the blog.',
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: '/', label: 'Home', text: 'See what TrimPulse does and how it works.' },
  { href: '/pricing', label: 'Pricing', text: 'Compare all six plans and billing periods.' },
  { href: '/features', label: 'Features', text: 'See what every upload gives you.' },
  { href: '/blog', label: 'Blog', text: 'Read guides on pricing, captions and exports.' },
  { href: '/faq', label: 'FAQ', text: 'Answers about plans, credits and uploads.' },
  { href: '/contact', label: 'Contact', text: 'Ask a question or report a broken link.' },
];

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <main id="main">
        <section className="section">
          <div className="container-tp max-w-[760px]">
            <span className="eyebrow">Error 404</span>
            <h1 className="display mt-5">This page is not here.</h1>
            <p className="lead-tp mt-5">
              The link may be old, or the page may have moved. Go back to the home page, or pick one of these pages.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="btn btn-primary">
                Back to home
              </Link>
              <Link href="/pricing" className="btn btn-ghost">
                See pricing
              </Link>
            </div>
            <ul className="mt-12 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-2">
              {LINKS.map((item) => (
                <li key={item.href} className="bg-surface">
                  <Link href={item.href} className="focus-ring block h-full px-5 py-4 transition hover:bg-surface-2">
                    <span className="block text-sm font-semibold text-ink">{item.label}</span>
                    <span className="mt-1 block text-sm text-muted">{item.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
