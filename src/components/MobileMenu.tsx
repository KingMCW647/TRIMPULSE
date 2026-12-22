'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { NAV } from './nav';

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

const LINKS = [...NAV, { href: '/faq', label: 'FAQ' }, { href: '/contact', label: 'Contact' }];

/** Small-screen menu. Closes after a tap on a link, a click outside, or Escape. */
export function MobileMenu({ loggedIn = false }: { loggedIn?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);

  function close() {
    if (ref.current) ref.current.open = false;
  }

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const menu = ref.current;
      if (menu && menu.open && !menu.contains(event.target as Node)) {
        menu.open = false;
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <details ref={ref} className="group relative md:hidden">
      <summary
        className="focus-ring flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full border border-line text-ink-2 transition hover:bg-surface-2 [&::-webkit-details-marker]:hidden"
        aria-label="Open menu"
      >
        <MenuIcon />
      </summary>
      <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-lg)]">
        {LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={close}
            className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
          >
            {item.label}
          </Link>
        ))}
        {!loggedIn ? (
          <Link
            href="/login"
            onClick={close}
            className="mt-1 block rounded-xl border-t border-line px-3 py-2.5 text-sm font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
          >
            Sign in
          </Link>
        ) : null}
      </div>
    </details>
  );
}
