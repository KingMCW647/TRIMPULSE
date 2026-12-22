'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Compact two-field signup used in the landing hero and CTA.
 * Creates the account and opens the studio right away.
 */
export function QuickSignupForm({ preview = false }: { preview?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not create your account. Try again.');
        setBusy(false);
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Create a free TrimPulse account" className="mt-6">
      {error ? (
        <div role="alert" className="mb-4 rounded-xl border border-[color:var(--bad)]/30 bg-bad-soft px-3.5 py-2.5 text-sm text-bad">
          {error}
        </div>
      ) : null}
      <div className="grid gap-3">
        <div>
          <label htmlFor="quick-email" className="label">
            Email
          </label>
          <input
            id="quick-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            className="input !h-12"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="quick-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="quick-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              className="input !h-12 !pr-16"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="focus-ring absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
      </div>
      <button type="submit" disabled={busy} className="btn btn-primary mt-4 !h-12 w-full">
        {busy ? 'Creating your account…' : 'Create free account'}
      </button>
      <p className="mt-3 text-center text-xs leading-relaxed text-muted">
        No card needed · 15 credits included · Failed jobs refunded
      </p>
      <p className="mt-2 text-center text-xs leading-relaxed text-muted">
        By continuing you agree to our{' '}
        <Link href="/terms" className="link">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="link">
          Privacy Policy
        </Link>
        .
      </p>
      {preview ? (
        <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-center text-xs leading-relaxed text-ink-2">
          Account creation needs the full TrimPulse server, which is not running on this hosted site.
        </p>
      ) : null}
    </form>
  );
}
