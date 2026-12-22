'use client';

import { useState } from 'react';

export function BillingPortalButton({ disabled = false }: { disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error || 'Could not open the billing portal.');
    } catch {
      setError('Could not reach the billing server. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={openPortal} disabled={busy || disabled} className="btn btn-ghost btn-sm" title={disabled ? 'Connect Stripe billing first' : undefined}>
        {busy ? 'Opening…' : 'Manage billing'}
      </button>
      {error ? <p className="mt-2 text-xs text-bad">{error}</p> : null}
    </div>
  );
}
