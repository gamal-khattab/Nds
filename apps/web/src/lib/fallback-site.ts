import type { LocaleCode, MarketCode, PublicSiteContent } from "./content-api";

const copy: Record<LocaleCode, { title: string; summary: Record<MarketCode, string>; tagline: string; cta: string; footer: string }> = {
  ar: {
    title: "حلول رقمية تصنع أثرًا",
    summary: {
      sa: "تبني NDS أنظمة ERP متكاملة، وفوترة إلكترونية متوافقة مع ZATCA، وتطبيقات جوال ومنصات رقمية، مع أتمتة العمليات وتكامل الأنظمة.",
      eg: "تبني NDS أنظمة ERP متكاملة، وفوترة إلكترونية متوافقة مع ETA، وتطبيقات جوال ومنصات رقمية، مع أتمتة العمليات وتكامل الأنظمة."
    },
    tagline: "نساعد المؤسسات الطموحة على تطوير أعمالها من خلال التكنولوجيا والتحول الرقمي.",
    cta: "تواصل معنا",
    footer: "© NDS Technology"
  },
  en: {
    title: "Digital solutions that make an impact",
    summary: {
      sa: "NDS builds integrated ERP systems, ZATCA-compliant e-invoicing, mobile apps and digital platforms, with process automation and system integration.",
      eg: "NDS builds integrated ERP systems, ETA-compliant e-invoicing, mobile apps and digital platforms, with process automation and system integration."
    },
    tagline: "We help ambitious organizations move forward through technology and digital transformation.",
    cta: "Contact us",
    footer: "© NDS Technology"
  }
};

/**
 * Built-in home content, one entry per market and language. Used only while the CMS API
 * cannot be reached, so visitors never get an empty site. CMS content wins whenever it answers.
 */
export function fallbackSite(market: MarketCode, locale: LocaleCode): PublicSiteContent {
  const text = copy[locale];
  return {
    brand_name: "NDS Technology",
    tagline: text.tagline,
    navigation: [],
    hero: {
      title: text.title,
      summary: text.summary[market],
      primary_cta_label: text.cta,
      primary_cta_url: "#contact"
    },
    footer_text: text.footer,
    site_settings: {}
  };
}
