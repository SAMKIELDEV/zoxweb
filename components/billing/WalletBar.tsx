"use client";

import { ViewTransition } from "react";
import { markPaint } from "@/components/usage/kinds";
import { useTravel } from "@/hooks/useTravel";
import { cn } from "@/lib/cn";
import { CREDIT_PACKAGES } from "@/lib/pricing";

/** The bar has room for what is in the wallet and the biggest pack on top of it. */
const ROOM = Math.max(...CREDIT_PACKAGES.map(({ credits }) => credits));

/**
 * What the credits in the outline are doing:
 * - offered: they come with the pack that is chosen
 * - coming: bought, and not confirmed yet
 * - arrived: they are in the wallet
 * - gone: the payment did not go through
 */
export type CreditsAre = "offered" | "coming" | "arrived" | "gone";

interface WalletBarProps {
  /** Credits in the wallet, without the ones in the outline. */
  have: number;
  /** Credits in the outline. */
  add: number;
  are: CreditsAre;
}

const ink = "bg-ink forced-colors:bg-[CanvasText]";
/** The parts share the width by their credits, and grow and shrink together. */
const part = "basis-0 transition-[flex-grow,opacity,min-width] duration-(--dur-slow) ease-zox";
/** The outline and its fill lie over their part, so a border adds nothing to the width: a credit is as wide in the outline as in the ink. */
const over = "absolute inset-0 rounded-l-xs rounded-r-sm";
/** Drawn from the left: the outline on Billing, once the page has arrived, and later the ink that fills it. */
const drawOutline = "motion-safe:animate-[zox-uncover_var(--dur-slow)_var(--ease-zox)_260ms_backwards]";
const drawInk = "motion-safe:animate-[zox-uncover_var(--dur-slow)_var(--ease-zox)_backwards]";

/**
 * The wallet as a bar (DESIGN.md, "Credits are marks"): solid ink is what
 * is there, an outline is what is on its way. On Billing the outline
 * stretches to the pack that is chosen. When the payment is made the bar
 * travels to the Purchase page, and there the outline fills once the
 * credits are in. The words around it say all of it, so it is hidden from
 * assistive tech.
 */
export function WalletBar({ have, add, are }: WalletBarProps) {
  const travelled = useTravel("wallet-bar");
  const gone = are === "gone";

  return (
    <ViewTransition name="wallet-bar" default="none" share="page-travel">
      <div aria-hidden="true" data-testid="wallet-bar" data-credits={are} className="flex h-6.5">
        {have > 0 ? <span className={cn(part, ink, markPaint, "mr-1 min-w-1 rounded-l-sm rounded-r-xs")} style={{ flexGrow: have }} /> : null}
        <span
          className={cn(
            part,
            "relative",
            gone ? "min-w-0 opacity-0" : "min-w-2",
            are === "coming" && "motion-safe:animate-breathe",
          )}
          style={{ flexGrow: gone ? 0 : add }}
        >
          <span
            className={cn(over, "border-2 border-ink forced-colors:border-[CanvasText]", are === "offered" && !travelled && drawOutline)}
          />
          {are === "arrived" ? <span className={cn(over, ink, markPaint, drawInk)} /> : null}
        </span>
        <span className={part} style={{ flexGrow: Math.max(0, ROOM - (gone ? 0 : add)) }} />
      </div>
    </ViewTransition>
  );
}

/**
 * Words that stand where the outline starts, in a flex row beside this. It
 * takes the width of the solid part and gives it up again when the words
 * need the room, so they never run past the end of the bar.
 */
export function beforeOutline(have: number) {
  const share = have / (have + ROOM);
  return { flex: `0 1 calc(${share * 100}% + ${have > 0 ? 4 * (1 - share) : 0}px)` };
}
