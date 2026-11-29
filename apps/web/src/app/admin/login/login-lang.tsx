"use client";

import type { LoginLocale } from "./login-i18n";
import styles from "./login.module.css";

/** Same cookie the dashboard uses, so the choice carries over after sign-in. */
export default function LoginLang({ locale, label }: { locale: LoginLocale; label: string }) {
  function toggle() {
    const next = locale === "ar" ? "en" : "ar";
    try { document.cookie = `nds_admin_locale=${next}; path=/; max-age=31536000; samesite=lax`; } catch {}
    window.location.reload();
  }

  return (
    <div className={styles.langRow}>
      <button type="button" onClick={toggle}>{label}</button>
    </div>
  );
}
