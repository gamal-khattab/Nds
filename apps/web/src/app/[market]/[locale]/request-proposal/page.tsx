import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicSite, type LocaleCode, type MarketCode } from "@/lib/content-api";
import { getStaticAlternates } from "@/lib/seo";
import styles from "../page.module.css";
import ProposalForm from "./proposal-form";
import ThemeToggle from "../theme-toggle";

type Props = { params: Promise<{ market: string; locale: string }> };

const copy = {
  ar: {
    title: "اطلب عرض سعر",
    summary: "ثلاث خطوات قصيرة تساعد الفريق المختص على فهم احتياجك قبل التواصل."
  },
  en: {
    title: "Request a proposal",
    summary: "Three short steps help the right team understand your needs before getting in touch."
  }
};

async function resolve(params: Props["params"]) {
  const { market, locale } = await params;
  if ((market !== "sa" && market !== "eg") || (locale !== "ar" && locale !== "en")) return null;
  return { market: market as MarketCode, locale: locale as LocaleCode };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await resolve(params);
  if (!resolved) return { title: "NDS Technology", robots: { index: false, follow: false } };

  const path = `/${resolved.market}/${resolved.locale}/request-proposal`;
  const title = `${copy[resolved.locale].title} | NDS Technology`;
  return {
    title,
    description: copy[resolved.locale].summary,
    alternates: { canonical: path, languages: getStaticAlternates("/request-proposal") },
    openGraph: { type: "website", url: path, title, locale: resolved.locale === "ar" ? "ar_AR" : "en_US" }
  };
}

export default async function RequestProposalPage({ params }: Props) {
  const resolved = await resolve(params);
  if (!resolved) notFound();

  const { market, locale } = resolved;
  const result = await getPublicSite(market, locale);
  const site = result.kind === "ready" ? result.data : null;
  const home = `/${market}/${locale}`;

  return (
    <main className={styles.site} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className={styles.header}>
        <a className={styles.logo} href={home}>{site?.brand_name || "NDS"}<span>.</span></a>
        <nav className={styles.nav} aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
          <a href={home}>{locale === "ar" ? "الرئيسية" : "Home"}</a>
          <a href={`/${market === "sa" ? "eg" : "sa"}/${locale}/request-proposal`}>
            {market === "sa" ? (locale === "ar" ? "مصر" : "Egypt") : (locale === "ar" ? "السعودية" : "Saudi Arabia")}
          </a>
          <a href={`/${market}/${locale === "ar" ? "en" : "ar"}/request-proposal`}>{locale === "ar" ? "English" : "العربية"}</a>
          <ThemeToggle locale={locale} />
        </nav>
      </header>
      <section className={styles.detail}>
        <p className={styles.eyebrow}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
        <h1>{copy[locale].title}</h1>
        <p className={styles.summary}>{copy[locale].summary}</p>
        <ProposalForm market={market} locale={locale} />
      </section>
      <footer className={styles.footer}>{site?.footer_text || `© ${new Date().getFullYear()} NDS Technology`}</footer>
    </main>
  );
}
