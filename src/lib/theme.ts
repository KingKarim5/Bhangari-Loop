"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
import { THEME_KEY } from "./theme-boot";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  // Brief cross-fade between themes (skipped for reduced-motion users by CSS).
  root.classList.add("theme-fade");
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: theme still applies for this visit.
  }
  window.setTimeout(() => root.classList.remove("theme-fade"), 400);
}
