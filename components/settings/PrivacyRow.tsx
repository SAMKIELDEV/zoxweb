import { ButtonLink } from "@/components/ui/Button";

/**
 * The way from Settings to Privacy & data, where a person downloads what
 * Zox holds for them or deletes it. It needs no account data, so it
 * renders the same in every state of Settings.
 */
export function PrivacyRow() {
  return (
    <section aria-labelledby="privacy-heading">
      <h2 id="privacy-heading" className="mb-4 text-lg font-semibold text-ink">
        Privacy &amp; data
      </h2>
      <div className="flex flex-col gap-4 border-y border-line py-4 sm:flex-row sm:items-baseline sm:justify-between">
        <p className="text-base text-ink-2">Download what Zox holds for you, or delete it.</p>
        <ButtonLink href="/dashboard/settings/privacy" variant="secondary" className="w-full shrink-0 sm:w-auto">
          Open privacy &amp; data
        </ButtonLink>
      </div>
    </section>
  );
}
