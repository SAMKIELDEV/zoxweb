/**
 * Motion tokens for Motion (Framer Motion). Keep in step with the
 * --dur-* and --ease-zox values in app/globals.css.
 * The whole motion vocabulary is in DESIGN.md section 9.
 */
export const ease = [0.22, 1, 0.36, 1] as const;

export const duration = {
  fast: 0.14,
  base: 0.24,
  slow: 0.42,
} as const;

/** The same easing for the browser's own element.animate(). */
export const cssEase = `cubic-bezier(${ease.join(",")})`;

/** True when this person asks for less motion. For moves started from script; CSS asks the same question itself. */
export function motionReduced(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Rise: something arrives. It fades in and comes up 8px, `delay` milliseconds from now. */
export function rise(element: Element, delay = 0): void {
  if (motionReduced()) return;
  element.animate(
    [
      { opacity: 0, transform: "translateY(8px)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: duration.base * 1000, easing: cssEase, delay, fill: "backwards" },
  );
}

/** Slide: the same thing in a new place. It starts `from` pixels below where it is now (above, when negative) and glides home. */
export function slide(element: Element, from: number): void {
  if (from === 0 || motionReduced()) return;
  element.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], {
    duration: duration.base * 1000,
    easing: cssEase,
  });
}

/** List stagger, 50ms between rows. */
export const listStagger = 0.05;

/**
 * For people who ask for reduced motion: no movement, and a fade short
 * enough (under 100ms) that it reads as instant.
 */
export const reducedFade = { duration: 0.08 } as const;

/**
 * The balance flip: each changed digit turns over in `transition`, the
 * next digit to the left starting `stagger` seconds later.
 */
export const flip = {
  transition: { duration: duration.slow, ease },
  stagger: 0.06,
} as const;

/**
 * Runs inline in <head> before first paint (app/layout.tsx). Marks <html>
 * with data-motion="ok" or "reduce". The public pages' scroll reveals show
 * their start pose only under "ok" (the `pre-reveal:` variant in
 * globals.css), so a visitor without script, or who asks for reduced
 * motion, sees the final state, and nobody sees the final state flash
 * before the animation (DESIGN.md, "Scroll triggers").
 */
export const motionScript = `(function(){try{document.documentElement.dataset.motion=matchMedia("(prefers-reduced-motion: reduce)").matches?"reduce":"ok"}catch(e){}})()`;
