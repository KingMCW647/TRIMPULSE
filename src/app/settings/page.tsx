import type { Metadata } from 'next';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { BillingPortalButton } from '@/components/BillingPortalButton';
import { CheckoutBanner } from '@/components/CheckoutBanner';
import { PricingCards } from '@/components/PricingCards';
import { SignOutButton } from '@/components/SignOutButton';
import { requireUser, toPublicUser } from '@/lib/auth';
import { getSubscription } from '@/lib/billing';
import { formatDuration } from '@/lib/serialize';
import { INTERVAL_META, formatPrice, getInterval, getPlan, isPlanId, priceFor } from '@/lib/plans';
import { billingEnabled } from '@/lib/stripe';
import { getStorageUsedBytes, getUsageSummary } from '@/lib/usage';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

function fmtBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; plan?: string; interval?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const usage = getUsageSummary(user.id, user.plan);
  const plan = getPlan(user.plan);
  const sub = getSubscription(user.id);
  const storageBytes = getStorageUsedBytes(user.id);
  const stripeReady = billingEnabled();
  const pickedPlan = params.plan && isPlanId(params.plan) && params.plan !== 'free' ? getPlan(params.plan) : null;
  const pickedInterval = getInterval(params.interval);
  const pct = Math.min(100, Math.round((usage.used / Math.max(1, usage.credits)) * 100));
  const resets = new Date(new Date(usage.resetsAt).getTime() + 1).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const subActive = sub && (sub.status === 'active' || sub.status === 'trialing');

  return (
    <div className="min-h-screen">
      <AppHeader user={toPublicUser(user)} usage={usage} active="settings" />
      <main className="mx-auto max-w-[1180px] px-4 pb-24 pt-8 sm:px-6">
        <span className="eyebrow">Account</span>
        <h1 className="mt-2 text-[2rem] font-[640] leading-[1.05] tracking-[-0.04em] sm:text-[2.5rem]">Settings</h1>

        <div className="mt-6">
          <CheckoutBanner status={params.checkout} />
        </div>

        {pickedPlan && user.plan !== pickedPlan.id ? (
          <div className="mb-6 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink-2">
            You picked <span className="font-semibold text-ink">{pickedPlan.name}</span> (
            {formatPrice(priceFor(pickedPlan, pickedInterval))}
            {INTERVAL_META[pickedInterval].suffix}, billed {INTERVAL_META[pickedInterval].adjective}). Choose{' '}
            <span className="font-semibold text-ink">Upgrade to {pickedPlan.name}</span> below to activate it.
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Account */}
          <section className="card p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Account</h2>
            <p className="mt-4 text-xl font-semibold tracking-[-0.02em]">{user.name}</p>
            <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="pill pill-accent">{plan.name} plan</span>
              {user.role === 'admin' ? <span className="pill pill-neutral">Admin</span> : null}
            </div>
            <p className="mt-4 text-xs text-muted">
              Member since {new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
            <div className="mt-5 border-t border-line pt-4">
              <SignOutButton label="Sign out of this device" />
            </div>
          </section>

          {/* Usage */}
          <section className="card p-6 lg:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">This month&apos;s usage</h2>
                <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
                  {usage.used} <span className="text-base font-medium text-muted">of {usage.credits} credits used</span>
                </p>
              </div>
              <span className="pill pill-good">{usage.remaining} left</span>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Credits used">
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct > 85 ? 'var(--bad)' : 'var(--accent)' }} />
            </div>
            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-bg px-4 py-3">
                <p className="text-xs text-muted">Credits reset</p>
                <p className="mt-1 font-semibold">{resets}</p>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <p className="text-xs text-muted">Video exported</p>
                <p className="mt-1 font-semibold">{formatDuration(usage.renderSeconds)}</p>
              </div>
              <div className="rounded-xl bg-bg px-4 py-3">
                <p className="text-xs text-muted">Storage used</p>
                <p className="mt-1 font-semibold">{fmtBytes(storageBytes)} <span className="font-normal text-muted">of {plan.storageGB} GB</span></p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              1 credit = 1 minute of uploaded video, rounded up per upload. Failed uploads are refunded to this monthly balance
              automatically. Exports and edits are included.
            </p>
          </section>
        </div>

        {/* Billing status */}
        <section className="card mt-4 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">Billing</h2>
            {sub ? (
              <p className="mt-2 text-sm text-ink-2">
                Stripe subscription status:{' '}
                <span className="font-semibold text-ink">{sub.status}</span>
                {sub.plan && sub.plan !== 'free' ? (
                  <>
                    {' '}
                    · plan {getPlan(sub.plan).name} · billed {INTERVAL_META[getInterval(sub.billing_interval)].adjective}
                  </>
                ) : null}
                {subActive ? <> · renews or ends per Stripe schedule</> : null}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">
                No paid subscription on file. You are on the {plan.name} plan.{' '}
                {!stripeReady ? 'Stripe is not connected on this deployment yet.' : ''}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sub?.stripe_customer_id ? <BillingPortalButton disabled={!stripeReady} /> : null}
            <Link href="/pricing" className="btn btn-ghost btn-sm">
              Pricing details
            </Link>
          </div>
        </section>

        {/* Plans */}
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">Plans</h2>
          <p className="mt-1.5 text-sm text-muted">Change any time. Upgrades and cancellations are handled securely by Stripe.</p>
          <div className="mt-6">
            <PricingCards loggedIn currentPlan={user.plan} billingEnabled={stripeReady} initialInterval={pickedInterval} />
          </div>
        </section>
      </main>
    </div>
  );
}
