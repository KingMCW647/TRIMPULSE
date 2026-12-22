import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { POSTS, type BlogPost } from '@/content/blog';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { breadcrumbLd, itemListLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Blog',
  description:
    'Practical guides on turning long videos into short clips: AI editing workflows, caption styles, aspect ratios, clip scores and honest pricing from the TrimPulse team.',
  path: '/blog',
  keywords: ['AI video editing blog', 'short clip workflow', 'caption styles', 'aspect ratio guide', 'podcast to Shorts', 'TrimPulse blog'],
});

function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function Meta({ post }: { post: BlogPost }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="pill pill-accent">{post.category}</span>
      <time dateTime={post.date}>{fmtDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>{post.readingMinutes} min read</span>
    </div>
  );
}

export default async function BlogIndexPage() {
  const user = await getCurrentUser();
  const preview = isWorkersRuntime();
  const [featured, ...rest] = POSTS;

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
          ]),
          itemListLd({
            name: 'TrimPulse Blog',
            items: POSTS.map((post) => ({ name: post.title, path: `/blog/${post.slug}` })),
          }),
        ]}
      />

      <main id="main">
        <section className="section-tight border-b border-line">
          <div className="container-tp">
            <nav aria-label="Breadcrumb" className="text-xs text-muted">
              <Link href="/" className="transition hover:text-ink">
                Home
              </Link>
              <span className="mx-2" aria-hidden="true">
                /
              </span>
              <span className="text-ink-2">Blog</span>
            </nav>
            <div className="mt-8 max-w-[760px]">
              <span className="eyebrow">The TrimPulse blog</span>
              <h1 className="h1-tp mt-4">Guides for posting more clips in less time.</h1>
              <p className="lead-tp mt-5 max-w-[620px]">
                Practical notes on AI editing workflows, captions, aspect ratios and honest pricing — written for creators who
                would rather publish than scrub through an editing program.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container-tp">
            {featured ? (
              <article className="card relative overflow-hidden p-7 sm:p-10">
                <div
                  className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-50 blur-[90px]"
                  style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.45), transparent 65%)' }}
                  aria-hidden="true"
                />
                <div className="relative max-w-[680px]">
                  <div className="flex flex-wrap items-center gap-3">
                    <Meta post={featured} />
                    <span className="pill pill-neutral">Newest</span>
                  </div>
                  <h2 className="h2-tp mt-5">
                    <Link href={`/blog/${featured.slug}`} className="transition hover:text-accent">
                      {featured.title}
                    </Link>
                  </h2>
                  <p className="lead-tp mt-4">{featured.description}</p>
                  <div className="mt-7">
                    <Link href={`/blog/${featured.slug}`} className="btn btn-primary">
                      Read the guide
                      <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </article>
            ) : null}

            {rest.length > 0 ? (
              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((post) => (
                  <article key={post.slug} className="card flex flex-col p-6">
                    <Meta post={post} />
                    <h2 className="h3-tp mt-4">
                      <Link href={`/blog/${post.slug}`} className="transition hover:text-accent">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{post.description}</p>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="focus-ring mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:text-accent"
                    >
                      Read the guide
                      <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="section-tight border-t border-line bg-bg-elev">
          <div className="container-tp flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-[560px]">
              <h2 className="h2-tp">Put the guides to work on your next upload.</h2>
              <p className="lead-tp mt-3">
                Start free with 15 credits each month. No card needed, and failed analysis is refunded.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={user ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                {user ? 'Open your studio' : 'Start free'}
              </Link>
              <Link href="/pricing" className="btn btn-ghost btn-lg">
                See pricing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
