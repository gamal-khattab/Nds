import type { getPublicSite, LocaleCode } from "@/lib/content-api";
import { footerLists, offices, salesEmail } from "./home-content";
import styles from "./home.module.css";

type Ready = Extract<Awaited<ReturnType<typeof getPublicSite>>, { kind: "ready" }>;
type Settings = Ready["data"]["site_settings"];

type Props = { locale: LocaleCode; brand?: string | null; settings?: Settings; footerText?: string | null };

/** One footer for every public page: logo, contacts, link lists and social links. */
export default function SiteFooter({ locale, brand, settings, footerText }: Props) {
  const isArabic = locale === "ar";
  const home = isArabic ? "/" : "/en";
  const prefix = isArabic ? "" : "/en";
  const name = brand || "NDS Technology";
  const link = (href: string) => (href.startsWith("#") ? `${home}${href}` : href);
  const email = settings?.contact_email || salesEmail;
  const ownContacts = Boolean(settings?.contact_phone || settings?.address);

  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div>
          <a className={styles.brand} href={home} aria-label={name}>
            <img src="/images/nds-logo.png" alt={name} width="180" height="60" />
          </a>
          <div className={styles.footerContacts}>
            <a href={`mailto:${email}`} dir="ltr">{email}</a>
            {ownContacts ? (
              <>
                {settings?.contact_phone && <a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, "")}`} dir="ltr">{settings.contact_phone}</a>}
                {settings?.address && <span>{settings.address}</span>}
              </>
            ) : (
              Object.entries(offices).map(([code, office]) => (
                <div className={styles.footerOffice} key={code}>
                  <strong>{office.country[locale]}</strong>
                  <span>{office.address[locale]}</span>
                  {office.phones.map((phone) => <a key={phone} href={`tel:${phone.replace(/[^+\d]/g, "")}`} dir="ltr">{phone}</a>)}
                </div>
              ))
            )}
          </div>
        </div>
        {footerLists.map((list) => (
          <div className={styles.footerList} key={list.href}>
            <h3><a href={link(list.href)}>{list.title[locale]}</a></h3>
            <ul>{list.items[locale].map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        ))}
        <nav aria-label={isArabic ? "روابط الموقع" : "Site links"}>
          <a href={`${prefix}/services`}>{isArabic ? "الخدمات" : "Services"}</a>
          <a href={`${prefix}/industries`}>{isArabic ? "القطاعات" : "Industries"}</a>
          <a href={`${prefix}/projects`}>{isArabic ? "المشروعات" : "Projects"}</a>
          <a href={`${prefix}/articles`}>{isArabic ? "المقالات" : "Insights"}</a>
          <a href={`${prefix}/request-proposal`}>{isArabic ? "طلب عرض سعر" : "Proposal"}</a>
        </nav>
        <nav aria-label={isArabic ? "روابط التواصل الاجتماعي" : "Social links"}>
          {settings?.whatsapp_url && <a href={settings.whatsapp_url} target="_blank" rel="noreferrer">WhatsApp</a>}
          {settings?.linkedin_url && <a href={settings.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a>}
          {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer">Instagram</a>}
        </nav>
      </div>
      <p>{footerText ?? `© ${new Date().getFullYear()} NDS Technology`}</p>
    </footer>
  );
}
