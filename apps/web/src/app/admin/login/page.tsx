import type { Metadata } from "next";
import { cookies } from "next/headers";
import LoginForm from "./login-form";
import LoginLang from "./login-lang";
import { loginText, type LoginLocale } from "./login-i18n";
import styles from "./login.module.css";

async function currentLocale(): Promise<LoginLocale> {
  return (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  return { title: loginText[locale].title, robots: { index: false, follow: false } };
}

export default async function AdminLoginPage() {
  const locale = await currentLocale();
  const t = loginText[locale];

  return (
    <main className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <section className={styles.panel}>
        <LoginLang locale={locale} label={t.switchLabel} />
        <a href="/" className={styles.brand}>NDS<span>.</span></a>
        <div className={styles.eyebrow}>SECURE ADMINISTRATION</div>
        <h1>{t.welcome}</h1>
        <p className={styles.intro}>{t.intro}</p>
        <LoginForm locale={locale} />
        <div className={styles.security}><span>♢</span> {t.security}</div>
      </section>
      <aside className={styles.visual}>
        <div className={styles.visualMark}>N<span>.</span></div>
        <div className={styles.visualCopy}>
          <span>ONE PLATFORM. TWO MARKETS.</span>
          <h2>{t.visualA}<br />{t.visualB}</h2>
          <p>Saudi Arabia · Egypt</p>
        </div>
        <div className={styles.visualFooter}>NDS TECHNOLOGY · CONTROL CENTER</div>
      </aside>
    </main>
  );
}
