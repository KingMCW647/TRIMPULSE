import Link from 'next/link';
import { PREVIEW_MESSAGE } from '@/lib/runtime';

/** Shown by pages that need the Node server when the app runs in the Sites preview. */
export function PreviewGate({ title }: { title: string }) {
  return (
    <div className="w-full max-w-[420px]">
      <span className="eyebrow">Hosted website</span>
      <h1 className="mt-4 text-[2rem] font-[640] leading-[1.05] tracking-[-0.04em] sm:text-[2.4rem]">{title}</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{PREVIEW_MESSAGE}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          Back to the home page
        </Link>
        <Link href="/pricing" className="btn btn-ghost">
          See pricing
        </Link>
      </div>
    </div>
  );
}
