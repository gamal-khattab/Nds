"use client";

import { useEffect, useState } from "react";
import type { LocaleCode } from "@/lib/content-api";
import { themeStorageKey } from "@/lib/theme";
import styles from "./theme-toggle.module.css";

export default function ThemeToggle({ locale, onDark = false }: { locale: LocaleCode; onDark?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      let stored: string | null = null;
      try { stored = window.localStorage.getItem(themeStorageKey); } catch { /* storage can be blocked */ }
      if (stored) return;
      document.documentElement.dataset.theme = system.matches ? "dark" : "light";
      setDark(system.matches);
    };
    system.addEventListener("change", follow);
    return () => system.removeEventListener("change", follow);
  }, []);

  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try { window.localStorage.setItem(themeStorageKey, next ? "dark" : "light"); } catch { /* storage can be blocked */ }
    setDark(next);
  }

  return (
    <button type="button" className={`${styles.button} ${onDark ? styles.onDark : ""}`} aria-pressed={dark} aria-label={locale === "ar" ? "الوضع الداكن" : "Dark mode"} onClick={toggle}>
      <span aria-hidden="true" />
    </button>
  );
}
