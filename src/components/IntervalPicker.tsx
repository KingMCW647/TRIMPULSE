'use client';

import { BILLING_INTERVALS, INTERVAL_META, type BillingInterval } from '@/lib/plans';

/** Segmented control that switches plan prices between weekly, monthly and yearly billing. */
export function IntervalPicker({
  value,
  onChange,
  className = '',
}: {
  value: BillingInterval;
  onChange: (interval: BillingInterval) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Billing period"
      className={`inline-flex rounded-full border border-line bg-surface p-1 ${className}`}
    >
      {BILLING_INTERVALS.map((id) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            className={`focus-ring rounded-full px-4 py-1.5 text-sm font-semibold transition sm:px-5 ${
              active ? 'bg-ink text-bg shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink'
            }`}
          >
            {INTERVAL_META[id].label}
          </button>
        );
      })}
    </div>
  );
}
