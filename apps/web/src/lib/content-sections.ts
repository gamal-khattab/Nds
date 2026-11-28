export type SectionKind = "service" | "industry" | "project" | "article";

/** Optional parts of a content page, stored next to the main text in each translation body. */
export interface ContentSection {
  key: string;
  type: "text" | "list" | "steps";
  ar: string;
  en: string;
}

export const contentSections: Record<SectionKind, ContentSection[]> = {
  service: [
    { key: "features", type: "list", ar: "ما تشمله الخدمة", en: "What is included" },
    { key: "use_cases", type: "list", ar: "حالات الاستخدام", en: "Use cases" },
    { key: "technologies", type: "list", ar: "التقنيات المستخدمة", en: "Technologies" }
  ],
  industry: [
    { key: "challenges", type: "list", ar: "تحديات القطاع", en: "Sector challenges" },
    { key: "solution", type: "text", ar: "كيف تعالجها NDS", en: "How NDS addresses them" },
    { key: "modules", type: "list", ar: "الأنظمة والوحدات المناسبة", en: "Relevant systems and modules" },
    { key: "scenario", type: "steps", ar: "سيناريو تشغيلي", en: "Operating scenario" }
  ],
  project: [
    { key: "client", type: "text", ar: "العميل", en: "Client" },
    { key: "challenge", type: "text", ar: "المشكلة قبل التنفيذ", en: "The challenge" },
    { key: "solution", type: "text", ar: "الحل المنفذ", en: "The solution" },
    { key: "technologies", type: "list", ar: "التقنيات المستخدمة", en: "Technologies" },
    { key: "phases", type: "steps", ar: "مراحل التنفيذ", en: "Delivery phases" },
    { key: "results", type: "list", ar: "النتائج", en: "Results" },
    { key: "testimonial", type: "text", ar: "شهادة العميل", en: "Client testimonial" }
  ],
  article: []
};

export function sectionText(body: Record<string, unknown> | null | undefined, key: string): string {
  const value = body?.[key];
  return typeof value === "string" ? value.trim() : "";
}

/** One list item per line. */
export function sectionLines(text: string): string[] {
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}
