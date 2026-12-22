'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function CheckoutBanner({ status }: { status?: string }) {
  const router = useRouter();

  useEffect(() => {
    if (status !== 'success') return;
    // The Stripe webhook can land a moment after the redirect; refresh once.
    const timer = setTimeout(() => router.refresh(), 2500);
    return () => clearTimeout(timer);
  }, [status, router]);

  if (status === 'success') {
    return (
      <div role="status" className="mb-6 rounded-2xl border border-[color:var(--good)]/30 bg-good-soft px-4 py-3 text-sm text-good">
        <span className="font-semibold">Payment received.</span> Your new plan limits turn on as soon as Stripe confirms the
        subscription (usually a few seconds). This page refreshes itself once to check.
      </div>
    );
  }
  if (status === 'cancelled') {
    return (
      <div role="status" className="mb-6 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">
        Checkout was cancelled. You were not charged.
      </div>
    );
  }
  return null;
}
