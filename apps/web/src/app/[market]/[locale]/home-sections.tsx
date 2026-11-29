import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { about, compliance, faqs, impact, offices, salesEmail, stories } from "./home-content";
import styles from "./home-sections.module.css";
import home from "./home.module.css";

type Props = { market: MarketCode; locale: LocaleCode };

export function ImpactNumbers({ locale }: { locale: LocaleCode }) {
  if (!impact.approved) return null;

  return (
    <dl className={styles.impact}>
      {impact.items.map((item) => (
        <div key={item.value} data-reveal><dt>{item.label[locale]}</dt><dd dir="ltr">{item.value}</dd></div>
      ))}
    </dl>
  );
}

export function About({ locale }: { locale: LocaleCode }) {
  return (
    <section className={styles.about} id="about" aria-labelledby="about-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{about.eyebrow[locale]}</p>
        <h2 id="about-title">{about.title[locale]}</h2>
        <p className={styles.text}>{about.body[locale]}</p>
      </div>
      <div className={styles.pair}>
        {[about.vision, about.mission].map((item) => (
          <article key={item.label.en} data-reveal>
            <h3>{item.label[locale]}</h3>
            <p>{item.text[locale]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Stories({ market, locale }: Props) {
  const isArabic = locale === "ar";

  return (
    <section className={styles.stories} id="stories" aria-labelledby="stories-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{isArabic ? "قصص النجاح" : "SUCCESS STORIES"}</p>
        <h2 id="stories-title">{isArabic ? "كيف تتحول تحديات الشركات إلى نتائج؟" : "How business challenges turn into results"}</h2>
      </div>
      <div className={styles.rail}>
        {stories.filter((story) => story.markets.includes(market)).map((story) => (
          <article key={story.id} data-reveal data-art={story.id}>
            <span>{story.sector[locale]}</span>
            <div>
              <h3>{story.title[locale]}</h3>
              <p>{story.body[locale]}</p>
              <a href={`/${market}/${locale}/request-proposal`}>{isArabic ? "ناقش مشروعًا مشابهًا" : "Discuss a similar project"}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Compliance({ market, locale }: Props) {
  const isArabic = locale === "ar";
  const data = compliance[market];

  return (
    <section className={styles.compliance} aria-labelledby="compliance-title">
      <div className={styles.complianceCard} data-reveal data-spot>
        <p>{isArabic ? "الامتثال والضرائب" : "TAX AND COMPLIANCE"}</p>
        <h2 id="compliance-title">{data.title[locale]}</h2>
        <ul>{data.points[locale].map((point) => <li key={point}>{point}</li>)}</ul>
        <a className={home.primary} href={`/${market}/${locale}/request-proposal`}>{isArabic ? "ابدأ الامتثال الآن" : "Get compliant"}</a>
      </div>
    </section>
  );
}

export function MobileApps({ market, locale }: Props) {
  const isArabic = locale === "ar";

  return (
    <section className={styles.apps} aria-labelledby="apps-title">
      <div className={styles.appsCard} data-reveal>
        <div>
          <p dir="ltr">iOS · Android</p>
          <h2 id="apps-title">{isArabic ? "نقرّب أعمالك من عملائك" : "Bring your business closer to customers"}</h2>
          <p>{isArabic ? "تطبيقات أصلية ومتعددة المنصات تسهّل تقديم الخدمات ومتابعة العمليات من أي مكان، مربوطة بنظام ERP الخاص بك." : "Native and cross-platform apps to deliver services and follow operations from anywhere, connected to your ERP."}</p>
          <a className={home.primary} href={`/${market}/${locale}/request-proposal`}>{isArabic ? "اطلب تطبيقك" : "Plan your app"}</a>
        </div>
        <div className={styles.phone} aria-hidden="true">
          <i /><b /><span /><span /><span /><span /><em />
        </div>
      </div>
    </section>
  );
}

export function Faq({ market, locale }: Props) {
  const isArabic = locale === "ar";

  return (
    <section className={styles.faq} id="faq" aria-labelledby="faq-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{isArabic ? "الأسئلة الشائعة" : "FAQ"}</p>
        <h2 id="faq-title">{isArabic ? "عندك سؤال؟ عندنا الإجابة" : "Questions, answered"}</h2>
      </div>
      {faqs(market).map((item, index) => (
        <details key={item.question.en} open={index === 0} data-reveal>
          <summary>{item.question[locale]}</summary>
          <p>{item.answer[locale]}</p>
        </details>
      ))}
    </section>
  );
}

export function Offices({ market, locale }: Props) {
  const order: MarketCode[] = market === "sa" ? ["sa", "eg"] : ["eg", "sa"];

  return (
    <div className={styles.offices}>
      {order.map((code) => (
        <address key={code}>
          <strong>{offices[code].country[locale]}</strong>
          <span>{offices[code].address[locale]}</span>
          {offices[code].phones.map((phone) => <a href={`tel:${phone.replace(/\s/g, "")}`} dir="ltr" key={phone}>{phone}</a>)}
        </address>
      ))}
      <a className={styles.email} href={`mailto:${salesEmail}`}>{salesEmail}</a>
    </div>
  );
}
