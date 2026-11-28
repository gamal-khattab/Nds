"use client";

import { useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "./erp-demo.module.css";

type Text = Record<LocaleCode, string>;
type Module = {
  id: string;
  name: Text;
  flow: Text;
  links: string[];
  stats: Array<{ label: Text; value: number; money?: boolean }>;
  bars: number[];
};

// Fixed, fictional figures. The demo never reads from an ERP system or from customer data.
const modules: Module[] = [
  {
    id: "finance",
    name: { ar: "الحسابات", en: "Finance" },
    flow: { ar: "كل فاتورة بيع أو شراء تظهر في القيود والتقارير المالية.", en: "Every sales and purchase invoice shows up in the ledger and financial reports." },
    links: ["sales", "purchasing", "hr"],
    stats: [
      { label: { ar: "الإيرادات", en: "Revenue" }, value: 482000, money: true },
      { label: { ar: "المصروفات", en: "Expenses" }, value: 317500, money: true },
      { label: { ar: "فواتير مستحقة", en: "Open invoices" }, value: 36 }
    ],
    bars: [44, 52, 48, 63, 70, 82]
  },
  {
    id: "inventory",
    name: { ar: "المخزون", en: "Inventory" },
    flow: { ar: "حركة المخزون تتحدث مع الاستلام والصرف والتصنيع.", en: "Stock levels move with receipts, deliveries and production." },
    links: ["purchasing", "sales", "manufacturing"],
    stats: [
      { label: { ar: "أصناف", en: "Items" }, value: 1240 },
      { label: { ar: "قيمة المخزون", en: "Stock value" }, value: 215300, money: true },
      { label: { ar: "تحت حد الطلب", en: "Below reorder level" }, value: 18 }
    ],
    bars: [72, 66, 58, 61, 55, 67]
  },
  {
    id: "sales",
    name: { ar: "المبيعات", en: "Sales" },
    flow: { ar: "أمر البيع يحجز المخزون وينشئ الفاتورة.", en: "A sales order reserves stock and creates the invoice." },
    links: ["crm", "inventory", "finance"],
    stats: [
      { label: { ar: "أوامر البيع", en: "Sales orders" }, value: 164 },
      { label: { ar: "قيمة الأوامر", en: "Order value" }, value: 398700, money: true },
      { label: { ar: "قيد التسليم", en: "To deliver" }, value: 27 }
    ],
    bars: [35, 49, 57, 54, 68, 76]
  },
  {
    id: "purchasing",
    name: { ar: "المشتريات", en: "Purchasing" },
    flow: { ar: "طلب الشراء يتحول إلى استلام مخزني وفاتورة مورد.", en: "A purchase order becomes a stock receipt and a supplier bill." },
    links: ["inventory", "finance"],
    stats: [
      { label: { ar: "أوامر الشراء", en: "Purchase orders" }, value: 73 },
      { label: { ar: "قيمة المشتريات", en: "Purchase value" }, value: 186400, money: true },
      { label: { ar: "بانتظار الاستلام", en: "Awaiting receipt" }, value: 11 }
    ],
    bars: [60, 47, 53, 41, 50, 46]
  },
  {
    id: "hr",
    name: { ar: "الموارد البشرية", en: "HR" },
    flow: { ar: "الحضور والإجازات تغذي مسير الرواتب وقيوده.", en: "Attendance and leave feed payroll and its journal entries." },
    links: ["finance", "manufacturing"],
    stats: [
      { label: { ar: "الموظفون", en: "Employees" }, value: 58 },
      { label: { ar: "مسير الرواتب", en: "Payroll" }, value: 94200, money: true },
      { label: { ar: "طلبات إجازة", en: "Leave requests" }, value: 4 }
    ],
    bars: [80, 82, 79, 85, 84, 86]
  },
  {
    id: "manufacturing",
    name: { ar: "التصنيع", en: "Manufacturing" },
    flow: { ar: "أمر التشغيل يستهلك الخامات ويضيف المنتج التام للمخزون.", en: "A work order consumes materials and adds finished goods to stock." },
    links: ["inventory", "sales"],
    stats: [
      { label: { ar: "أوامر التشغيل", en: "Work orders" }, value: 22 },
      { label: { ar: "تكلفة الإنتاج", en: "Production cost" }, value: 128900, money: true },
      { label: { ar: "قيد التنفيذ", en: "In progress" }, value: 9 }
    ],
    bars: [30, 42, 55, 51, 62, 59]
  },
  {
    id: "crm",
    name: { ar: "إدارة العملاء", en: "CRM" },
    flow: { ar: "الفرصة الرابحة تتحول إلى عرض سعر ثم أمر بيع.", en: "A won opportunity becomes a quotation, then a sales order." },
    links: ["sales"],
    stats: [
      { label: { ar: "فرص مفتوحة", en: "Open opportunities" }, value: 41 },
      { label: { ar: "قيمة الفرص", en: "Pipeline value" }, value: 264000, money: true },
      { label: { ar: "عروض أسعار", en: "Quotations" }, value: 19 }
    ],
    bars: [25, 38, 46, 59, 52, 71]
  }
];

export default function ErpDemo({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const isArabic = locale === "ar";
  const [activeId, setActiveId] = useState(modules[0].id);
  const active = modules.find((item) => item.id === activeId) ?? modules[0];
  const currency = market === "sa" ? "SAR" : "EGP";
  const format = (value: number, money?: boolean) => `${value.toLocaleString("en-US")}${money ? ` ${currency}` : ""}`;

  return (
    <section className={styles.demo} id="erp-demo" aria-labelledby="erp-demo-title">
      <div className={styles.intro}>
        <p className={styles.eyebrow}>{isArabic ? "تجربة تفاعلية" : "INTERACTIVE DEMO"}</p>
        <h2 id="erp-demo-title">{isArabic ? "شاهد كيف تترابط إدارات شركتك" : "See how your departments connect"}</h2>
        <p className={styles.notice}>{isArabic ? "بيانات تجريبية ثابتة وافتراضية، وليست بيانات عملاء ولا اتصالًا بنظام حقيقي." : "Static, fictional demo data. No customer data and no connection to a live system."}</p>
      </div>
      <div className={styles.tabs} role="group" aria-label={isArabic ? "وحدات النظام" : "System modules"}>
        {modules.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={item.id === active.id}
            className={active.links.includes(item.id) ? styles.linked : undefined}
            onClick={() => setActiveId(item.id)}
          >
            {item.name[locale]}
          </button>
        ))}
      </div>
      <div className={styles.panel} aria-live="polite">
        <h3>{active.name[locale]}</h3>
        <p>{active.flow[locale]}</p>
        <dl className={styles.stats}>
          {active.stats.map((stat) => (
            <div key={stat.label.en}>
              <dt>{stat.label[locale]}</dt>
              <dd dir="ltr">{format(stat.value, stat.money)}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.chart} aria-hidden="true">
          {active.bars.map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
        </div>
        <p className={styles.related}>
          {isArabic ? "مرتبطة مع: " : "Connected to: "}
          {active.links.map((id) => modules.find((item) => item.id === id)?.name[locale]).join(isArabic ? "، " : ", ")}
        </p>
      </div>
    </section>
  );
}
