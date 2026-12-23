"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface SwapProps {
  /** What the words depend on. When it changes, the new words take the place of the old ones. */
  on: string | number;
  children: ReactNode;
  className?: string;
  /** A word or a line fades in where the last one stood. A block that says something new comes up into its place. */
  move?: "fade" | "rise";
}

/** Swap: words that change in place. The first ones are simply there. */
export function Swap({ on, children, className, move = "fade" }: SwapProps) {
  const [shown, setShown] = useState({ on, turn: 0 });
  if (shown.on !== on) setShown({ on, turn: shown.turn + 1 });
  const rises = move === "rise";
  const Words = rises ? "div" : "span";
  return (
    <Words key={shown.turn} className={cn(shown.turn > 0 && (rises ? "animate-arrive" : "animate-swap"), className)}>
      {children}
    </Words>
  );
}
