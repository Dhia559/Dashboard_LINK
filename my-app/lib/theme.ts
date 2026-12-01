"use client";

// Light / dark / system theme.
// The choice is saved in localStorage and applied by toggling the `dark`
// class on <html>, which switches every color token in globals.css.
// THEME_SCRIPT (lib/theme-script.ts) runs before the first paint (see app/layout.tsx), so the
// page never flashes the wrong theme.

import { useSyncExternalStore } from "react";
import type { ThemePreference } from "./theme-script";

export type { ThemePreference };

import { DEFAULT_THEME as DEFAULT, THEME_KEY as KEY } from "./theme-script";

const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "light" || v === "dark" || v === "system" ? v : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

const systemPrefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

function resolve(pref: ThemePreference): "light" | "dark" {
  return pref === "system" ? (systemPrefersDark() ? "dark" : "light") : pref;
}

function applyTheme(pref: ThemePreference) {
  const resolved = resolve(pref);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

export function setTheme(pref: ThemePreference) {
  window.localStorage.setItem(KEY, pref);
  applyTheme(pref);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Follow the OS while the preference is "system".
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (readPreference() === "system") {
      applyTheme("system");
      listener();
    }
  };
  media.addEventListener("change", onChange);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onChange);
  };
}

/** Current preference and the theme actually shown. Server render assumes the default. */
export function useTheme() {
  const preference = useSyncExternalStore(subscribe, readPreference, () => DEFAULT);
  const resolved = useSyncExternalStore(
    subscribe,
    () => resolve(readPreference()),
    () => (DEFAULT === "system" ? "dark" : DEFAULT),
  );
  return { preference, resolved, setTheme };
}
