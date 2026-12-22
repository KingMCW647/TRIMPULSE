'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IntervalPicker } from '@/components/IntervalPicker';
import {
  INTERVAL_META,
  PLANS,
  formatPrice,
  monthlyEquivalent,
  priceFor,
  yearlySavingsPct,
  type BillingInterval,
} from '@/lib/plans';

function Check() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-0.5 shrink-0 text-accent">
      <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PricingCards({
  currentPlan = null,
  loggedIn = false,
  billingEnabled = false,
  planIds,
  initialInterval = 'month',
}: {
  currentPlan?: string | null;
  loggedIn?: boolean;
  billingEnabled?: boolean;
  planIds?: string[];
  initialInterval?: BillingInterval;
}) {
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>(initialInterval);
  const plans = planIds ? PLANS.filter((p) => planIds.includes(p.id)) : PLANS;
  const unit = INTERVAL_META[interval];

  async function upgrade(planId: string) {
    setBusyPlan(planId);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, interval }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error || 'Could not start checkout.');
    } catch {
      setError('Could not reach the billing server. Check your connection and try again.');
    } finally {
      setBusyPlan(null);
    }
  }

  return (
    <div>
      {loggedIn && !billingEnabled ? (
        <div className="mb-6 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          <span className="font-semibold text-ink">Payments are not connected on this deployment yet.</span> Plans below show the
          limits that are already enforced. Add Stripe keys to turn on checkout.
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="mb-6 rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <IntervalPicker value={interval} onChange={setInterval} />
        <p className="text-xs leading-relaxed text-muted sm:text-right">
          {interval === 'year'
            ? 'Yearly billing costs the least per month. Credits still reset on the 1st of each month (UTC).'
            : interval === 'week'
              ? 'Weekly billing is the smallest commitment. Credits still reset on the 1st of each month (UTC).'
              : 'Switch to yearly to pay less per month. Credits reset on the 1st of each month (UTC).'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const featured = plan.id === 'creator';
          const isFree = plan.price === 0;
          const amount = priceFor(plan, interval);
          const perMonth = monthlyEquivalent(plan, interval);
          const savings = interval === 'year' ? yearlySavingsPct(plan) : 0;
          let cta: React.ReactNode;
          if (isCurrent) {
            cta = (
              <button type="button" disabled className="btn btn-ghost w-full">
                Current plan
              </button>
            );
          } else if (isFree) {
            cta = loggedIn ? (
              <button type="button" disabled className="btn btn-ghost w-full">
                Included on every account
              </button>
            ) : (
              <Link href="/signup" className="btn btn-ghost w-full">
                Start free
              </Link>
            );
          } else if (!plan.selfServe) {
            cta = (
              <button type="button" disabled className="btn btn-ghost w-full" title="Not open for self-serve yet">
                Opening soon
              </button>
            );
          } else if (!loggedIn) {
            cta = (
              <Link
                href={`/signup?plan=${plan.id}&interval=${interval}`}
                className={`btn w-full ${featured ? 'btn-primary' : 'btn-dark'}`}
              >
                Start with {plan.name}
              </Link>
            );
          } else {
            cta = (
              <button
                type="button"
                onClick={() => upgrade(plan.id)}
                disabled={busyPlan !== null}
                className={`btn w-full ${featured ? 'btn-primary' : 'btn-dark'}`}
              >
                {busyPlan === plan.id ? 'Opening checkout…' : `Upgrade to ${plan.name}`}
              </button>
            );
          }

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-[22px] border bg-surface p-6 ${
                featured ? 'border-accent shadow-[0_18px_50px_-24px_rgba(46,230,164,0.55)]' : 'border-line'
              }`}
            >
              {featured ? (
                <span className="pill pill-accent absolute -top-3 left-6">Best for weekly posting</span>
              ) : null}
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold tracking-[-0.01em]">{plan.name}</h3>
                <div className="text-right">
                  <span className="text-[2rem] font-semibold leading-none tracking-[-0.04em]">{formatPrice(amount)}</span>
                  <span className="ml-1 text-sm text-muted">{isFree ? '/ month' : unit.suffix}</span>
                </div>
              </div>
              <p className="mt-2 min-h-[42px] text-sm leading-snug text-muted">{plan.tagline}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="pill pill-neutral">{plan.credits.toLocaleString('en-US')} credits / mo</span>
                <span className="pill pill-neutral">{plan.watermark ? '720p + watermark' : '1080p, no watermark'}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {isFree
                  ? 'Free forever. No card needed.'
                  : interval === 'month'
                    ? 'Billed every month. Cancel any time.'
                    : `${unit.cadence} · about ${formatPrice(perMonth)}/mo${savings > 0 ? ` · save ${savings}%` : ''}.`}
              </p>

              <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">{cta}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        Prices in USD. Pick weekly, monthly or yearly billing. 1 credit = 1 minute of uploaded video, rounded up per upload.
        Exports and edits are included. Credits reset on the 1st of each month (UTC), whatever your billing period. Cancel any
        time from the billing portal.
      </p>
    </div>
  );
}
