import type { LocaleCode, MarketCode } from "@/lib/content-api";

export type Text = Record<LocaleCode, string>;

export const homeNav: Array<{ href: string; label: Text }> = [
  { href: "#solutions", label: { ar: "الحلول", en: "Solutions" } },
  { href: "#sectors", label: { ar: "القطاعات", en: "Industries" } },
  { href: "#erp-demo", label: { ar: "تجربة ERP", en: "ERP demo" } },
  { href: "#why", label: { ar: "لماذا NDS", en: "Why NDS" } },
  { href: "#contact", label: { ar: "تواصل معنا", en: "Contact" } }
];

/** Technologies and compliance topics named in the project brief, per market. */
export const ticker: Record<MarketCode, string[]> = {
  sa: ["ERPNext", "ERP Circle", "ZATCA", "VAT", "CRM", "iOS", "Android", "Cloud", "Automation", "Data"],
  eg: ["ERPNext", "ERP Circle", "ETA", "VAT", "CRM", "iOS", "Android", "Cloud", "Automation", "Data"]
};

export const solutions: Array<{ id: string; title: Text; tags: string; body: Text; points: Record<LocaleCode, string[]> }> = [
  {
    id: "erp",
    title: { ar: "أنظمة ERP للمؤسسات", en: "Enterprise ERP" },
    tags: "ERPNext · ERP Circle · Automation",
    body: { ar: "نظام واحد يربط الحسابات والمخزون والمبيعات والموارد البشرية.", en: "One system connecting finance, stock, sales and people." },
    points: { ar: ["تحليل العمليات", "التخصيص والتكامل", "التدريب والدعم"], en: ["Process analysis", "Customisation and integration", "Training and support"] }
  },
  {
    id: "mobile",
    title: { ar: "تطبيقات الجوال", en: "Mobile Applications" },
    tags: "iOS · Android · Cross-platform",
    body: { ar: "تطبيقات تخدم العملاء وفرق العمل أينما كانوا.", en: "Apps that serve customers and field teams wherever they are." },
    points: { ar: ["تجربة استخدام واضحة", "ربط مع أنظمة الشركة", "النشر على المتاجر"], en: ["Clear user experience", "Connected to company systems", "Store publishing"] }
  },
  {
    id: "web",
    title: { ar: "تطوير المواقع", en: "Web Development" },
    tags: "Corporate · E-commerce · Platforms",
    body: { ar: "مواقع ومنصات ومتاجر سريعة وقابلة للتوسع.", en: "Fast, scalable websites, platforms and online stores." },
    points: { ar: ["مواقع مؤسسية", "متاجر إلكترونية", "منصات ويب مخصصة"], en: ["Corporate websites", "Online stores", "Custom web platforms"] }
  },
  {
    id: "crm",
    title: { ar: "CRM والأتمتة", en: "CRM & Automation" },
    tags: "Customer experience · Workflows",
    body: { ar: "متابعة العملاء وأتمتة الخطوات المتكررة بين الإدارات.", en: "Follow every customer and automate repeated steps between teams." },
    points: { ar: ["مسار المبيعات", "تنبيهات وموافقات", "تقارير المتابعة"], en: ["Sales pipeline", "Alerts and approvals", "Follow-up reporting"] }
  },
  {
    id: "cloud",
    title: { ar: "السحابة والبنية التحتية", en: "Cloud & Infrastructure" },
    tags: "Hosting · Integration · Security",
    body: { ar: "استضافة وتكامل وحماية تحافظ على استمرارية العمل.", en: "Hosting, integration and security that keep work running." },
    points: { ar: ["الاستضافة والنشر", "النسخ الاحتياطي", "الصلاحيات والحماية"], en: ["Hosting and deployment", "Backups", "Access control and hardening"] }
  },
  {
    id: "transformation",
    title: { ar: "التحول الرقمي", en: "Digital Transformation" },
    tags: "Consulting · Data · Strategy",
    body: { ar: "خطة عملية تبدأ من أهداف الشركة وتقاس بنتائجها.", en: "A practical plan that starts from your goals and is measured against them." },
    points: { ar: ["تقييم الوضع الحالي", "خارطة طريق", "لوحات متابعة"], en: ["Current-state assessment", "Roadmap", "Management dashboards"] }
  }
];

