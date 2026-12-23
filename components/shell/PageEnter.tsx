"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { pageEnter, reducedFade } from "@/lib/motion";

/**
 * The page-enter motion: fade plus an 8px rise, once per navigation.
 * With reduced motion the rise is dropped and the fade is cut to 80ms.
 *
 * The start pose is the same either way. The server cannot know the
 * person's motion setting, so a different pose for reduced motion would
 * not match the server's markup, and the page would stay 8px low. Reduced
 * motion drops the rise by giving it no time at all.
 */
export function PageEnter({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={pageEnter.initial}
      animate={pageEnter.animate}
      transition={reduced ? { ...reducedFade, y: { duration: 0 } } : pageEnter.transition}
    >
      {children}
    </motion.div>
  );
}
