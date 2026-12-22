import Link from 'next/link';

/**
 * TRIMPULSE wordmark: "TRIM" in the text color, "PULSE" in the brand mint,
 * with a thin gradient underline that fades to the right.
 * `size` is the mark's height in px; the wordmark is scaled from it.
 * `dark` forces the on-black version (white TRIM, mint PULSE) for dark panels.
 */
export function Logo({
  href = '/',
  size = 30,
  dark = false,
  className = '',
}: {
  href?: string;
  size?: number;
  dark?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`tp-logo no-underline ${dark ? 'tp-logo-dark' : ''} ${className}`}
      aria-label="TRIMPULSE home"
      style={{ fontSize: `${Math.round(size * 0.72)}px` }}
    >
      <span className="tp-logo-word" aria-hidden="true">
        <span className="tp-logo-trim">TRIM</span>
        <span className="tp-logo-pulse">PULSE</span>
      </span>
    </Link>
  );
}
