import { getPublicSite, type LocaleCode, type MarketCode, type PublicSiteContent } from "@/lib/content-api";

const variants: Array<[string, MarketCode, LocaleCode]> = [
  ["ar-SA", "sa", "ar"],
  ["en-SA", "sa", "en"],
  ["ar-EG", "eg", "ar"],
  ["en-EG", "eg", "en"]
];

/** hreflang for pages that exist in every market and language. */
export function getStaticAlternates(path: string): Record<string, string> {
  return Object.fromEntries(variants.map(([tag, market, locale]) => [tag, `/${market}/${locale}${path}`]));
}

/** hreflang for the home page, limited to the variants that have published content. */
export async function getHomeAlternates(): Promise<Record<string, string>> {
  const results = await Promise.all(variants.map(([, market, locale]) => getPublicSite(market, locale)));
  return Object.fromEntries(
    variants.flatMap(([tag, market, locale], index) => results[index].kind === "ready" ? [[tag, `/${market}/${locale}`]] : [])
  );
}

export function organizationJsonLd(site: PublicSiteContent, path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.brand_name ?? "NDS Technology",
    url: base ? base + path : undefined,
    email: site.site_settings?.contact_email,
    telephone: site.site_settings?.contact_phone,
    sameAs: [site.site_settings?.linkedin_url, site.site_settings?.instagram_url].filter(Boolean)
  }).replace(/</g, "\\u003c");
}
