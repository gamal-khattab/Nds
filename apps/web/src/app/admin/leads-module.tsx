"use client";

import { useEffect, useState } from "react";
import { tr } from "./admin-tr";

type Lead = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  market: "sa" | "eg";
  locale: "ar" | "en";
  service_interest?: string | null;
  message: string;
  status: "new" | "contacted" | "qualified" | "converted" | "closed";
  created_at: string;
  assignee?: { id: number; name: string; email: string } | null;
};

const statusLabels: Record<Lead["status"], string> = {
  get new() { return tr("جديد"); },
  get contacted() { return tr("تم التواصل"); },
  get qualified() { return tr("مؤهل"); },
  get converted() { return tr("تحويل ناجح"); },
  get closed() { return tr("مغلق"); }
};

export default function LeadsModule({ canManage }: { canManage: boolean }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [market, setMarket] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ per_page: "50" });
      if (market) query.set("market", market);
      if (status) query.set("status", status);
      if (search.trim()) query.set("q", search.trim());

      try {
        const response = await fetch(`/api/admin/leads?${query.toString()}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل طلبات التواصل."));
        if (active) setLeads(Array.isArray(payload.data) ? payload.data : []);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : tr("تعذر تحميل طلبات التواصل."));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [market, status, search]);

  async function updateStatus(leadId: number, nextStatus: Lead["status"]) {
    setSavingId(leadId);
    setError("");
    try {
      const response = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحديث حالة الطلب."));
      setLeads((current) => current.map((lead) => lead.id === leadId ? payload.data : lead));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr("تعذر تحديث حالة الطلب."));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="leads-module">
      <div className="leads-toolbar">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tr("ابحث بالاسم أو البريد أو الشركة")} aria-label={tr("البحث في العملاء المحتملين")} />
        <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label={tr("فلترة السوق")}>
          <option value="">{tr("كل الأسواق")}</option><option value="sa">{tr("السعودية")}</option><option value="eg">{tr("مصر")}</option>
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={tr("فلترة الحالة")}>
          <option value="">{tr("كل الحالات")}</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {error && <p className="leads-error" role="alert">{error}</p>}
      {loading ? <p className="leads-empty">{tr("جارٍ تحميل الطلبات...")}</p> : leads.length === 0 ? <p className="leads-empty">{tr("لا توجد طلبات مطابقة للفلاتر الحالية.")}</p> : (
        <div className="leads-table-wrap">
          <table className="leads-table">
            <thead><tr><th>{tr("جهة التواصل")}</th><th>{tr("السوق")}</th><th>{tr("الخدمة")}</th><th>{tr("الرسالة")}</th><th>{tr("تاريخ الاستلام")}</th><th>{tr("الحالة")}</th></tr></thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td><strong>{lead.name}</strong><small>{lead.email}</small>{lead.company && <small>{lead.company}</small>}{lead.phone && <small dir="ltr">{lead.phone}</small>}</td>
                  <td>{lead.market.toUpperCase()} · {lead.locale.toUpperCase()}</td>
                  <td>{lead.service_interest || "—"}</td>
                  <td className="lead-message">{lead.message}</td>
                  <td>{new Date(lead.created_at).toLocaleDateString(lead.locale === "ar" ? "ar-EG" : "en-GB")}</td>
                  <td><select value={lead.status} disabled={!canManage || savingId === lead.id} onChange={(event) => updateStatus(lead.id, event.target.value as Lead["status"])} aria-label={tr("حالة الطلب {x}").replace("{x}", String(lead.id))}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="leads-footnote">{canManage ? tr("تغييرات الحالة تُحفظ مباشرة في قاعدة البيانات.") : tr("صلاحية القراءة فقط — لا يمكنك تعديل حالة الطلبات.")}</p>
    </section>
  );
}
