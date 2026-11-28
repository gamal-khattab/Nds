import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicContentItem, type LocaleCode, type MarketCode } from "@/lib/content-api";
import styles from "../../page.module.css";

type Props = {
  params: Promise<{ market: string; locale: string; collection: string; slug: string }>;
};

const collections = ["services", "industries", "projects", "articles"] as const;
type Collection = (typeof collections)[number];

function validMarket(value: string): value is MarketCode {
  return value === "sa" || value === "eg";
}

function validLocale(value: string): value is LocaleCode {
  return value === "ar" || value === "en";
}

function validCollection(value: string): value is Collection {
  return collections.includes(value as Collection);
}

async function resolveItem(params: Props["params"]) {
  const { market, locale, collection, slug } = await params;
  if (!validMarket(market) || !validLocale(locale)) return null;

  if (!validCollection(collection)) return null;

  const item = await getPublicContentItem(collection, slug, market, locale);
  return item ? { market, locale, item, collection } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await resolveItem(params);
  if (!resolved) return { title: "NDS Technology", robots: { index: false, follow: false } };

  return {
    title: resolved.item.seo_title || resolved.item.title,
    description: resolved.item.seo_description || resolved.item.summary || undefined,
    alternates: { canonical: `/${resolved.market}/${resolved.locale}/${resolved.collection}/${resolved.item.slug}` },
    openGraph: {
      type: resolved.collection === "articles" ? "article" : "website",
      siteName: "NDS Technology",
      locale: resolved.locale === "ar" ? "ar_AR" : "en_US",
      url: `/${resolved.market}/${resolved.locale}/${resolved.collection}/${resolved.item.slug}`,
      title: resolved.item.seo_title || resolved.item.title,
      description: resolved.item.seo_description || resolved.item.summary || undefined,
      ...(resolved.item.image ? { images: [{ url: resolved.item.image.url, alt: resolved.item.image.alt }] } : {})
    },
    twitter: {
      card: resolved.item.image ? "summary_large_image" : "summary",
      ...(resolved.item.image ? { images: [resolved.item.image.url] } : {}),
      title: resolved.item.seo_title || resolved.item.title,
      description: resolved.item.seo_description || resolved.item.summary || undefined
    }
  };
}

export default async function PublicContentDetailPage({ params }: Props) {
  const { market, locale, collection, slug } = await params;
  if (!validMarket(market) || !validLocale(locale)) notFound();

  if (!validCollection(collection)) notFound();

  const item = await getPublicContentItem(collection, slug, market, locale);
  if (!item) notFound();

  const direction = locale === "ar" ? "rtl" : "ltr";
  const bodyText = typeof item.body?.content === "string"
    ? item.body.content
    : typeof item.body?.text === "string"
      ? item.body.text
      : null;

  return (
    <main className={styles.site} lang={locale} dir={direction}>
      <header className={styles.header}>
        <a className={styles.logo} href={`/${market}/${locale}`}>NDS<span>.</span></a>
        <a className={styles.nav} href={`/${market}/${locale}`}>
          {locale === "ar" ? "العودة للرئيسية" : "Back to home"}
        </a>
      </header>
      <article className={styles.detail}>
        <p className={styles.eyebrow}>{item.kind.toUpperCase()} · {market.toUpperCase()}</p>
        <h1>{item.title}</h1>
        {item.summary && <p className={styles.summary}>{item.summary}</p>}
        {item.image && <img className={styles.detailImage} src={item.image.url} alt={item.image.alt} width={item.image.width ?? undefined} height={item.image.height ?? undefined} />}
        {bodyText && <div className={styles.detailBody}>{bodyText}</div>}
      </article>
      <footer className={styles.footer}>© {new Date().getFullYear()} NDS Technology</footer>
    </main>
  );
}
