"use client";
import { useEffect } from "react";
import { watchTheme } from "@/lib/theme";

/** Keeps every page on the chosen theme while it is open. */
export default function ThemeWatcher() {
  useEffect(() => watchTheme(() => {}), []);
  return null;
}
