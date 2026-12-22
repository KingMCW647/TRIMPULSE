'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

/** Functional cookie that remembers the visitor closed the cookie notice. */
export const CONSENT_COOKIE = 'trimpulse_cookie_consent';
const CONSENT_VALUE = 'essential';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function hasConsent(): boolean {
  return document.cookie.split('; ').some((part) => part === `${CONSENT_COOKIE}=${CONSENT_VALUE}`);
}

function writeConsentCookie() {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${CONSENT_VALUE}; Max-Age=${ONE_YEAR_SECONDS}; Path=/; SameSite=Lax${secure}`;
}

function clearConsentCookie() {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
}

/**
 * Minimal cookie notice. TrimPulse sets no analytics or advertising cookies,
 * so the notice explains what is used and only stores the visitor's choice.
 * "Cookie settings" in the footer fires "trimpulse:cookie-settings" to reopen it.
 */
export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!hasConsent()) setVisible(true);

    function reopen() {
      clearConsentCookie();
      setVisible(true);
    }
    window.addEventListener('trimpulse:cookie-settings', reopen);
    return () => window.removeEventListener('trimpulse:cookie-settings', reopen);
  }, []);

  function accept() {
    writeConsentCookie();
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Cookie notice"
      className="cookie-notice fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-[780px] rounded-2xl border border-line bg-bg-elev p-4 shadow-[var(--shadow-lg)] sm:inset-x-6 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"
            aria-hidden="true"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a3 3 0 0 0 3.6 3.6 3 3 0 0 0 3.6 3.6 3 3 0 0 0 2.6 2.6Z" />
              <circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none" />
              <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
              <circle cx="7.5" cy="15" r="1" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <p className="text-sm leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Cookies, kept minimal.</span> We use one essential cookie to keep you signed
            in, and this notice stores your choice. No tracking and no ads.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
          <Link href="/cookies" className="btn btn-ghost btn-sm">
            Cookie policy
          </Link>
          <button type="button" onClick={accept} className="btn btn-primary btn-sm">
            Got it
          </button>
        </div>
      </div>
    </aside>
  );
}
