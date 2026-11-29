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
    <button type="button" className={styles.pill} onClick={toggle} lang={locale === "ar" ? "en" : "ar"}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>
      {label}
    </button>
  );
}
