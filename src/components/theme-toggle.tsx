"use client";

import { useSyncExternalStore } from "react";

import { THEME_STORAGE_KEY } from "@/components/theme-script";

type ThemeToggleProps = {
  toDarkLabel: string;
  toLightLabel: string;
};

export function ThemeToggle({ toDarkLabel, toLightLabel }: ThemeToggleProps) {
  const isDark = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("psychelab-theme-change", onStoreChange);
      return () =>
        window.removeEventListener("psychelab-theme-change", onStoreChange);
    },
    () => document.documentElement.dataset["theme"] !== "light",
    () => true,
  );

  function toggleTheme() {
    const nextIsDark = !isDark;
    const nextTheme = nextIsDark ? "dark" : "light";

    document.documentElement.dataset["theme"] = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The control still applies the theme for the current page view.
    }
    window.dispatchEvent(new Event("psychelab-theme-change"));
  }

  const label = isDark ? toLightLabel : toDarkLabel;

  return (
    <button
      type="button"
      className="glass-control theme-toggle"
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={toggleTheme}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
          </>
        ) : (
          <path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
        )}
      </svg>
    </button>
  );
}
