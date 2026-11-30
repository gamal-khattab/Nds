import type { CSSProperties } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { compliance, impact, offices, sectors, type Text } from "./home-content";
import { CountUp, Reveal } from "./reveal";
import "./new-sections.css";

type Props = { market: MarketCode; locale: LocaleCode };

/** Add confirmed certificates only (ISO, partner badges...). Nothing is shown unless it is real. */
const extraCerts: Array<{ name: Text; scope: Text }> = [];

/** Real client names only. Put logos in apps/web/public/clients/ and reference them as "/clients/name.png". */
const clients: Array<{ name: string; logo?: string }> = [];

export function Certifications({ market, locale }: Props) {
  const ar = locale === "ar";
  const block = compliance[market];
  const cards = [
    ...block.points[locale].map((name) => ({ name, scope: block.title[locale] })),
    ...extraCerts.map((c) => ({ name: c.name[locale], scope: c.scope[locale] }))
  ];

  return (
    <section className="nx nx-cert" id="certifications" aria-labelledby="nx-cert-title">
      <div className="nx-in">
        <Reveal className="nx-head">
          <span className="nx-kicker">{ar ? "الامتثال والثقة" : "Compliance & trust"}</span>
          <h2 id="nx-cert-title">{ar ? "شهادات وامتثال موثوقة عالميًا، معتمدة محليًا" : "Globally trusted compliance, locally certified"}</h2>
          <p className="nx-sub">
            {ar ? "أنظمتنا تلتزم بمتطلبات الجهات التنظيمية في السوق الذي تعمل فيه، فتركّز أنت على نشاطك." : "Our systems follow the regulatory requirements of the market you operate in, so you can focus on your business."}
          </p>
        </Reveal>
        <div className="nx-grid">
          {cards.map((card, i) => (
            <Reveal key={card.name} delay={i * 90}>
              <article className="nx-card">
                <svg className="nx-seal" viewBox="0 0 64 64" aria-hidden="true">
                  <circle className="nx-seal-ring" cx="32" cy="32" r="29" />
                  <circle className="nx-seal-core" cx="32" cy="32" r="22" />
                  <path d="M22 33l7 7 13-15" />
                </svg>
                <h3>{card.name}</h3>
                <p>{card.scope}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PosSection({ market, locale }: Props) {
  const ar = locale === "ar";
  const currency = market === "eg" ? (ar ? "ج.م" : "EGP") : (ar ? "ر.س" : "SAR");
  const rows = ar
    ? [{ n: "قهوة مختصة", p: 18 }, { n: "كرواسان", p: 12 }, { n: "عصير طازج", p: 15 }]
    : [{ n: "Specialty coffee", p: 18 }, { n: "Croissant", p: 12 }, { n: "Fresh juice", p: 15 }];
  const total = rows.reduce((sum, r) => sum + r.p, 0);
  const features = ar
    ? [
        { t: "كاشير بسيط وسريع", d: "واجهة واضحة تختصر خطوات البيع على فريقك." },
        { t: "فروع متصلة بالمخزون", d: "كل عملية بيع تحدّث المخزون والحسابات داخل نظام ERP نفسه." },
        { t: "فوترة إلكترونية", d: "فواتير متوافقة مع متطلبات الفوترة الإلكترونية في سوقك." },
        { t: "تقارير لحظية", d: "مبيعات الفروع والورديات في لوحة واحدة." }
      ]
    : [
        { t: "Simple, fast checkout", d: "A clear interface that shortens every sale for your team." },
        { t: "Branches tied to stock", d: "Every sale updates inventory and accounts inside the same ERP." },
        { t: "E-invoicing", d: "Invoices that meet the e-invoicing requirements of your market." },
        { t: "Live reports", d: "Branch and shift sales in one dashboard." }
      ];
  const posSectors = sectors.filter((s) => s.modules.en.includes("Point of sale"));

  return (
    <section className="nx nx-pos" id="pos" aria-labelledby="nx-pos-title">
      <div className="nx-orb nx-orb-a" aria-hidden="true" />
      <div className="nx-in nx-pos-wrap">
        <div>
          <Reveal className="nx-head">
            <span className="nx-kicker">{ar ? "نقاط البيع" : "Point of sale"}</span>
            <h2 id="nx-pos-title">{ar ? "نظام نقاط البيع الذي يبيع بسرعة ويحاسب بدقة" : "The point of sale that sells fast and accounts precisely"}</h2>
            <p className="nx-sub">
              {ar ? "من الكاشير إلى المخزن إلى الحسابات في منظومة واحدة، لكل فروعك." : "From cashier to stockroom to accounts in one system, across all your branches."}
            </p>
          </Reveal>
          <ul className="nx-feat">
            {features.map((f, i) => (
              <li key={f.t}>
                <Reveal delay={i * 100}>
                  <b>{String(i + 1).padStart(2, "0")}</b>
                  <h3>{f.t}</h3>
                  <p>{f.d}</p>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal delay={200}>
            <div className="nx-chips">
              {posSectors.map((s) => <span key={s.id}>{s.name[locale]}</span>)}
            </div>
            <a className="nx-cta" href={`/${market}/${locale}/request-proposal`}>{ar ? "اطلب عرضًا لنظام نقاط البيع" : "Request a POS proposal"}</a>
          </Reveal>
        </div>

        <div className="nx-stage" aria-hidden="true">
          <div className="nx-term">
            <div className="nx-term-bar"><i /><i /><i /><b>{ar ? "نقطة بيع" : "POS"}</b></div>
            <ul className="nx-term-rows">
              {rows.map((r, i) => (
                <li key={r.n} style={{ "--i": i } as CSSProperties}><span>{r.n}</span><em>{r.p} {currency}</em></li>
              ))}
            </ul>
            <div className="nx-term-total"><span>{ar ? "الإجمالي" : "Total"}</span><strong>{total} {currency}</strong></div>
            <div className="nx-term-pay"><span>{ar ? "دفع" : "Pay"}</span></div>
          </div>
          <div className="nx-receipt">
            <div className="nx-qr" />
            <div><b>{ar ? "فاتورة إلكترونية" : "E-invoice"}</b><small>{ar ? "بيانات توضيحية" : "Sample data"}</small></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Clients(props: Props) {
  const { locale } = props;
  const ar = locale === "ar";
  const stat = impact.approved ? impact.items.find((i) => /client/i.test(i.label.en)) : undefined;
  const countries = (Object.keys(offices) as MarketCode[]).map((m) => offices[m].country[locale]);
  const wall = clients.length
    ? clients.map((c) => ({ key: c.name, name: c.name, logo: c.logo }))
    : sectors.map((s) => ({ key: s.id, name: s.name[locale], logo: undefined as string | undefined }));
  const track = [...wall, ...wall];

  return (
    <section className="nx nx-clients" id="clients" aria-labelledby="nx-clients-title">
      <div className="nx-orb nx-orb-b" aria-hidden="true" />
      <div className="nx-in">
        <Reveal className="nx-head">
          <span className="nx-kicker">{ar ? "ثقة العملاء" : "Client trust"}</span>
          <h2 id="nx-clients-title">{ar ? "عملاء يثقون بنا" : "Clients who trust us"}</h2>
          <p className="nx-sub">
            {clients.length
              ? (ar ? "شركات اختارت NDS لتشغيل أعمالها كل يوم." : "Companies that chose NDS to run their business every day.")
              : (ar ? "نعمل مع شركات من قطاعات متعددة، من التصنيع والمقاولات إلى المطاعم والرعاية الصحية." : "We work with companies across many sectors, from manufacturing and contracting to restaurants and healthcare.")}
          </p>
        </Reveal>

        <Reveal>
          <div className="nx-stats">
            {stat && (
              <div className="nx-stat">
                <strong><CountUp value={stat.value} /></strong>
                <span>{stat.label[locale]}</span>
              </div>
            )}
            <div className="nx-countries">{countries.map((c) => <span key={c}>{c}</span>)}</div>
          </div>
        </Reveal>

        <div className="nx-marq" dir="ltr" role="list" aria-label={ar ? "عملاؤنا" : "Our clients"}>
          <div className="nx-track">
            {track.map((item, i) => (
              <div className="nx-logo" role="listitem" key={`${item.key}-${i}`} aria-hidden={i >= wall.length ? true : undefined}>
                {item.logo ? <img src={item.logo} alt={item.name} loading="lazy" /> : <span dir={ar ? "rtl" : "ltr"}>{item.name}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
