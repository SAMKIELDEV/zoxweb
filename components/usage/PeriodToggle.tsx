"use client";

import { Segments, type Segment } from "@/components/ui/Segments";
import type { UsagePeriod } from "@/lib/api/types";

const PERIODS: Segment<UsagePeriod>[] = [
  { value: 7, label: "7 days", short: "7d" },
  { value: 14, label: "14 days", short: "14d" },
  { value: 30, label: "30 days", short: "30d" },
  { value: 90, label: "90 days", short: "90d" },
];

/** Which period the Usage charts cover, across the whole width on phones. */
export function PeriodToggle({ value, onChange }: { value: UsagePeriod; onChange: (days: UsagePeriod) => void }) {
  return <Segments legend="Period" name="usage-period" options={PERIODS} value={value} onChange={onChange} wide />;
}
