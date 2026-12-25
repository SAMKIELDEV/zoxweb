"use client";

/**
 * A crash on a public page keeps the marketing frame: this boundary sits
 * inside the (marketing) layout, so the nav and footer stay up and only
 * the page body is replaced. The root layout failing is global-error.tsx.
 */
export default function MarketingError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-280 flex-col items-start px-5 pt-16 pb-24 md:px-8 lg:px-12">
      <h1 className="text-2xl font-semibold text-ink">This page couldn&apos;t load</h1>
      <p className="mt-3 max-w-[52ch] text-base text-ink-2">
        Something broke on our side. Trying again usually fixes it, and the rest of the site is still here.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-8 inline-flex h-11 items-center rounded-md bg-accent-strong px-5 text-sm font-medium text-on-accent hover:bg-accent-deep"
      >
        Try again
      </button>
    </div>
  );
}
