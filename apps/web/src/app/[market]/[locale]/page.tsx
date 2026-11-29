import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { getPublicContent, getPublicSite, type LocaleCode, type MarketCode, type PublicContentItem } from "@/lib/content-api";
import styles from "./page.module.css";
import home from "./home.module.css";
import HomeHeader from "./home-header";
import HomeMotion from "./home-motion";
import SolutionsGrid from "./solutions-grid";
import SectorExplorer from "./sector-explorer";
import Journey from "./journey";
import { footerLists, ticker } from "./home-content";
import { About, Compliance, Faq, ImpactNumbers, MobileApps, Offices, Stories } from "./home-sections";
import ContactForm from "./contact-form";
import HeroGlobe from "./hero-globe";
import WhyNds from "./why-nds";
import ErpDemo from "./erp-demo";
import { getHomeAlternates, organizationJsonLd } from "@/lib/seo";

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
      title: result.data.hero?.seo_title || result.data.hero?.title || result.data.brand_name || "NDS Technology",
      description: result.data.hero?.seo_description || result.data.hero?.summary,
      alternates: { canonical: `/${market}/${locale}`, languages: await getHomeAlternates() },
      openGraph: {
        type: "website",
        siteName: result.data.brand_name || "NDS Technology",
        locale: locale === "ar" ? "ar_AR" : "en_US",
        url: `/${market}/${locale}`,
        title: result.data.hero?.seo_title || result.data.hero?.title || result.data.brand_name || "NDS Technology",
        description: result.data.hero?.seo_description || result.data.hero?.summary
      },
      twitter: {
        card: "summary",
        title: result.data.hero?.seo_title || result.data.hero?.title || "NDS Technology",
        description: result.data.hero?.seo_description || result.data.hero?.summary
      }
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
  const [services, industries, projects, articles] = await Promise.all([
    getPublicContent("services", market, locale),
    getPublicContent("industries", market, locale),
    getPublicContent("projects", market, locale),
    getPublicContent("articles", market, locale)
  ]);

  const isArabic = locale === "ar";
  const base = `/${market}/${locale}`;
  const proposal = `${base}/request-proposal`;
  const settings = site.site_settings;
  // Highlights the last words of the headline; the text itself stays the CMS title.
  const words = hero.title.split(" ");

  return (
    <main className={`${styles.site} ${home.page}`} lang={locale} dir={direction} data-home>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd(site, `/${market}/${locale}`) }} />
      <HomeHeader market={market} locale={locale} brand={site.brand_name ?? "NDS"} navigation={site.navigation ?? []} />
      <section className={home.hero} id="top" data-market={market}>
        <div className={home.aurora} aria-hidden="true" />
        <div className={home.heroInner}>
          <div className={home.heroText}>
            {hero.eyebrow && <p className={home.badge}>{hero.eyebrow}</p>}
            <h1>
              {words.map((word, index) => (
                <Fragment key={index}>
                  <span className={index >= Math.ceil(words.length / 2) ? home.accentWord : home.word} style={{ animationDelay: `${index * 70}ms` }}>{word}</span>
                  {index < words.length - 1 ? " " : ""}
                </Fragment>
              ))}
            </h1>
            <p className={home.lead}>{hero.summary}</p>
            {site.tagline && <p className={home.tagline}>{site.tagline}</p>}
            <div className={home.actions}>
              {hero.primary_cta_label && hero.primary_cta_url
                ? <a className={home.primary} href={hero.primary_cta_url} data-magnetic>{hero.primary_cta_label}</a>
                : <a className={home.primary} href={proposal} data-magnetic>{isArabic ? "ناقش احتياجات شركتك" : "Discuss your needs"}</a>}
              <a className={home.secondary} href="#erp-demo" data-magnetic>{isArabic ? "استكشف حلول ERP" : "Explore ERP solutions"}</a>
            </div>
            <nav className={home.markets} aria-label={isArabic ? "الأسواق" : "Markets"}>
              <a href={`/sa/${locale}`} aria-current={market === "sa" ? "true" : undefined}>{isArabic ? "السعودية" : "Saudi Arabia"}</a>
              <a href={`/eg/${locale}`} aria-current={market === "eg" ? "true" : undefined}>{isArabic ? "مصر" : "Egypt"}</a>
            </nav>
          </div>
          <HeroGlobe locale={locale} />
        </div>
        <div className={home.ticker} dir="ltr" aria-hidden="true">
          <div>
            {[0, 1].map((copy) => <ul key={copy}>{ticker[market].map((item) => <li key={item}>{item}</li>)}</ul>)}
          </div>
        </div>
      </section>
      {site.body_content && <section className={styles.detailBody}>{site.body_content}</section>}
      <ImpactNumbers locale={locale} />
      <About locale={locale} />
      <ErpDemo market={market} locale={locale} />
      <SolutionsGrid market={market} locale={locale} />
      <ContentSection id="services" title={isArabic ? "خدماتنا وحلولنا" : "Services & Solutions"} items={services} market={market} locale={locale} collection="services" />
      <WhyNds locale={locale} />
      <Journey locale={locale} />
      {projects.length === 0 && <Stories market={market} locale={locale} />}
      <ContentSection id="projects" title={isArabic ? "مشروعات مختارة" : "Selected Projects"} items={projects} market={market} locale={locale} collection="projects" />
      <SectorExplorer market={market} locale={locale} />
      <ContentSection id="industries" title={isArabic ? "القطاعات التي نخدمها" : "Industries"} items={industries} market={market} locale={locale} collection="industries" />
      <Compliance market={market} locale={locale} />
      <MobileApps market={market} locale={locale} />
      <Faq market={market} locale={locale} />
      <ContentSection id="articles" title={isArabic ? "الأخبار والرؤى" : "News & Insights"} items={articles} market={market} locale={locale} collection="articles" />
      <section className={home.finale} aria-labelledby="finale-title">
        <div className={home.finaleCard} data-reveal data-spot>
          <h2 id="finale-title">{isArabic ? "لديك عمليات معقدة أو أنظمة غير مترابطة؟" : "Complex operations or disconnected systems?"}</h2>
          <p>{isArabic ? "ابدأ بمناقشة التحدي وسنحدد معك المسار التقني الأنسب. اختر سوقك وأرسل احتياجك لجلسة استشارية وعرض حي مجانًا." : "Start with the challenge and we will map the right path with you. Choose your market for a free consultation and live demo."}</p>
          <div className={home.marketCards}>
            {(["sa", "eg"] as const).map((code) => (
              <a href={`/${code}/${locale}/request-proposal`} key={code} aria-current={code === market ? "true" : undefined}>
                <strong>{code === "sa" ? (isArabic ? "السعودية" : "Saudi Arabia") : (isArabic ? "مصر" : "Egypt")}</strong>
                <span dir="ltr">{code === "sa" ? "SAR · ZATCA" : "EGP · ETA"}</span>
                <em>{isArabic ? "اطلب عرض سعر" : "Request a proposal"}</em>
              </a>
            ))}
          </div>
          {settings?.whatsapp_url && <a className={home.secondary} href={settings.whatsapp_url} target="_blank" rel="noreferrer">{isArabic ? "تحدث معنا عبر واتساب" : "Chat with us on WhatsApp"}</a>}
          <Offices market={market} locale={locale} />
        </div>
      </section>
      <ContactForm market={market} locale={locale} />
      <footer className={home.footer}>
        <div className={home.footerTop}>
          <div>
            <a className={home.logo} href={base}>{site.brand_name ?? "NDS"}<span>.</span></a>
            <div className={home.footerContacts}>
              {settings?.contact_email && <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>}
              {settings?.contact_phone && <a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, "")}`} dir="ltr">{settings.contact_phone}</a>}
              {settings?.address && <span>{settings.address}</span>}
            </div>
          </div>
          {footerLists.map((list) => (
            <div className={home.footerList} key={list.href}>
              <h3><a href={list.href}>{list.title[locale]}</a></h3>
              <ul>{list.items[locale].map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          ))}
          <nav aria-label={isArabic ? "روابط الموقع" : "Site links"}>
            <a href={`${base}/services`}>{isArabic ? "الخدمات" : "Services"}</a>
            <a href={`${base}/industries`}>{isArabic ? "القطاعات" : "Industries"}</a>
            <a href={`${base}/projects`}>{isArabic ? "المشروعات" : "Projects"}</a>
            <a href={`${base}/articles`}>{isArabic ? "المقالات" : "Insights"}</a>
            <a href={proposal}>{isArabic ? "عرض سعر" : "Proposal"}</a>
          </nav>
          <nav aria-label={isArabic ? "روابط التواصل الاجتماعي" : "Social links"}>
            {settings?.whatsapp_url && <a href={settings.whatsapp_url} target="_blank" rel="noreferrer">WhatsApp</a>}
            {settings?.linkedin_url && <a href={settings.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a>}
            {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer">Instagram</a>}
          </nav>
        </div>
        <p>{site.footer_text ?? `© ${new Date().getFullYear()} NDS Technology`}</p>
      </footer>
      <HomeMotion />
    </main>
  );
}


function ContentSection({ id, title, items, market, locale, collection }: { id: string; title: string; items: PublicContentItem[]; market: MarketCode; locale: LocaleCode; collection: "services" | "industries" | "projects" | "articles" }) {
  if (items.length === 0) return null;

  return (
    <section className={styles.contentSection} id={id} data-reveal>
      <div className={styles.contentSectionHead}><h2><a href={`/${market}/${locale}/${collection}`}>{title}</a></h2><span>{String(items.length).padStart(2, "0")}</span></div>
      <div className={styles.contentGrid}>
        {items.map((item) => (
          <article className={styles.contentCard} key={item.id}>
            {item.image && <img className={styles.cardImage} src={item.image.url} alt={item.image.alt} loading="lazy" />}
            <span>{item.featured ? "FEATURED" : item.kind.toUpperCase()}</span>
            <h3><a href={`/${market}/${locale}/${collection}/${item.slug}`}>{item.title}</a></h3>
            {item.summary && <p>{item.summary}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
