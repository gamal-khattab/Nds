"use client";

import { useEffect, useState } from "react";
import type { LocaleCode, MarketCode, PublicNavigationItem } from "@/lib/content-api";
import { homeNav } from "./home-content";
import styles from "./home.module.css";
import ThemeToggle from "./theme-toggle";

export default function HomeHeader({ locale, brand, navigation }: { market: MarketCode; locale: LocaleCode; brand: string; navigation: PublicNavigationItem[] }) {
  const isArabic = locale === "ar";
  const homeHref = isArabic ? "/" : "/en";
  const switchTo = isArabic ? "/en" : "/";
  const [open, setOpen] = useState(false);
  const links = navigation.length > 0 ? navigation : homeNav.map((item) => ({ href: item.href, label: item.label[locale] }));

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className={`${styles.header} ${open ? styles.headerOpen : ""}`}>
      <div className={styles.headerRow}>
        <a className={styles.logo} href={homeHref}>{brand}<span>.</span></a>
        <div className={styles.headerTools}>
          <a className={styles.mobileLanguage} href={switchTo} lang={isArabic ? "en" : "ar"} aria-label={isArabic ? "English" : "العربية"}>{isArabic ? "EN" : "ع"}</a>
          <ThemeToggle locale={locale} onDark />
        <button type="button" className={styles.menuButton} aria-expanded={open} aria-controls="home-nav" aria-label={isArabic ? "القائمة" : "Menu"} onClick={() => setOpen(!open)}>
          <i /><i />
        </button></div>
        <nav id="home-nav" className={styles.nav} aria-label={isArabic ? "التنقل الرئيسي" : "Main navigation"}>
          {links.map((item) => <a href={item.href} key={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}
          <a className={styles.language} href={switchTo} lang={isArabic ? "en" : "ar"} aria-label={isArabic ? "English" : "العربية"} title={isArabic ? "English" : "العربية"}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg><span>{isArabic ? "EN" : "ع"}</span></a>
          <a className={styles.headerCta} href={`${isArabic ? "" : "/en"}/request-proposal`}>{isArabic ? "ابدأ مشروعك" : "Start a project"}</a>
        </nav>
      </div>
      <span className={styles.progressBar} aria-hidden="true" />
    </header>
  );
}
