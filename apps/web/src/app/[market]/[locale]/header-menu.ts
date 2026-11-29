import type { Text } from "./home-content";

export type MenuLink = { href: string; label: Text; hint?: Text };
export type MenuItem = MenuLink & { children?: MenuLink[]; more?: MenuLink };

const t = (ar: string, en: string): Text => ({ ar, en });

// href: "" = الرئيسية | "#id" = قسم في الصفحة الرئيسية | "/path" = صفحة (تتبدّل لما نبني الصفحات الداخلية)
export const headerMenu: MenuItem[] = [
  { href: "", label: t("الرئيسية", "Home") },
  { href: "#about", label: t("من نحن", "About") },
  {
    href: "#sectors",
    label: t("القطاعات", "Industries"),
    children: [
      { href: "#sectors", label: t("المصانع وخطوط الإنتاج", "Factories & production lines"), hint: t("تخطيط الإنتاج والتكاليف والجودة", "Production planning, costing and quality") },
      { href: "#sectors", label: t("المقاولات والإنشاءات", "Contracting & construction"), hint: t("المشاريع والمستخلصات ومقاولو الباطن", "Projects, progress claims and subcontractors") },
      { href: "#sectors", label: t("المطاعم والكافيهات", "Restaurants & cafés"), hint: t("الكاشير والمطبخ والوصفات والفروع", "Cashier, kitchen, recipes and branches") },
      { href: "#sectors", label: t("محلات النظارات والبصريات", "Optical stores"), hint: t("الوصفات البصرية والعدسات والفروع", "Prescriptions, lenses and branches") },
      { href: "#sectors", label: t("الرعاية الصحية", "Healthcare"), hint: t("المرضى والمواعيد والفوترة الطبية", "Patients, appointments and medical billing") },
      { href: "#sectors", label: t("مكاتب المحاماة", "Law firms"), hint: t("القضايا والجلسات والأتعاب", "Cases, hearings and fees") }
    ],
    more: { href: "#sectors", label: t("استكشف كل القطاعات", "Explore all industries") }
  },
  { href: "#erp-demo", label: t("أنظمة ERP", "ERP Systems") },
  {
    href: "#erp-demo",
    label: t("وحدات ERP", "ERP Modules"),
    children: [
      { href: "#erp-demo", label: t("المحاسبة والمالية", "Accounting & finance"), hint: t("القيود والفواتير والبنوك والتقارير المالية", "Journal entries, invoices, banks and financial reports") },
      { href: "#erp-demo", label: t("الفوترة الإلكترونية", "E-invoicing"), hint: t("فواتير ضريبية وتكامل مع ZATCA", "Tax invoices and ZATCA integration") },
      { href: "#erp-demo", label: t("المخزون والمستودعات", "Inventory & warehouses"), hint: t("الأصناف والجرد والتحويلات بين المستودعات", "Items, stock counts and warehouse transfers") },
      { href: "#erp-demo", label: t("المبيعات ونقاط البيع POS", "Sales & POS"), hint: t("عروض الأسعار والكاشير والفروع", "Quotations, cashier and branches") },
      { href: "#erp-demo", label: t("المشتريات والموردين", "Purchasing & suppliers"), hint: t("طلبات الشراء وأوامر التوريد والاستلام", "Purchase requests, orders and receipts") },
      { href: "#erp-demo", label: t("الموارد البشرية HRMS", "Human resources (HRMS)"), hint: t("الموظفون والحضور والرواتب", "Employees, attendance and payroll") },
      { href: "#erp-demo", label: t("علاقات العملاء CRM", "Customer relations (CRM)"), hint: t("العملاء المحتملون والفرص والمتابعة", "Leads, opportunities and follow-up") },
      { href: "#erp-demo", label: t("إدارة التصنيع", "Manufacturing management"), hint: t("قوائم المواد وأوامر الإنتاج والتكاليف", "Bills of materials, work orders and costs") },
      { href: "#erp-demo", label: t("المشاريع والتكاليف", "Projects & costs"), hint: t("المهام والموازنات وربحية المشروع", "Tasks, budgets and project profitability") }
    ],
    more: { href: "#erp-demo", label: t("استكشف كل الوحدات", "Explore all modules") }
  },
  { href: "#solutions", label: t("خدمات التحول الرقمي", "Digital Services") },
  { href: "#stories", label: t("قصص النجاح", "Success Stories") },
  { href: "#faq", label: t("مركز المساعدة", "Help Center") },
  { href: "/articles", label: t("المدونة", "Blog") }
];

export const headerCta: MenuLink = { href: "/request-proposal", label: t("اطلب استشارة", "Get a consultation") };
