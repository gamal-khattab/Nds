"use client";

import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Market = "sa" | "eg";
type Locale = "ar" | "en";
type Settings = {
  brand_name: string;
  tagline: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  whatsapp_url: string;
  linkedin_url: string;
  instagram_url: string;
};

const emptySettings: Settings = {
  brand_name: "",
  tagline: "",
  contact_email: "",
  contact_phone: "",
  address: "",
  whatsapp_url: "",
  linkedin_url: "",
  instagram_url: ""
};

export default function MarketSettingsModule({ permissions }: { permissions: string[] }) {
  const [market, setMarket] = useState<Market>("sa");
  const [locale, setLocale] = useState<Locale>("ar");
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const canManage = permissions.includes("settings.manage");

  async function load() {
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/settings?market=${market}&locale=${locale}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل إعدادات السوق."));
      setSettings({ ...emptySettings, ...(payload.data?.settings ?? {}) });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل الإعدادات."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [market, locale]);

  function update(field: keyof Settings, value: string) {
    setSettings((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ market, locale, settings })
      });
      const payload = await response.json();
      if (!response.ok) {
        const errors = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(errors ?? tr("تعذر حفظ الإعدادات."));
      }
      setNotice(tr("تم حفظ إعدادات السوق واللغة بنجاح."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر حفظ الإعدادات."));
    } finally {
      setSaving(false);
    }
  }

  return <section className="market-settings">
    <header className="market-settings-head"><div><span className="step-tag">MARKET CONFIGURATION</span><h2>{tr("الأسواق واللغات")}</h2><p>{tr("إعداد هوية الشركة وبيانات التواصل بشكل مستقل لكل سوق ولكل لغة.")}</p></div><span className="market-settings-status">{tr("إعدادات مستقلة")}</span></header>
    <div className="market-settings-selectors">
      <label>{tr("السوق")}<select value={market} onChange={(e)=>setMarket(e.target.value as Market)}><option value="sa">{tr("السعودية — Saudi Arabia")}</option><option value="eg">{tr("مصر — Egypt")}</option></select></label>
      <label>{tr("لغة المحتوى")}<select value={locale} onChange={(e)=>setLocale(e.target.value as Locale)}><option value="ar">{tr("العربية — RTL")}</option><option value="en">English — LTR</option></select></label>
    </div>
    {notice && <p className="market-settings-notice" role="status">{notice}</p>}
    {loading ? <p className="market-settings-empty">{tr("جارٍ تحميل الإعدادات...")}</p> : <div className="market-settings-card">
      <div className="market-settings-grid">
        <label>{tr("اسم العلامة التجارية")}<input value={settings.brand_name} onChange={(e)=>update("brand_name",e.target.value)} /></label>
        <label>{tr("الشعار النصي / Tagline")}<input value={settings.tagline} onChange={(e)=>update("tagline",e.target.value)} /></label>
        <label>{tr("البريد الإلكتروني")}<input type="email" dir="ltr" value={settings.contact_email} onChange={(e)=>update("contact_email",e.target.value)} /></label>
        <label>{tr("رقم التواصل")}<input dir="ltr" value={settings.contact_phone} onChange={(e)=>update("contact_phone",e.target.value)} /></label>
        <label className="market-settings-wide">{tr("العنوان")}<input value={settings.address} onChange={(e)=>update("address",e.target.value)} /></label>
        <label>{tr("رابط WhatsApp")}<input dir="ltr" type="url" value={settings.whatsapp_url} onChange={(e)=>update("whatsapp_url",e.target.value)} /></label>
        <label>LinkedIn URL<input dir="ltr" type="url" value={settings.linkedin_url} onChange={(e)=>update("linkedin_url",e.target.value)} /></label>
        <label>Instagram URL<input dir="ltr" type="url" value={settings.instagram_url} onChange={(e)=>update("instagram_url",e.target.value)} /></label>
      </div>
      <div className="market-settings-footer"><span>{tr("المحدد حاليًا:")} {market.toUpperCase()} / {locale.toUpperCase()}</span><button className="gold-button" onClick={save} disabled={!canManage || saving}>{saving ? tr("جارٍ الحفظ...") : tr("حفظ إعدادات السوق")}</button></div>
      {!canManage && <small className="market-settings-hint">{tr("تحتاج إلى صلاحية settings.manage لتعديل هذه البيانات.")}</small>}
    </div>}
  </section>;
}
