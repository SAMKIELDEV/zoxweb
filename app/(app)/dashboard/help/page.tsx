import type { Metadata } from "next";
import { HelpContent } from "@/components/help/HelpContent";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = { title: "Help" };

/** The Help route. HelpContent resolves every state of the page. */
export default function HelpPage() {
  return (
    <>
      <PageHeader title="Help" subtitle="Answers to common questions, and a way to reach us." />
      <HelpContent />
    </>
  );
}
