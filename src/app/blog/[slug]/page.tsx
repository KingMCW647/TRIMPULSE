import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { PreviewBanner } from '@/components/PreviewBanner';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { POSTS, getPost, relatedPosts } from '@/content/blog';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { articleLd, breadcrumbLd, pageMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    keywords: post.keywords,
    type: 'article',
    publishedTime: post.date,
    modifiedTime: post.updated ?? post.date,
    authors: [post.author],
    tags: post.keywords,
  });
}

function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function Arrow() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const user = await getCurrentUser();
  const preview = isWorkersRuntime();
  const related = relatedPosts(post.slug, 2);
  const path = `/blog/${post.slug}`;

  return (
    <div className="min-h-screen">
      <SiteNav loggedIn={Boolean(user)} />
      {preview ? <PreviewBanner /> : null}
      <JsonLd
        data={[
          articleLd({
            title: post.title,
            description: post.description,
            path,
            datePublished: post.date,
            dateModified: post.updated ?? post.date,
            author: post.author,
            keywords: post.keywords,
            section: post.category,
          }),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: post.title, path },
          ]),
        ]}
      />

      <main id="main">
        <article>
          <header className="section-tight border-b border-line">
            <div className="container-tp">
              <nav aria-label="Breadcrumb" className="text-xs text-muted">
                <Link href="/" className="transition hover:text-ink">
                  Home
                </Link>
                <span className="mx-2" aria-hidden="true">
                  /
                </span>
                <Link href="/blog" className="transition hover:text-ink">
                  Blog
                </Link>
                <span className="mx-2" aria-hidden="true">
                  /
                </span>
                <span className="text-ink-2" aria-current="page">
                  {post.category}
                </span>
              </nav>

              <div className="mt-8 max-w-[760px]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
                  <span className="pill pill-accent">{post.category}</span>
                  <time dateTime={post.date}>{fmtDate(post.date)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{post.readingMinutes} min read</span>
                </div>
                <h1 className="h1-tp mt-5">{post.title}</h1>
                <p className="mt-5 text-[1.15rem] leading-relaxed text-ink-2 sm:text-[1.25rem]">{post.lead}</p>
                <p className="mt-6 text-sm text-muted">
                  By <span className="font-semibold text-ink">{post.author}</span> · {post.authorRole}
                  {post.updated ? <> · Updated {fmtDate(post.updated)}</> : null}
                </p>
              </div>
            </div>
          </header>

          <div className="container-tp grid gap-10 py-12 lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)] lg:gap-16">
            <div>
              <aside
                aria-label="Key takeaways"
                className="rounded-[20px] border border-[color:var(--accent)]/25 bg-accent-soft p-6"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Key takeaways</p>
                <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-ink-2">
                  {post.takeaways.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-1 shrink-0 text-accent">
                        <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </aside>

              <div className="prose-tp mt-10">
                {post.sections.map((section, i) => (
                  <section key={section.heading ?? i}>
                    {section.heading ? <h2>{section.heading}</h2> : null}
                    {section.paragraphs?.map((paragraph, j) => (
                      <p key={j}>{paragraph}</p>
                    ))}
                    {section.bullets && section.bullets.length > 0 ? (
                      <ul>
                        {section.bullets.map((item, j) => (
                          <li key={j}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                    {section.quote ? <blockquote>{section.quote}</blockquote> : null}
                  </section>
                ))}
              </div>

              {/* Inline CTA after the argument lands */}
              <aside className="mt-12 rounded-[24px] border border-[color:var(--accent)]/30 bg-accent-soft p-7 sm:p-8">
                <span className="eyebrow">TrimPulse</span>
                <h2 className="h3-tp mt-3 text-[1.6rem]">Turn your next long video into a week of clips.</h2>
                <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-ink-2">
                  Upload once. The agent transcribes, picks the moments, captions, reframes and exports. Start free with 15 credits — no card
                  needed, and failed analysis is refunded.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={user ? '/dashboard' : '/signup'} className="btn btn-primary">
                    {user ? 'Open your studio' : 'Start free'} <Arrow />
                  </Link>
                  <Link href="/pricing" className="btn btn-ghost">
                    See plans from $8
                  </Link>
                </div>
              </aside>

              <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
                <p>
                  Written by <span className="font-semibold text-ink">{post.author}</span> · {post.authorRole}
                </p>
                <Link href="/blog" className="link font-semibold text-ink">
                  ← All guides
                </Link>
              </div>
            </div>

            <aside className="lg:pt-2" aria-label="More guides">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Keep reading</p>
              <div className="mt-4 space-y-4">
                {related.map((item) => (
                  <article key={item.slug} className="card p-5">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span className="pill pill-accent">{item.category}</span>
                      <span>{item.readingMinutes} min read</span>
                    </div>
                    <h3 className="h3-tp mt-3 text-[1.15rem]">
                      <Link href={`/blog/${item.slug}`} className="transition hover:text-accent">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                    <Link
                      href={`/blog/${item.slug}`}
                      className="focus-ring mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:text-accent"
                    >
                      Read the guide <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                ))}
              </div>
            </aside>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
