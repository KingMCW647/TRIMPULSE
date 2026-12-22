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

/**
 * Editorial price list for the landing page: one row per plan, hairline rules,
 * serif numbers, no cards. Same checkout behaviour as PricingCards.
 */
export function PlanList({
  currentPlan = null,
  loggedIn = false,
  billingEnabled = false,
  planIds,
}: {
  currentPlan?: string | null;
  loggedIn?: boolean;
  billingEnabled?: boolean;
  planIds?: string[];
}) {
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>('month');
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
        <p className="mb-6 text-sm leading-relaxed text-muted">
          <span className="font-semibold text-ink">Payments are not connected on this deployment yet.</span> The limits below
          are already enforced by the server. Add Stripe keys to turn on checkout.
        </p>
      ) : null}
      {error ? (
        <div role="alert" className="mb-6 rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <IntervalPicker value={interval} onChange={setInterval} />
        <p className="text-sm text-muted">
          {interval === 'year'
            ? 'Yearly costs the least per month. Credits still reset each month.'
            : interval === 'week'
              ? 'Weekly is the smallest commitment. Credits still reset each month.'
              : 'Switch to yearly to pay less per month.'}
        </p>
      </div>

      <ul className="border-t border-line">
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
            <li
              key={plan.id}
              className="grid gap-x-8 gap-y-5 border-b border-line py-8 md:grid-cols-[1.2fr_0.72fr_0.72fr_auto] md:items-center"
            >
              <div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="font-serif text-[1.8rem] leading-none tracking-[-0.015em] text-ink">{plan.name}</h3>
                  {featured ? (
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                      Best for weekly posting
                    </span>
                  ) : null}
                </div>
                <p className="mt-2.5 max-w-[300px] text-sm leading-relaxed text-muted">{plan.tagline}</p>
              </div>

              <div>
                <p className="font-serif text-[1.65rem] leading-none tracking-[-0.01em] text-ink">
                  {plan.credits.toLocaleString('en-US')}
                  <span className="ml-1.5 font-sans text-xs font-medium tracking-normal text-muted">credits / mo</span>
                </p>
                <p className="mt-2 text-xs text-muted">Up to {plan.maxClips} clips per upload</p>
              </div>

              <div>
                <p className="text-sm font-medium text-ink">{plan.watermark ? '720p + watermark' : '1080p, no watermark'}</p>
                <p className="mt-2 text-xs text-muted">{isFree ? 'No card needed' : 'All styles and exports included'}</p>
              </div>

              <div className="flex items-center justify-between gap-6 sm:gap-10 md:flex-col md:items-end md:gap-3">
                <div className="md:text-right">
                  <p className="font-serif text-[2.1rem] leading-none tracking-[-0.02em] text-ink">
                    {formatPrice(amount)}
                    <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">
                      {isFree ? '/mo' : unit.suffix}
                    </span>
                  </p>
                  {!isFree ? (
                    <p className="mt-1.5 text-xs text-muted">
                      {interval === 'month'
                        ? 'Billed monthly'
                        : `${formatPrice(perMonth)}/mo${savings > 0 ? ` · save ${savings}%` : ''}`}
                    </p>
                  ) : null}
                </div>
                <div className="w-[190px] max-w-[58%] md:max-w-none">{cta}</div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-6 max-w-[760px] text-xs leading-relaxed text-muted">
        Prices in USD. Pick weekly, monthly or yearly billing — yearly costs the least per month. 1 credit = 1 minute of
        uploaded video, rounded up per upload. Exports and edits are included. Credits reset on the 1st of each month (UTC) and
        do not roll over, whatever your billing period. Cancel any time from the billing portal.
      </p>
    </div>
  );
}
