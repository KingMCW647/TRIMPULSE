'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { INTERVAL_META, formatPrice, getInterval, getPlan, isPlanId, priceFor } from '@/lib/plans';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function safeNext(next: string | undefined): string | null {
  if (!next) return null;
  return next.startsWith('/') && !next.startsWith('//') ? next : null;
}

function Check() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-0.5 shrink-0 text-accent">
      <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AuthForm({
  mode,
  next,
  plan,
  interval,
  initialEmail = '',
}: {
  mode: 'login' | 'signup';
  next?: string;
  plan?: string;
  interval?: string;
  initialEmail?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedPlan = plan && isPlanId(plan) && plan !== 'free' ? getPlan(plan) : null;
  const billingInterval = getInterval(interval);
  const target = safeNext(next) ?? '/dashboard';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (mode === 'login' && password.length === 0) {
      setError('Enter your password.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'signup' ? { name, email: cleanEmail, password } : { email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Something went wrong. Try again.');
        setBusy(false);
        return;
      }

      // Signup with a paid plan picked: open Stripe Checkout right away.
      if (mode === 'signup' && selectedPlan) {
        try {
          const checkout = await fetch('/api/billing/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: selectedPlan.id, interval: billingInterval }),
          });
          const checkoutData = (await checkout.json().catch(() => ({}))) as { url?: string };
          if (checkout.ok && checkoutData.url) {
            window.location.href = checkoutData.url;
            return;
          }
        } catch {
          // Fall through to Settings, where the plan can be started again.
        }
        router.push(`/settings?plan=${selectedPlan.id}&interval=${billingInterval}`);
        router.refresh();
        return;
      }

      router.push(target);
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-[420px]" noValidate>
      <span className="eyebrow">{mode === 'signup' ? 'Start free' : 'Account'}</span>
      <h1 className="h1-tp mt-4 !text-[2.2rem] sm:!text-[2.6rem]">
        {mode === 'signup' ? (
          <>
            Create your <span className="italic text-accent">account.</span>
          </>
        ) : (
          <>
            Welcome <span className="italic text-accent">back.</span>
          </>
        )}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        {mode === 'signup'
          ? '15 credits are free. No card needed. Your first upload is about two minutes away.'
          : 'Sign in to open your projects and clips.'}
      </p>

      {mode === 'signup' ? (
        <ul className="mt-4 space-y-1.5 text-sm text-ink-2">
          {['15 credits free, no card', 'All caption styles, music and aspect ratios included', '1080p clean exports from $8/month'].map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {mode === 'signup' && selectedPlan ? (
        <div className="mt-5 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink-2">
          You picked <span className="font-semibold text-ink">{selectedPlan.name}</span> (
          {formatPrice(priceFor(selectedPlan, billingInterval))}
          {INTERVAL_META[billingInterval].suffix}, billed {INTERVAL_META[billingInterval].adjective}). Create your account and
          secure checkout opens next to finish the upgrade.{' '}
          <Link href="/pricing" className="link font-semibold text-ink">
            Change plan
          </Link>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mt-5 rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {mode === 'signup' ? (
          <div>
            <label htmlFor="name" className="label">
              Name <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className="input !h-12"
              placeholder="Alex Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          </div>
        ) : null}
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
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
          <div className="flex items-baseline justify-between">
            <label htmlFor="password" className="label">
              Password
            </label>
            {mode === 'signup' ? <span className="text-xs text-muted">At least 8 characters</span> : null}
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
              minLength={mode === 'signup' ? 8 : undefined}
              className="input !h-12 !pr-16"
              placeholder={mode === 'signup' ? 'Choose a password' : 'Your password'}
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

      <button type="submit" disabled={busy} className="btn btn-primary mt-6 !h-12 w-full">
        {busy
          ? mode === 'signup'
            ? 'Creating your account…'
            : 'Signing in…'
          : mode === 'signup'
            ? 'Create free account'
            : 'Sign in'}
      </button>

      {mode === 'signup' ? (
        <p className="mt-4 text-center text-xs leading-relaxed text-muted">
          By creating an account you agree to our{' '}
          <Link href="/terms" className="link">
            Terms of Service
          </Link>
          ,{' '}
          <Link href="/privacy" className="link">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link href="/cookies" className="link">
            Cookie Policy
          </Link>
          .
        </p>
      ) : null}

      <p className="mt-5 text-sm text-muted">
        {mode === 'signup' ? (
          <>
            Already have an account?{' '}
            <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="link font-semibold text-ink">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to TrimPulse?{' '}
            <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="link font-semibold text-ink">
              Create a free account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
