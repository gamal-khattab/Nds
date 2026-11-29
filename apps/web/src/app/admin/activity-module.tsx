"use client";

import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Activity = {
  id: number;
  action: string;
  subject_type: string | null;
  subject_id: string | null;
  description: string;
  metadata: { status_code?: number; parameters?: Record<string, unknown> } | null;
  created_at: string;
  actor?: { id: number; name: string; email: string } | null;
};

export default function ActivityModule() {
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const response = await fetch("/api/admin/activity?per_page=100", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل سجل النشاط."));
        if (active) setItems(Array.isArray(payload.data) ? payload.data : []);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : tr("تعذر تحميل سجل النشاط."));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visible = filter === "all" ? items : items.filter((item) => item.subject_type === filter);

  return <section className="activity-module">
    <header className="activity-module-head"><div><span className="step-tag">AUDIT TRAIL</span><h2>{tr("سجل النشاط الإداري")}</h2><p>{tr("سجل موحّد لعمليات التعديل والإضافة والحذف الناجحة داخل لوحة التحكم.")}</p></div><div className="activity-module-count"><strong>{items.length}</strong><span>{tr("عملية مسجلة")}</span></div></header>
    <div className="activity-module-toolbar"><span>{tr("تُسجّل العمليات مع المستخدم المنفذ ونوع العملية ونتيجة الاستجابة.")}</span><select value={filter} onChange={(e)=>setFilter(e.target.value)}><option value="all">{tr("كل الأنشطة")}</option><option value="pages">{tr("الصفحات")}</option><option value="content">{tr("المحتوى")}</option><option value="media">{tr("الوسائط")}</option><option value="users">{tr("المستخدمون")}</option><option value="redirects">{tr("التحويلات")}</option><option value="settings">{tr("الإعدادات")}</option></select></div>
    {loading ? <p className="activity-module-empty">{tr("جارٍ تحميل السجل...")}</p> : error ? <p className="activity-module-error">{error}</p> : visible.length === 0 ? <p className="activity-module-empty">{tr("لا توجد عمليات مسجلة لهذا التصنيف.")}</p> : <div className="activity-module-table-wrap"><table><thead><tr><th>{tr("العملية")}</th><th>{tr("المستخدم")}</th><th>{tr("النطاق")}</th><th>{tr("النتيجة")}</th><th>{tr("التاريخ والوقت")}</th></tr></thead><tbody>{visible.map((item)=><tr key={item.id}><td><strong>{item.description}</strong><small dir="ltr">{item.action}</small></td><td>{item.actor?.name ?? tr("مستخدم محذوف")}</td><td>{item.subject_type ?? tr("عام")}{item.subject_id ? " · #"+item.subject_id : ""}</td><td><span className="activity-result">{item.metadata?.status_code ?? "—"}</span></td><td>{new Date(item.created_at).toLocaleString("ar-EG")}</td></tr>)}</tbody></table></div>}
  </section>;
}
