import { PREVIEW_MESSAGE } from '@/lib/runtime';

/** Slim strip on the marketing pages when the app runs in the Sites preview. */
export function PreviewBanner() {
  return (
    <div role="status" className="border-b border-line bg-accent-soft">
      <p className="mx-auto max-w-[1180px] px-5 py-2.5 text-center text-[13px] leading-relaxed text-ink-2 sm:px-8">
        <span className="font-semibold text-ink">Website only.</span> {PREVIEW_MESSAGE}
      </p>
    </div>
  );
}
