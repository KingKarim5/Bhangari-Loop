"use client";

import { AnimatePresence, motion } from "motion/react";
import { setTheme, useTheme } from "@/lib/theme";
import { useT } from "@/lib/i18n";

export function ThemeToggle() {
  const theme = useTheme();
  const { lang } = useT();
  const dark = theme === "dark";
  const label = dark ? (lang === "bn" ? "লাইট মোড" : "Switch to light mode") : lang === "bn" ? "ডার্ক মোড" : "Switch to dark mode";
  return (
    <button
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl border-2 border-ink bg-card text-ink transition hover:bg-paper-2"
      aria-label={label}
      title={label}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ y: 14, rotate: -60, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -14, rotate: 60, opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="grid place-items-center"
          aria-hidden="true"
        >
          {dark ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M21 14.5A8.5 8.5 0 0 1 9.5 3a8.5 8.5 0 1 0 11.5 11.5z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-scrap" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4.2" fill="currentColor" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
