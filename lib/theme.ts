import { motionReduced } from "./motion";

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "zox-theme";

/**
 * Runs inline in <head> before first paint, so the page never flashes the
 * wrong theme. A stored choice wins; otherwise the system preference decides.
 */
export const themeScript = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var t=s==="light"||s==="dark"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked. The choice still holds for this page view.
  }
}

/**
 * Marks <html> while the theme changes. Under it app/globals.css lets no
 * color fade, so the whole page changes at once, and opens the new theme
 * in a circle over the old one. The circle is a CSS animation because a
 * second press ends the first opening early, and with one started from
 * here (element.animate) that crashes the tab in Chromium 158.
 */
const OPENING = "themeOpening";

/** The opening that is running. A second press ends the first one early, and the mark then belongs to the second. */
let opening: ViewTransition | undefined;

/**
 * Changes the theme, and lets the new one open out in a circle from the
 * button that was pressed. At once for people who ask for less motion, and
 * in a browser that cannot do it.
 */
export function switchTheme(theme: Theme, button: Element): void {
  const root = document.documentElement;
  root.dataset[OPENING] = "";
  if (!document.startViewTransition || motionReduced()) {
    applyTheme(theme);
    // Asking for a size makes the browser put the new colors on now, before the mark goes.
    void document.body.offsetHeight;
    delete root.dataset[OPENING];
    return;
  }
  const { left, top, width, height } = button.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  // As far as the corner furthest from the button.
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.style.setProperty("--theme-at", `${x}px ${y}px`);
  root.style.setProperty("--theme-reach", `${reach}px`);

  const change = document.startViewTransition(() => applyTheme(theme));
  opening = change;
  // Until the circle is done, Chrome and Edge hand every press to <html>
  // instead of to what is drawn under the pointer. Such a press ends the
  // opening, and is then given to the thing it was meant for. Its start is
  // kept to ourselves, or a menu would take it for a press outside and close.
  const holdBack = (event: PointerEvent) => {
    if (event.target === root) event.stopPropagation();
  };
  const passOn = (event: MouseEvent) => {
    if (event.target !== root) return;
    change.skipTransition();
    void change.finished.then(() => {
      document.elementFromPoint(event.clientX, event.clientY)?.dispatchEvent(new MouseEvent("click", event));
    });
  };
  document.addEventListener("pointerdown", holdBack, true);
  document.addEventListener("click", passOn);
  const done = () => {
    document.removeEventListener("pointerdown", holdBack, true);
    document.removeEventListener("click", passOn);
    if (opening !== change) return;
    delete root.dataset[OPENING];
    root.style.removeProperty("--theme-at");
    root.style.removeProperty("--theme-reach");
  };
  // "ready" fails when a second press skips this opening. The theme has changed all the same.
  change.ready.catch(() => {});
  change.finished.then(done, done);
}
