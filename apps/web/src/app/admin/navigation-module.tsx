"use client";

import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Translation = { locale: "ar" | "en"; title: string; summary: string | null; body: Record<string, unknown> | null; seo_title?: string | null; seo_description?: string | null };
type PageRecord = { id: number; slug: string; status: string; publish_slug?: string | null; market_scope: string[]; translations: Translation[] };
type NavItem = { label: string; href: string };

const defaults = {
  ar: [{ label: "الرئيسية", href: "#top" }, { label: "خدماتنا", href: "#services" }, { label: "مشروعاتنا", href: "#projects" }, { label: "تواصل معنا", href: "#contact" }],
  en: [{ label: "Home", href: "#top" }, { label: "Services", href: "#services" }, { label: "Projects", href: "#projects" }, { label: "Contact", href: "#contact" }]
};

export default function NavigationModule({ permissions }: { permissions: string[] }) {
  const [page, setPage] = useState<PageRecord | null>(null);
  const [publishedPage, setPublishedPage] = useState<PageRecord | null>(null);
  const [arItems, setArItems] = useState<NavItem[]>([]);
  const [enItems, setEnItems] = useState<NavItem[]>([]);
  const [arFooter, setArFooter] = useState("");
  const [enFooter, setEnFooter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const canCreate = permissions.includes("pages.create");
  const canUpdate = permissions.includes("pages.update");

  async function requestPage(id: number): Promise<PageRecord> {
    const response = await fetch(`/api/admin/pages/${id}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل الصفحة الرئيسية."));
    return payload.data as PageRecord;
  }

  function hydrate(record: PageRecord) {
    setPage(record);
    const ar = record.translations.find((item) => item.locale === "ar");
    const en = record.translations.find((item) => item.locale === "en");
    const arBody = (ar?.body ?? {}) as Record<string, unknown>;
    const enBody = (en?.body ?? {}) as Record<string, unknown>;
    const arNav = Array.isArray(arBody.navigation) ? arBody.navigation as NavItem[] : defaults.ar;
    const enNav = Array.isArray(enBody.navigation) ? enBody.navigation as NavItem[] : defaults.en;
    setArItems(arNav.map((item) => ({ label: String(item.label ?? ""), href: String(item.href ?? "") })));
    setEnItems(enNav.map((item) => ({ label: String(item.label ?? ""), href: String(item.href ?? "") })));
    setArFooter(String(arBody.footer_text ?? ""));
    setEnFooter(String(enBody.footer_text ?? ""));
  }

  async function load() {
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/pages?q=home&per_page=100", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل الصفحة الرئيسية."));
      const records = Array.isArray(payload.data) ? payload.data as PageRecord[] : [];
      const draft = records.find((item) => item.status === "draft" && (item.slug === "home" || item.publish_slug === "home"));
      const published = records.find((item) => item.slug === "home" && item.status === "published");
      setPublishedPage(published ?? null);
      const selected = draft ?? (published ? null : records.find((item) => item.slug === "home") ?? null);
      if (selected) hydrate(await requestPage(selected.id));
      else setPage(null);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : tr("تعذر الاتصال بخدمة الصفحات."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function createDraft() {
    if (!publishedPage) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${publishedPage.id}/create-draft`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر إنشاء مسودة للقوائم."));
      hydrate(payload.data as PageRecord);
      setNotice(tr("تم إنشاء نسخة مسودة. القائمة المنشورة لم تتغير."));
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : tr("تعذر إنشاء المسودة."));
    } finally {
      setSaving(false);
    }
  }

  async function createHome() {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          slug: "home",
          type: "home",
          market_scope: ["sa", "eg"],
          translations: {
            ar: { title: "الصفحة الرئيسية", summary: "الموقع الرسمي لشركة NDS Technology.", body: { navigation: defaults.ar, footer_text: "© NDS Technology" } },
            en: { title: "Home", summary: "The official NDS Technology website.", body: { navigation: defaults.en, footer_text: "© NDS Technology" } }
          }
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر إنشاء الصفحة الرئيسية."));
      hydrate(payload.data as PageRecord);
      setNotice(tr("تم إنشاء الصفحة الرئيسية كمسودة."));
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : tr("تعذر إنشاء الصفحة."));
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!page || page.status !== "draft") return;
    setSaving(true);
    setNotice("");
    const ar = page.translations.find((item) => item.locale === "ar");
    const en = page.translations.find((item) => item.locale === "en");
    const arBody = { ...((ar?.body ?? {}) as Record<string, unknown>), navigation: arItems, footer_text: arFooter };
    const enBody = { ...((en?.body ?? {}) as Record<string, unknown>), navigation: enItems, footer_text: enFooter };
    try {
      const response = await fetch(`/api/admin/pages/${page.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          translations: {
            ar: { title: ar?.title ?? "", summary: ar?.summary ?? "", body: arBody, seo_title: ar?.seo_title ?? null, seo_description: ar?.seo_description ?? null },
            en: { title: en?.title ?? "", summary: en?.summary ?? "", body: enBody, seo_title: en?.seo_title ?? null, seo_description: en?.seo_description ?? null }
          }
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر حفظ القوائم."));
      hydrate(payload.data as PageRecord);
      setNotice(tr("تم حفظ القوائم والتذييل باللغتين وتسجيل إصدار جديد."));
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : tr("تعذر حفظ التغييرات."));
    } finally {
      setSaving(false);
    }
  }

  function updateItem(locale: "ar" | "en", index: number, field: keyof NavItem, value: string) {
    const setter = locale === "ar" ? setArItems : setEnItems;
    setter((items) => items.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function addItem(locale: "ar" | "en") {
    const setter = locale === "ar" ? setArItems : setEnItems;
    setter((items) => [...items, { label: "", href: "" }]);
  }

  function removeItem(locale: "ar" | "en", index: number) {
    const setter = locale === "ar" ? setArItems : setEnItems;
    setter((items) => items.filter((_, i) => i !== index));
  }

  if (loading) return <div className="nav-editor-empty">{tr("جارٍ تحميل إعدادات القوائم...")}</div>;

  return <section className="nav-editor">
    <header className="nav-editor-header"><div><span className="step-tag">NAVIGATION & FOOTER</span><h2>{tr("القوائم والتذييل")}</h2><p>{tr("حرّر روابط التنقل ومحتوى التذييل بالعربية والإنجليزية في الشاشة نفسها.")}</p></div><span className={page?.status === "draft" ? "draft-status" : "page-list-status"}>{page?.status === "draft" ? tr("مسودة قابلة للتحرير") : page?.status ?? tr("غير منشور")}</span></header>
    {notice && <p className="nav-editor-notice" role="status">{notice}</p>}
    {!page && publishedPage && <div className="nav-editor-empty"><p>{tr("توجد نسخة منشورة. أنشئ مسودة مستقلة لتعديل القائمة دون التأثير على الموقع الحالي.")}</p><button className="gold-button" disabled={!canCreate || saving} onClick={createDraft}>{tr("إنشاء مسودة من المنشور")}</button></div>}
    {!page && !publishedPage && <div className="nav-editor-empty"><p>{tr("لم يتم إنشاء الصفحة الرئيسية بعد.")}</p><button className="gold-button" disabled={!canCreate || saving} onClick={createHome}>{tr("إنشاء الصفحة الرئيسية")}</button></div>}
    {page && <>
      <div className="nav-editor-paired">
        <section className="nav-editor-language" dir="rtl"><h3>{tr("القائمة العربية")}</h3><p>{tr("اتجاه النص والروابط من اليمين إلى اليسار.")}</p>{arItems.map((item,index)=><div className="nav-editor-row" key={index}><input value={item.label} onChange={(e)=>updateItem("ar",index,"label",e.target.value)} placeholder={tr("اسم الرابط")}/><input dir="ltr" value={item.href} onChange={(e)=>updateItem("ar",index,"href",e.target.value)} placeholder="/sa/ar/services"/><button onClick={()=>removeItem("ar",index)} aria-label={tr("حذف الرابط")}>×</button></div>)}<button className="outline-button" onClick={()=>addItem("ar")}>{tr("＋ إضافة رابط")}</button><label className="nav-editor-footer">{tr("نص التذييل")}<textarea rows={3} value={arFooter} onChange={(e)=>setArFooter(e.target.value)}/></label></section>
        <section className="nav-editor-language" dir="ltr"><h3>English Navigation</h3><p>English labels and left-to-right URLs.</p>{enItems.map((item,index)=><div className="nav-editor-row" key={index}><input value={item.label} onChange={(e)=>updateItem("en",index,"label",e.target.value)} placeholder="Link label"/><input dir="ltr" value={item.href} onChange={(e)=>updateItem("en",index,"href",e.target.value)} placeholder="/sa/en/services"/><button onClick={()=>removeItem("en",index)} aria-label="Remove link">×</button></div>)}<button className="outline-button" onClick={()=>addItem("en")}>＋ Add link</button><label className="nav-editor-footer">Footer text<textarea rows={3} value={enFooter} onChange={(e)=>setEnFooter(e.target.value)}/></label></section>
      </div>
      <div className="nav-editor-actions"><span>{tr("الحفظ يتم في مسودة الصفحة الرئيسية. لن يظهر التعديل قبل اعتمادها ونشرها.")}</span><button className="gold-button" disabled={!canUpdate || saving || page.status !== "draft"} onClick={save}>{saving ? tr("جارٍ الحفظ...") : tr("حفظ القوائم والتذييل")}</button></div>
    </>}
  </section>;
}
