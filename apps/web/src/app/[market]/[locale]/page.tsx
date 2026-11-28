import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicContent, getPublicSite, type LocaleCode, type MarketCode, type PublicContentItem } from "@/lib/content-api";
import styles from "./page.module.css";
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

  return (
    <main className={styles.site} lang={locale} dir={direction}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd(site, `/${market}/${locale}`) }} />
      <div className={styles.stage}>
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
      <section className={styles.hero} id="top">
        <div className={styles.heroText}>
        {hero.eyebrow && <p className={styles.eyebrow}>{hero.eyebrow}</p>}
        <h1>{hero.title}</h1>
        <p className={styles.summary}>{hero.summary}</p>
        {site.tagline && <p className={styles.tagline}>{site.tagline}</p>}
        {hero.primary_cta_label && hero.primary_cta_url && (
          <a className={styles.cta} href={hero.primary_cta_url}>{hero.primary_cta_label}</a>
        )}
        <nav className={styles.markets} aria-label={locale === "ar" ? "الأسواق" : "Markets"}>
          <a href={`/sa/${locale}`}>{locale === "ar" ? "السعودية" : "Saudi Arabia"}</a>
          <a href={`/eg/${locale}`}>{locale === "ar" ? "مصر" : "Egypt"}</a>
        </nav>
        </div>
        <HeroGlobe locale={locale} />
      </section>
      </div>
      {site.body_content && <section className={styles.detailBody}>{site.body_content}</section>}
      <ContentSection id="services" title={locale === "ar" ? "خدماتنا وحلولنا" : "Services & Solutions"} items={services} market={market} locale={locale} collection="services" />
      <ContentSection id="industries" title={locale === "ar" ? "القطاعات التي نخدمها" : "Industries"} items={industries} market={market} locale={locale} collection="industries" />
      <ContentSection id="projects" title={locale === "ar" ? "مشروعات مختارة" : "Selected Projects"} items={projects} market={market} locale={locale} collection="projects" />
      <ContentSection id="articles" title={locale === "ar" ? "الأخبار والرؤى" : "News & Insights"} items={articles} market={market} locale={locale} collection="articles" />
      <ErpDemo market={market} locale={locale} />
      <WhyNds locale={locale} />
      <section className={styles.proposalBanner}>
        <h2>{locale === "ar" ? "جاهز لبدء مشروعك؟" : "Ready to start your project?"}</h2>
        <a href={`/${market}/${locale}/request-proposal`}>{locale === "ar" ? "اطلب عرض سعر" : "Request a proposal"}</a>
      </section>
      <ContactForm market={market} locale={locale} />
      <footer className={styles.footer}>
        <div className={styles.footerBrand}>{site.footer_text ?? `© ${new Date().getFullYear()} NDS Technology`}</div>
        <div className={styles.footerContacts}>
          {site.site_settings?.contact_email && <a href={`mailto:${site.site_settings.contact_email}`}>{site.site_settings.contact_email}</a>}
          {site.site_settings?.contact_phone && <a href={`tel:${site.site_settings.contact_phone.replace(/[^+\\d]/g, "")}`} dir="ltr">{site.site_settings.contact_phone}</a>}
          {site.site_settings?.address && <span>{site.site_settings.address}</span>}
        </div>
        <nav className={styles.footerSocial} aria-label={locale === "ar" ? "روابط التواصل الاجتماعي" : "Social links"}>
          {site.site_settings?.whatsapp_url && <a href={site.site_settings.whatsapp_url} target="_blank" rel="noreferrer">WhatsApp</a>}
          {site.site_settings?.linkedin_url && <a href={site.site_settings.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a>}
          {site.site_settings?.instagram_url && <a href={site.site_settings.instagram_url} target="_blank" rel="noreferrer">Instagram</a>}
        </nav>
      </footer>
    </main>
  );
}


function ContentSection({ id, title, items, market, locale, collection }: { id: string; title: string; items: PublicContentItem[]; market: MarketCode; locale: LocaleCode; collection: "services" | "industries" | "projects" | "articles" }) {
  if (items.length === 0) return null;

  return (
    <section className={styles.contentSection} id={id}>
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
