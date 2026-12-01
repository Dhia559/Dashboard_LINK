// Plain module (no "use client") so the server layout can inline the script.

export type ThemePreference = "light" | "dark" | "system";

export const THEME_KEY = "link-admin:theme";
export const DEFAULT_THEME: ThemePreference = "dark";

/** Runs in <head> before the first paint: applies the saved theme so the page never flashes. */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_KEY}')||'${DEFAULT_THEME}';var d=p==='dark'||(p==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light';}catch(_){}})();`;
