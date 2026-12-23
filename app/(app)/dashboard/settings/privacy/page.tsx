import type { Metadata } from "next";
import { PrivacyContent } from "@/components/privacy/PrivacyContent";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = { title: "Privacy & data" };

/**
 * Privacy & data, a page of Settings with no nav row of its own: Settings
 * stays marked while it is open. PrivacyContent resolves every state.
 */
export default function PrivacyDataPage() {
  return (
    <>
      <PageHeader title="Privacy & data" subtitle="Take a copy of what Zox holds for you, or delete it." />
      <PrivacyContent />
    </>
  );
}
