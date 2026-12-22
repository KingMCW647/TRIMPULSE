import Link from 'next/link';
import { CookieSettingsButton } from './CookieSettingsButton';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { ThemeToggle } from './ThemeToggle';

export function SiteNav({ loggedIn = false, minimal = false }: { loggedIn?: boolean; minimal?: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/85 backdrop-blur-xl">
      <div className="container-tp flex h-16 items-center gap-3">
        <Logo href="/" size={28} />
        {!minimal ? (
          <NavLinks />
        ) : (
          <Link href="/" className="focus-ring ml-4 hidden rounded-full px-3 py-2 text-sm font-medium text-muted transition hover:text-ink sm:inline-flex">
            ← Back to home
          </Link>
        )}
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="!h-9 !w-9" />
          {loggedIn ? (
            <Link href="/dashboard" className="btn btn-dark btn-sm">
              Open studio
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="focus-ring hidden rounded-full px-3 py-2 text-sm font-medium text-ink-2 transition hover:text-ink sm:inline-flex"
              >
                Sign in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Start free
              </Link>
            </>
          )}
          {!minimal ? <MobileMenu loggedIn={loggedIn} /> : null}
        </div>
      </div>
    </header>
  );
}

const FOOTER_GROUPS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/#how', label: 'How it works' },
      { href: '/faq', label: 'FAQ' },
      { href: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/signup', label: 'Start free' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy policy' },
      { href: '/terms', label: 'Terms of service' },
      { href: '/cookies', label: 'Cookie policy' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-bg-elev">
      <div className="container-tp grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo href="/" size={26} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            The all-in-one AI editor agent for creators. Upload one long video. Get a week of captioned, reframed,
            export-ready clips.
          </p>
        </div>
        {FOOTER_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{group.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ink-2 transition hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-tp flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} TrimPulse. All rights reserved.</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <CookieSettingsButton />
            <span>1 credit = 1 minute of uploaded video · Prices in USD</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
