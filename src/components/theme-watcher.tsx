"use client";

import { useEffect } from "react";
import { watchSystemTheme } from "@/lib/theme-mode";

/** Hält den Darkmode synchron, wenn „System“ gewählt ist und das Handy umschaltet */
export function ThemeWatcher() {
  useEffect(() => watchSystemTheme(), []);
  return null;
}
