"use client";

import { useEffect, useState } from "react";

/**
 * The time, read again every minute and whenever the tab comes back, for
 * words that depend on it: "Just now", "Today", "tomorrow at 7:15 AM". The
 * page's data can stay the same for hours, and then nothing else would
 * draw them again.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const read = () => setNow(new Date());
    const timer = window.setInterval(read, 60_000);
    document.addEventListener("visibilitychange", read);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, []);

  return now;
}
