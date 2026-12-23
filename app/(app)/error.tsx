"use client";

import { useSWRConfig } from "swr";
import { ErrorState } from "@/components/ui/States";

/** Catches a page that crashed while rendering. Data failures are handled inside each block. */
export default function AppError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { mutate } = useSWRConfig();

  // Another go has to start from fresh answers. The account the page was
  // drawing may be what broke it, so what is kept in the browser goes, and
  // retry (unlike reset, which only draws the same page once more) asks the
  // server for the page itself.
  const startOver = () => {
    void mutate(() => true, undefined, { revalidate: true });
    retry();
  };

  return <ErrorState message="This page hit a problem and couldn't finish loading." onRetry={startOver} />;
}
