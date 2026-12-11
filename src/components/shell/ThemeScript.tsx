"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import { THEME_BOOT_SCRIPT } from "@/lib/theme-boot";

/**
 * Inserts the theme boot script into the server HTML once, so the saved or
 * device theme is applied before first paint (no light/dark flash).
 */
export function ThemeScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />;
  });
  return null;
}
