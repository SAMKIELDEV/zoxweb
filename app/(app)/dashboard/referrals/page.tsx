import type { Metadata } from "next";
import { ReferralsContent } from "@/components/referrals/ReferralsContent";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = { title: "Referrals" };

/** The Referrals route. ReferralsContent resolves every state of the page. */
export default function ReferralsPage() {
  return (
    <>
      <PageHeader title="Referrals" subtitle="Your invite link, and the friends who join on it." />
      <ReferralsContent />
    </>
  );
}
