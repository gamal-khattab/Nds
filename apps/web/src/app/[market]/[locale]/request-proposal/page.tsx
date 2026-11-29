import HomeHeader from "../home-header";
import SiteFooter from "../site-footer";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicSite, type LocaleCode, type MarketCode } from "@/lib/content-api";
import { getStaticAlternates } from "@/lib/seo";
import styles from "../page.module.css";
import ProposalForm from "./proposal-form";
import proposal from "./proposal.module.css";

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

const points = {
  ar: ["ثلاث خطوات قصيرة وواضحة", "يصل طلبك إلى الفريق المختص بالحل", "تُستخدم بياناتك للرد على هذا الطلب"],
  en: ["Three short, clear steps", "Your request reaches the team that handles the solution", "Your details are used to respond to this request"]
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

  return (
    <main className={styles.site} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <HomeHeader locale={locale} brand={site?.brand_name || "NDS Technology"} solid />
      <section className={proposal.stage}>
        <div className={proposal.bg} aria-hidden="true">
          <i className={proposal.grid} />
          <i className={`${proposal.orb} ${proposal.orbA}`} />
          <i className={`${proposal.orb} ${proposal.orbB}`} />
          <i className={`${proposal.orb} ${proposal.orbC}`} />
        </div>
        <div className={proposal.wrap}>
          <div className={proposal.intro}>
            <p className={proposal.kicker}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
            <h1>{copy[locale].title}</h1>
            <p className={proposal.lead}>{copy[locale].summary}</p>
            <ul className={proposal.points}>{points[locale].map((item) => <li key={item}>{item}</li>)}</ul>
            <div className={proposal.stageArt} aria-hidden="true">
              <div className={proposal.rings}><i /><i /><i /></div>
              <div className={proposal.core}>N<span>.</span></div>
            </div>
          </div>
          <div className={proposal.card}>
            <ProposalForm market={market} locale={locale} />
          </div>
        </div>
      </section>
      <SiteFooter locale={locale} brand={site?.brand_name} settings={site?.site_settings} footerText={site?.footer_text} />
    </main>
  );
}
