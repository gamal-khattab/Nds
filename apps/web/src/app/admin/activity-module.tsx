"use client";

import { useEffect, useState } from "react";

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
        if (!response.ok) throw new Error(payload.message ?? "تعذر تحميل سجل النشاط.");
        if (active) setItems(Array.isArray(payload.data) ? payload.data : []);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "تعذر تحميل سجل النشاط.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visible = filter === "all" ? items : items.filter((item) => item.subject_type === filter);

  return <section className="activity-module" dir="rtl">
    <header className="activity-module-head"><div><span className="step-tag">AUDIT TRAIL</span><h2>سجل النشاط الإداري</h2><p>سجل موحّد لعمليات التعديل والإضافة والحذف الناجحة داخل لوحة التحكم.</p></div><div className="activity-module-count"><strong>{items.length}</strong><span>عملية مسجلة</span></div></header>
    <div className="activity-module-toolbar"><span>تُسجّل العمليات مع المستخدم المنفذ ونوع العملية ونتيجة الاستجابة.</span><select value={filter} onChange={(e)=>setFilter(e.target.value)}><option value="all">كل الأنشطة</option><option value="pages">الصفحات</option><option value="content">المحتوى</option><option value="media">الوسائط</option><option value="users">المستخدمون</option><option value="redirects">التحويلات</option><option value="settings">الإعدادات</option></select></div>
    {loading ? <p className="activity-module-empty">جارٍ تحميل السجل...</p> : error ? <p className="activity-module-error">{error}</p> : visible.length === 0 ? <p className="activity-module-empty">لا توجد عمليات مسجلة لهذا التصنيف.</p> : <div className="activity-module-table-wrap"><table><thead><tr><th>العملية</th><th>المستخدم</th><th>النطاق</th><th>النتيجة</th><th>التاريخ والوقت</th></tr></thead><tbody>{visible.map((item)=><tr key={item.id}><td><strong>{item.description}</strong><small dir="ltr">{item.action}</small></td><td>{item.actor?.name ?? "مستخدم محذوف"}</td><td>{item.subject_type ?? "عام"}{item.subject_id ? " · #"+item.subject_id : ""}</td><td><span className="activity-result">{item.metadata?.status_code ?? "—"}</span></td><td>{new Date(item.created_at).toLocaleString("ar-EG")}</td></tr>)}</tbody></table></div>}
  </section>;
}
