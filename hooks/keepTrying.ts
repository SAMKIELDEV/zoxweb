"use client";

import type { SWRConfiguration } from "swr";

/** The next go for each key, while its last answer was an error. */
const waiting = new Map<string, number>();

/**
 * Asks again every `ms` for as long as the answer is an error. SWR on its
 * own waits longer each time and then gives up, and it does not poll while
 * the last answer failed, so a page left open would stand still until
 * someone clicks into it. One go waits at a time: coming back to the tab
 * asks at once, and must not start a second round.
 */
export function keepTrying(ms: number): SWRConfiguration["onErrorRetry"] {
  return (_error, key, _config, revalidate, options) => {
    window.clearTimeout(waiting.get(key));
    waiting.set(key, window.setTimeout(revalidate, ms, options));
  };
}
