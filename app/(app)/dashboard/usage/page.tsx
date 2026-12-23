import type { Metadata } from "next";
import { UsageContent } from "@/components/usage/UsageContent";

export const metadata: Metadata = { title: "Usage" };

/**
 * Usage: how many credits went over a chosen period, on what, and whether
 * that is more than before. The title is in UsageContent, because the
 * period switch beside it is part of the page's state.
 */
export default function UsagePage() {
  return <UsageContent />;
}
