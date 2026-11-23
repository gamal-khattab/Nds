import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicSite, type LocaleCode, type MarketCode } from "@/lib/content-api";
import styles from "./page.module.css";
import ContactForm from "./contact-form";

type RouteParams = {
  market: string;
  locale: string;
};

type PageProps = {
  params: Promise<RouteParams>;
};

function isMarket(value: string): value is MarketCode {
  return value === "sa" || value === "eg";
}

function isLocale(value: string): value is LocaleCode {
  return value === "ar" || value === "en";
}

const unavailableCopy = {
  ar: {
    title: "المحتوى غير متاح حاليًا",
    body: "لم يتم ربط محتوى هذا السوق واللغة بعد. لن نعرض ترجمة بديلة تلقائيًا."
  },
  en: {
    title: "Content is not available yet",
    body: "Content for this market and language has not been connected yet. We will not silently substitute another language."
  }
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { market, locale } = await params;
  if (!isMarket(market) || !isLocale(locale)) return { title: "NDS Technology" };

  const result = await getPublicSite(market, locale);
  if (result.kind === "ready") {
    return {
      title: result.data.hero?.title ?? result.data.brand_name ?? "NDS Technology",
      description: result.data.hero?.summary,
      alternates: { canonical: `/${market}/${locale}` }
    };
  }

  return {
    title: locale === "ar" ? "NDS Technology | الموقع الرسمي" : "NDS Technology | Official Website",
    robots: { index: false, follow: false }
  };
}

export default async function LocalizedHomePage({ params }: PageProps) {
  const { market, locale } = await params;
  if (!isMarket(market) || !isLocale(locale)) notFound();

  const result = await getPublicSite(market, locale);
  const direction = locale === "ar" ? "rtl" : "ltr";

  if (result.kind !== "ready") {
    const copy = unavailableCopy[locale];
    return (
      <main className={styles.site} lang={locale} dir={direction}>
        <section className={styles.unavailable}>
          <a className={styles.logo} href="/">NDS<span>.</span></a>
          <p className={styles.eyebrow}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
          <h1>{copy.title}</h1>
          <p>{copy.body}</p>
        </section>
      </main>
    );
  }

  const site = result.data;
  const hero = site.hero!;

  return (
    <main className={styles.site} lang={locale} dir={direction}>
      <header className={styles.header}>
        <a className={styles.logo} href={`/${market}/${locale}`}>
          {site.brand_name ?? "NDS"}<span>.</span>
        </a>
        <nav className={styles.nav} aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
          {(site.navigation ?? []).map((item) => (
            <a href={item.href} key={item.href}>{item.label}</a>
          ))}
        </nav>
      </header>
      <section className={styles.hero}>
        {hero.eyebrow && <p className={styles.eyebrow}>{hero.eyebrow}</p>}
        <h1>{hero.title}</h1>
        <p className={styles.summary}>{hero.summary}</p>
        {hero.primary_cta_label && hero.primary_cta_url && (
          <a className={styles.cta} href={hero.primary_cta_url}>{hero.primary_cta_label}</a>
        )}
      </section>
      <ContactForm market={market} locale={locale} />
      <footer className={styles.footer}>
        {site.footer_text ?? `© ${new Date().getFullYear()} NDS Technology`}
      </footer>
    </main>
  );
}
