'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV } from './nav';

/** Desktop main navigation with a current-page marker for assistive tech and a soft highlight. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="ml-6 hidden items-center gap-0.5 md:flex" aria-label="Main">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`focus-ring rounded-full px-3 py-2 text-sm font-medium transition hover:bg-surface-2 hover:text-ink ${
              active ? 'bg-surface-2 text-ink' : 'text-muted'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
