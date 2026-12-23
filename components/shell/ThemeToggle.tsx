"use client";

import { Moon, Sun } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/cn";
import { currentTheme, switchTheme } from "@/lib/theme";

interface ThemeToggleProps {
  /**
   * "tinted" draws the icon on a small filled square, as the public pages'
   * design does. The button is 44px across either way; only the drawing
   * inside it changes.
   */
  tone?: "plain" | "tinted";
  className?: string;
}

/**
 * Switches between light and dark: the new theme opens out from this
 * button. Which icon shows is decided in CSS from the data-theme attribute,
 * so the server and the browser always render the same markup.
 */
export function ThemeToggle({ tone = "plain", className }: ThemeToggleProps) {
  const tinted = tone === "tinted";
  const size = tinted ? 16 : 20;
  const icons = (
    <>
      <Sun aria-hidden="true" size={size} className="dark:hidden" />
      <Moon aria-hidden="true" size={size} className="hidden dark:block" />
    </>
  );

  return (
    <button
      type="button"
      aria-label="Switch between light and dark theme"
      onClick={(event) => switchTheme(currentTheme() === "dark" ? "light" : "dark", event.currentTarget)}
      className={cn(
        "group flex size-11 items-center justify-center rounded-md text-ink-2 transition-colors duration-(--dur-fast) ease-zox hover:text-ink",
        !tinted && "hover:bg-line/45",
        className,
      )}
    >
      {tinted ? (
        <span className="flex size-8 items-center justify-center rounded-sm bg-surface transition-colors duration-(--dur-fast) ease-zox group-hover:bg-wash">
          {icons}
        </span>
      ) : (
        icons
      )}
    </button>
  );
}
