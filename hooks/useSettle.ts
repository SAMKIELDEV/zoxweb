"use client";

import { useState } from "react";

/**
 * Settle: content that takes the place of a loading block fades in there.
 * Content that was ready the moment the page was drawn is simply there, so
 * a page people come back to does not blink. Pass whether the content is
 * ready, and put the class this returns on it.
 */
export function useSettle(ready: boolean): string | undefined {
  const [waited] = useState(!ready);
  return waited && ready ? "animate-settle" : undefined;
}