export const sectors: Array<{ id: string; name: Text; challenges: Record<LocaleCode, string[]>; modules: Record<LocaleCode, string[]> }> = [
  {
    id: "manufacturing", name: { ar: "التصنيع", en: "Manufacturing" },
    challenges: { ar: ["تخطيط الخامات", "تكلفة المنتج", "متابعة أوامر التشغيل"], en: ["Material planning", "Product costing", "Tracking work orders"] },
    modules: { ar: ["التصنيع", "المخزون", "المشتريات", "الحسابات"], en: ["Manufacturing", "Inventory", "Purchasing", "Finance"] }
  },
  {
    id: "construction", name: { ar: "المقاولات", en: "Construction" },
    challenges: { ar: ["تكلفة كل مشروع", "المستخلصات", "عهد المواقع"], en: ["Cost per project", "Progress billing", "Site custody"] },
    modules: { ar: ["المشروعات", "المشتريات", "الحسابات", "الموارد البشرية"], en: ["Projects", "Purchasing", "Finance", "HR"] }
  },
  {
    id: "retail", name: { ar: "التجزئة والتوزيع", en: "Retail & Distribution" },
    challenges: { ar: ["مخزون الفروع", "التسعير والعروض", "تحصيل العملاء"], en: ["Branch stock", "Pricing and offers", "Collections"] },
    modules: { ar: ["نقاط البيع", "المخزون", "المبيعات", "CRM"], en: ["Point of sale", "Inventory", "Sales", "CRM"] }
  },
  {
    id: "logistics", name: { ar: "اللوجستيات", en: "Logistics" },
    challenges: { ar: ["تتبع الشحنات", "تشغيل الأسطول", "ربحية الرحلة"], en: ["Shipment tracking", "Fleet operations", "Trip profitability"] },
    modules: { ar: ["المخزون", "الأصول", "الحسابات", "التكاملات"], en: ["Inventory", "Assets", "Finance", "Integrations"] }
  },
  {
    id: "healthcare", name: { ar: "الرعاية الصحية", en: "Healthcare" },
    challenges: { ar: ["مواعيد المرضى", "صلاحية المستلزمات", "الفوترة"], en: ["Patient appointments", "Supply expiry", "Billing"] },
    modules: { ar: ["المواعيد", "المخزون", "الحسابات", "الموارد البشرية"], en: ["Appointments", "Inventory", "Finance", "HR"] }
  },
  {
    id: "restaurants", name: { ar: "المطاعم والضيافة", en: "Restaurants & Hospitality" },
    challenges: { ar: ["سرعة الطلبات", "هدر الخامات", "تعدد الفروع"], en: ["Order speed", "Ingredient waste", "Multiple branches"] },
    modules: { ar: ["نقاط البيع", "الوصفات", "المخزون", "المشتريات"], en: ["Point of sale", "Recipes", "Inventory", "Purchasing"] }
  },
  {
    id: "optical", name: { ar: "البصريات", en: "Optical Retail" },
    challenges: { ar: ["مقاسات العملاء", "طلبات المعمل", "تنوع الأصناف"], en: ["Customer prescriptions", "Lab orders", "Large item variety"] },
    modules: { ar: ["نقاط البيع", "المخزون", "CRM", "الحسابات"], en: ["Point of sale", "Inventory", "CRM", "Finance"] }
  },
  {
    id: "legal", name: { ar: "الخدمات القانونية", en: "Legal Services" },
    challenges: { ar: ["متابعة القضايا", "المواعيد النهائية", "ساعات العمل"], en: ["Case follow-up", "Deadlines", "Billable hours"] },
    modules: { ar: ["إدارة القضايا", "المهام", "CRM", "الفوترة"], en: ["Case management", "Tasks", "CRM", "Billing"] }
  },
  {
    id: "enterprise", name: { ar: "الشركات الناشئة والكبرى", en: "Startups & Enterprises" },
    challenges: { ar: ["أنظمة متفرقة", "التوسع", "رؤية الإدارة"], en: ["Disconnected tools", "Scaling", "Management visibility"] },
    modules: { ar: ["ERP", "CRM", "التكاملات", "لوحات المتابعة"], en: ["ERP", "CRM", "Integrations", "Dashboards"] }
  }
];

export const journey: Array<{ title: Text; body: Text }> = [
  { title: { ar: "الاستكشاف", en: "Discover" }, body: { ar: "نفهم العمليات الحالية والأهداف ونحدد الأولويات.", en: "We learn your operations and goals, then agree priorities." } },
  { title: { ar: "التصميم", en: "Design" }, body: { ar: "نرسم الحل ونراجعه معك قبل بدء التنفيذ.", en: "We shape the solution and review it with you before building." } },
  { title: { ar: "التنفيذ", en: "Build" }, body: { ar: "تسليمات على مراحل يمكن تجربتها واعتمادها.", en: "Staged deliveries you can try and sign off." } },
  { title: { ar: "الإطلاق", en: "Launch" }, body: { ar: "نقل البيانات وتدريب الفريق وتشغيل تحت المتابعة.", en: "Data migration, team training and a supervised go-live." } },
  { title: { ar: "الشراكة", en: "Support" }, body: { ar: "دعم وتحسين مستمر بعد التشغيل.", en: "Ongoing support and improvement after go-live." } }
];
