'use client';

/**
 * Footer button that deletes the cookie-notice choice and reopens the notice.
 * CookieNotice listens for the "trimpulse:cookie-settings" window event.
 */
export function CookieSettingsButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('trimpulse:cookie-settings'))}
      className={`focus-ring rounded-sm underline decoration-transparent underline-offset-2 transition hover:text-ink hover:decoration-current ${className}`}
    >
      Cookie settings
    </button>
  );
}
