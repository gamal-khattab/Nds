export type AdminLocale = "ar" | "en";

type Dict = {
  nav: Record<string, string>;
  groups: Record<string, string>;
  desc: Record<string, string>;
  ui: Record<string, string>;
};

const ar: Dict = {
  nav: {
    overview: "نظرة عامة", pages: "صفحات الموقع", navigation: "القوائم والتذييل", services: "الخدمات والحلول",
    industries: "القطاعات", projects: "المشروعات ودراسات الحالة", news: "الأخبار والمقالات", media: "مكتبة الوسائط",
    leads: "النماذج والعملاء المحتملون", seo: "SEO والتحويلات", markets: "الأسواق واللغات",
    users: "المستخدمون والصلاحيات", publishing: "النشر والإصدارات", activity: "سجل النشاط", security: "أمان الحساب"
  },
  groups: {
    "مساحة العمل": "مساحة العمل", "إدارة المحتوى": "إدارة المحتوى",
    "التسويق والنمو": "التسويق والنمو", "إعدادات النظام": "إعدادات النظام"
  },
  desc: {
    overview: "تابع أداء الموقع والمحتوى والنشر من مساحة عمل واحدة.",
    pages: "أنشئ صفحات الموقع وحرّر المحتوى العربي والإنجليزي في شاشة واحدة.",
    navigation: "تحكم في روابط الهيدر والقوائم والتذييل وعبارات الدعوة للإجراء.",
    services: "أدر الخدمات والحلول والمنتجات الرقمية المعروضة على الموقع.",
    industries: "نظّم القطاعات والصناعات التي تخدمها NDS Technology.",
    projects: "اعرض المشروعات ودراسات الحالة والنتائج المعتمدة.",
    news: "أدر الأخبار والمقالات والإعلانات والتصنيفات.",
    media: "نظّم الصور والملفات والبيانات البديلة وحقوق الاستخدام.",
    leads: "راجع رسائل التواصل وطلبات الخدمات والعملاء المحتملون.",
    seo: "تحكم في بيانات محركات البحث والروابط والتحويلات.",
    markets: "أدر إعدادات السعودية ومصر واللغات المتاحة لكل سوق.",
    users: "أدر حسابات الفريق والأدوار ونطاقات الوصول.",
    publishing: "تابع دورة المراجعة والنشر والمواعيد والإصدارات السابقة.",
    activity: "راجع سجل الإجراءات والتعديلات التي تمت على الموقع.",
    security: "فعّل التحقق بخطوتين لحماية حسابك."
  },
  ui: {
    closeMenu: "إغلاق القائمة", openMenu: "فتح القائمة", mainSite: "الموقع الرئيسي", marketsLine: "السعودية · مصر",
    search: "ابحث في لوحة التحكم", searchMenu: "ابحث في القائمة", mainMenu: "القائمة الرئيسية",
    noResults: "لا توجد نتائج مطابقة.", authorized: "حساب مصرّح", controlPanel: "لوحة التحكم",
    verifiedSession: "جلسة موثقة", openSite: "فتح الموقع", signOut: "تسجيل الخروج",
    previewSite: "معاينة الموقع", close: "إغلاق", switchLang: "English"
  }
};

const en: Dict = {
  nav: {
    overview: "Overview", pages: "Site pages", navigation: "Menus & footer", services: "Services & solutions",
    industries: "Industries", projects: "Projects & case studies", news: "News & articles", media: "Media library",
    leads: "Forms & leads", seo: "SEO & redirects", markets: "Markets & languages",
    users: "Users & permissions", publishing: "Publishing & versions", activity: "Activity log", security: "Account security"
  },
  groups: {
    "مساحة العمل": "Workspace", "إدارة المحتوى": "Content management",
    "التسويق والنمو": "Marketing & growth", "إعدادات النظام": "System settings"
  },
  desc: {
    overview: "Track site performance, content and publishing from one workspace.",
    pages: "Create site pages and edit Arabic and English content on one screen.",
    navigation: "Control header links, menus, the footer and calls to action.",
    services: "Manage the services, solutions and digital products shown on the site.",
    industries: "Organize the industries and sectors NDS Technology serves.",
    projects: "Showcase approved projects, case studies and results.",
    news: "Manage news, articles, announcements and categories.",
    media: "Organize images, files, alt text and usage rights.",
    leads: "Review contact messages, service requests and leads.",
    seo: "Control search engine data, URLs and redirects.",
    markets: "Manage Saudi Arabia and Egypt settings and the languages for each market.",
    users: "Manage team accounts, roles and access scopes.",
    publishing: "Follow the review and publishing cycle, schedules and previous versions.",
    activity: "Review the actions and edits made on the site.",
    security: "Turn on two-step verification to protect your account."
  },
  ui: {
    closeMenu: "Close menu", openMenu: "Open menu", mainSite: "Main site", marketsLine: "Saudi Arabia · Egypt",
    search: "Search the control center", searchMenu: "Search the menu", mainMenu: "Main menu",
    noResults: "No matching results.", authorized: "Authorized account", controlPanel: "Control panel",
    verifiedSession: "Verified session", openSite: "Open site", signOut: "Sign out",
    previewSite: "Preview site", close: "Close", switchLang: "العربية"
  }
};

export const adminText: Record<AdminLocale, Dict> = { ar, en };
