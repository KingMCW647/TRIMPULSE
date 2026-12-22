import Link from 'next/link';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <div className="flex w-full flex-col px-5 py-6 sm:px-10 lg:w-[54%]">
        <div className="flex items-center justify-between">
          <Logo href="/" size={28} />
          <div className="flex items-center gap-2">
            <ThemeToggle className="!h-9 !w-9" />
            <Link href="/pricing" className="focus-ring rounded-full px-3 py-2 text-sm font-medium text-muted hover:text-ink">
              Pricing
            </Link>
          </div>
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          {children}
        </main>
        <p className="text-center text-xs text-muted">Private by default · Monthly credits · Failed jobs refunded</p>
      </div>

      <div className="relative hidden w-[46%] overflow-hidden bg-[#08120e] p-6 text-white lg:block">
        <div
          className="pointer-events-none absolute -right-24 top-10 h-[420px] w-[420px] rounded-full opacity-70 blur-[100px]"
          style={{ background: 'radial-gradient(circle, rgba(45,230,162,0.45), transparent 65%)' }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-0 h-[360px] w-[360px] rounded-full opacity-50 blur-[100px]"
          style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.35), transparent 65%)' }}
          aria-hidden="true"
        />
        <div className="relative flex h-full flex-col justify-between rounded-[26px] border border-white/10 p-10">
          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2de6a2]" /> The all-in-one AI editor agent
          </div>

          <div>
            <p className="max-w-[430px] font-serif text-[2.6rem] leading-[1.06] tracking-[-0.02em]">
              Your next week of posts is already <span className="italic text-[#2de6a2]">in your footage.</span>
            </p>
            <ul className="mt-9 space-y-3.5 text-[15px] text-white/75">
              {[
                'The agent transcribes, cuts and captions for you',
                'Word-timed captions in three styles',
                '9:16, 1:1 and 16:9 from one clip',
                'Music that lowers under your voice',
              ].map((line) => (
                <li key={line} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[#2de6a2]">
                    <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between text-xs text-white/45">
            <span>1 credit = 1 minute of uploaded video</span>
            <Logo href="/" size={18} dark />
          </div>
        </div>
      </div>
    </div>
  );
}
