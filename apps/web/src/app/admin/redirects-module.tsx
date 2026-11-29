"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Redirect = { id: number; source_path: string; destination: string; status_code: number; is_active: boolean; created_at: string };

export default function RedirectsModule({ permissions }: { permissions: string[] }) {
  const [items, setItems] = useState<Redirect[]>([]);
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [statusCode, setStatusCode] = useState<"301" | "302">("301");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const canManage = permissions.includes("seo.manage");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/redirects?per_page=100", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل التحويلات."));
      setItems(Array.isArray(payload.data) ? payload.data : []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل التحويلات."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ source_path: source, destination, status_code: Number(statusCode), is_active: true })
      });
      const payload = await response.json();
      if (!response.ok) {
        const errors = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(errors ?? tr("تعذر إنشاء التحويل."));
      }
      setSource(""); setDestination(""); setStatusCode("301");
      setNotice(tr("تم حفظ قاعدة التحويل. ستُطبّق على المسار عند الطلب التالي."));
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر إنشاء التحويل."));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item: Redirect) {
    const response = await fetch("/api/admin/redirects/" + item.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ is_active: !item.is_active })
    });
    const payload = await response.json();
    if (!response.ok) {
      setNotice(payload.message ?? tr("تعذر تحديث حالة التحويل."));
      return;
    }
    await load();
  }

  async function remove(item: Redirect) {
    if (!window.confirm(tr("حذف قاعدة التحويل نهائيًا؟"))) return;
    const response = await fetch("/api/admin/redirects/" + item.id, { method: "DELETE" });
    const payload = await response.json();
    if (!response.ok) {
      setNotice(payload.message ?? tr("تعذر حذف التحويل."));
      return;
    }
    setNotice(tr("تم حذف قاعدة التحويل."));
    await load();
  }

  const filtered = items.filter((item) => (item.source_path + " " + item.destination).toLowerCase().includes(query.toLowerCase()));

  return <section className="redirects-module">
    <header className="redirects-header"><div><span className="step-tag">SEO & URL MANAGEMENT</span><h2>{tr("تحسين محركات البحث والتحويلات")}</h2><p>{tr("إدارة التحويلات الدائمة والمؤقتة دون تعديل الكود أو ملفات الخادم.")}</p></div><div className="redirects-counter"><strong>{items.length}</strong><span>{tr("قاعدة تحويل")}</span></div></header>
    {notice && <p className="redirects-notice" role="status">{notice}</p>}
    {canManage && <form className="redirects-form" onSubmit={create}>
      <div><h3>{tr("إضافة تحويل جديد")}</h3><p>{tr("استخدم مسارًا داخليًا للمصدر ووجهة داخلية أو رابط HTTPS موثوق.")}</p></div>
      <div className="redirects-fields">
        <label>{tr("المسار القديم")}<input dir="ltr" value={source} onChange={(e)=>setSource(e.target.value)} placeholder="/sa/ar/old-page" required /></label>
        <label>{tr("الوجهة الجديدة")}<input dir="ltr" value={destination} onChange={(e)=>setDestination(e.target.value)} placeholder="/sa/ar/new-page" required /></label>
        <label>{tr("نوع التحويل")}<select value={statusCode} onChange={(e)=>setStatusCode(e.target.value as "301" | "302")}><option value="301">{tr("301 — دائم")}</option><option value="302">{tr("302 — مؤقت")}</option></select></label>
      </div>
      <button className="gold-button" disabled={saving}>{saving ? tr("جارٍ الحفظ...") : tr("حفظ قاعدة التحويل")}</button>
    </form>}
    <div className="redirects-list">
      <div className="redirects-list-head"><div><h3>{tr("قواعد التحويل")}</h3><p>{tr("تُنفّذ قبل عرض الصفحة العامة.")}</p></div><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={tr("بحث في المسارات...")} /></div>
      {loading ? <p className="redirects-empty">{tr("جارٍ تحميل القواعد...")}</p> : filtered.length === 0 ? <p className="redirects-empty">{tr("لا توجد قواعد تحويل.")}</p> : <div className="redirects-table-wrap"><table><thead><tr><th>{tr("المسار القديم")}</th><th>{tr("الوجهة")}</th><th>{tr("النوع")}</th><th>{tr("الحالة")}</th>{canManage && <th>{tr("إجراءات")}</th>}</tr></thead><tbody>{filtered.map((item)=><tr key={item.id}><td dir="ltr">{item.source_path}</td><td dir="ltr">{item.destination}</td><td><span className="redirect-code">{item.status_code}</span></td><td><span className={item.is_active ? "redirect-active" : "redirect-inactive"}>{item.is_active ? tr("نشط") : tr("متوقف")}</span></td>{canManage && <td><button className="redirect-action" onClick={()=>void toggle(item)}>{item.is_active ? tr("إيقاف") : tr("تفعيل")}</button><button className="redirect-delete" onClick={()=>void remove(item)}>{tr("حذف")}</button></td>}</tr>)}</tbody></table></div>}
    </div>
  </section>;
}
