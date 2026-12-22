import Link from 'next/link';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { SignOutButton } from './SignOutButton';
import type { PublicUser } from '@/lib/types';
import type { UsageSummary } from '@/lib/usage';
import { getPlan } from '@/lib/plans';

export type AppSection = 'dashboard' | 'settings' | 'admin' | 'pricing';

export function AppHeader({
  user,
  usage,
  active,
}: {
  user: PublicUser;
  usage: UsageSummary;
  active?: AppSection;
}) {
  const plan = getPlan(user.plan);
  const pct = Math.min(100, Math.round((usage.used / Math.max(1, usage.credits)) * 100));
  const navClass = (section: AppSection) =>
    `focus-ring rounded-full px-3 py-2 text-sm font-medium transition ${
      active === section ? 'text-ink bg-surface-2' : 'text-muted hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Logo href="/dashboard" size={28} />
        <nav className="ml-2 hidden items-center gap-1 sm:flex" aria-label="Main">
          <Link href="/dashboard" className={navClass('dashboard')}>
            Projects
          </Link>
          <Link href="/pricing" className={navClass('pricing')}>
            Pricing
          </Link>
          {user.role === 'admin' ? (
            <Link href="/admin" className={navClass('admin')}>
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Link
            href="/settings"
            className="focus-ring group flex items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pl-3 pr-2 text-xs transition hover:border-line-strong"
            title={`${usage.remaining} of ${usage.credits} credits left this month. Resets ${new Date(usage.resetsAt).toLocaleDateString()}.`}
          >
            <span className="hidden font-semibold text-ink sm:inline">{usage.remaining} credits left</span>
            <span className="font-semibold text-ink sm:hidden">{usage.remaining} credits</span>
            <span className="relative hidden h-1.5 w-16 overflow-hidden rounded-full bg-surface-2 sm:block" aria-hidden="true">
              <span
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ width: `${pct}%`, background: pct > 85 ? 'var(--bad)' : 'var(--accent)' }}
              />
            </span>
            <span className="pill pill-neutral !h-6 !px-2">{plan.name}</span>
          </Link>
          <Link
            href="/settings"
            className={`focus-ring hidden rounded-full px-3 py-2 text-sm font-medium transition sm:inline-flex ${
              active === 'settings' ? 'text-ink bg-surface-2' : 'text-muted hover:text-ink'
            }`}
          >
            Settings
          </Link>
          <ThemeToggle />
          <SignOutButton className="focus-ring hidden rounded-full px-3 py-2 text-sm font-medium text-muted transition hover:text-ink sm:inline-flex" />
        </div>
      </div>
    </header>
  );
}
