"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../../admin-icons";
import { LEAD_STATUSES, parseLead, type Lead, type LeadStatus } from "../../admin-leads-live";

const T = {
  ar: {
    back: "كل الطلبات", request: "طلب", received: "وصل", loading: "جارٍ تحميل الطلب...", missing: "الطلب غير موجود أو لا تملك صلاحية عرضه", error: "تعذر تحميل الطلب",
    retry: "إعادة المحاولة", status: "حالة الطلب", readOnly: "صلاحية القراءة فقط", saved: "تم تحديث الحالة", failed: "تعذر تحديث الحالة",
    choices: "اختيارات العميل", solutions: "الحلول المطلوبة", sectors: "القطاع", sizes: "عدد الموظفين", noChoices: "لم يحدد اختيارات",
    message: "رسالة العميل", noMessage: "لا توجد رسالة", contact: "بيانات التواصل", email: "البريد", phone: "الهاتف", company: "الشركة",
    whatsapp: "واتساب", details: "تفاصيل الطلب", market: "السوق", language: "لغة الطلب", source: "المصدر", assignee: "المسؤول", consent: "الموافقة", sa: "السعودية", eg: "مصر",
    none: "—", new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل ناجح", closed: "مغلق", live: "مباشر"
  },
  en: {
    back: "All requests", request: "Request", received: "Received", loading: "Loading the request...", missing: "The request does not exist or you cannot view it", error: "Could not load the request",
    retry: "Retry", status: "Request status", readOnly: "Read-only access", saved: "Status updated", failed: "Could not update the status",
    choices: "Customer choices", solutions: "Solutions", sectors: "Sector", sizes: "Company size", noChoices: "No choices recorded",
    message: "Customer message", noMessage: "No message", contact: "Contact", email: "Email", phone: "Phone", company: "Company",
    whatsapp: "WhatsApp", details: "Request details", market: "Market", language: "Language", source: "Source", assignee: "Assigned to", consent: "Consent", sa: "Saudi Arabia", eg: "Egypt",
    none: "—", new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed", live: "Live"
  }
};

export default function LeadDetail({ id, canManage, locale }: { id: string; canManage: boolean; locale: "ar" | "en" }) {
  const t = T[locale];
  const [lead, setLead] = useState<Lead | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/leads/${id}`, { cache: "no-store" });
      if (response.status === 404 || response.status === 403) { setState("missing"); return; }
      const payload = await response.json();
      if (!response.ok) throw new Error("load");
      setLead(payload.data as Lead);
      setState("ready");
    } catch {
      setState((current) => (current === "ready" ? "ready" : "error"));
    }
  }, [id]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function setStatus(next: LeadStatus) {
    if (!lead || next === lead.status || !canManage) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status: next })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error("save");
      setLead(payload.data as Lead);
      setNotice({ ok: true, text: t.saved });
    } catch {
      setNotice({ ok: false, text: t.failed });
    } finally {
      setSaving(false);
    }
  }

  const parsed = useMemo(() => (lead ? parseLead(lead) : null), [lead]);
  const fmt = useMemo(() => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "long", timeStyle: "short" }), [locale]);
  const dir = locale === "ar" ? "rtl" : "ltr";
  const flowIndex = lead ? LEAD_STATUSES.indexOf(lead.status) : 0;

  return (
    <main className="admin-shell ld-shell" dir={dir} lang={locale}>
      <div className="ld">
        <nav className="ld-top">
          <a className="ld-back" href="/admin#leads"><Icon name="arrow" size={15} className="ld-back-ic" />{t.back}</a>
          <a className="ld-logo" href="/admin"><img src="/images/nds-logo.png" alt="NDS Technology" width="120" height="40" /></a>
        </nav>

        {state === "loading" && <div className="ld-skel"><i /><i /><i /></div>}
        {(state === "missing" || state === "error") && (
          <p className="ld-empty"><Icon name="inbox" size={26} />{state === "missing" ? t.missing : t.error}
            {state === "error" && <button type="button" onClick={() => void load()}>{t.retry}</button>}</p>
        )}

        {state === "ready" && lead && parsed && (
          <>
            <section className={`ld-hero ls-${lead.status}`}>
              <span className="ld-av">{(lead.name || "?").trim().charAt(0).toUpperCase()}</span>
              <div className="ld-id">
                <small>{t.request} #{lead.id} · <span className="ld-live"><i />{t.live}</span></small>
                <h1>{lead.name}</h1>
                <p>{[lead.company, t[lead.market]].filter(Boolean).join(" · ")} · {t.received} {fmt.format(new Date(lead.created_at))}</p>
              </div>
              <span className="ls-badge big">{t[lead.status]}</span>
            </section>

            <section className="ld-card ld-flow-card">
              <h3><Icon name="send" size={16} />{t.status}{!canManage && <em>{t.readOnly}</em>}</h3>
              <ol className="ld-flow">
                {LEAD_STATUSES.map((key, index) => (
                  <li key={key} className={`ls-${key} ${lead.status === key ? "is-on" : ""} ${index < flowIndex ? "is-done" : ""}`}>
                    <button type="button" disabled={!canManage || saving} onClick={() => void setStatus(key)}>
                      <span className="ld-node">{index < flowIndex ? <Icon name="check" size={16} /> : index + 1}</span>
                      <b>{t[key]}</b>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            <div className="ld-grid">
              <div className="ld-col">
                <section className="ld-card">
                  <h3><Icon name="layers" size={16} />{t.choices}</h3>
                  {([["solutions", parsed.solutions], ["sectors", parsed.sectors], ["sizes", parsed.sizes]] as const).map(([key, list]) => (
                    <div className="ld-group" key={key}>
                      <small>{t[key]}</small>
                      {list.length ? <div className="ld-chips">{list.map((item) => <span key={item}>{item}</span>)}</div> : <p className="ld-dim">{t.noChoices}</p>}
                    </div>
                  ))}
                </section>
                <section className="ld-card">
                  <h3><Icon name="news" size={16} />{t.message}</h3>
                  {parsed.body ? <p className="ld-msg">{parsed.body}</p> : <p className="ld-dim">{t.noMessage}</p>}
                </section>
              </div>

              <div className="ld-col">
                <section className="ld-card">
                  <h3><Icon name="user" size={16} />{t.contact}</h3>
                  <ul className="ld-contact">
                    <li><Icon name="send" size={15} /><small>{t.email}</small><a href={`mailto:${lead.email}`} dir="ltr">{lead.email}</a></li>
                    {lead.phone && <li><Icon name="clock" size={15} /><small>{t.phone}</small><a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`} dir="ltr">{lead.phone}</a></li>}
                    {lead.phone && <li><Icon name="external" size={15} /><small>{t.whatsapp}</small><a href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" dir="ltr">{lead.phone}</a></li>}
                    {lead.company && <li><Icon name="building" size={15} /><small>{t.company}</small><span>{lead.company}</span></li>}
                  </ul>
                </section>
                <section className="ld-card">
                  <h3><Icon name="globe" size={16} />{t.details}</h3>
                  <dl className="ld-meta">
                    <div><dt>{t.market}</dt><dd>{t[lead.market]}</dd></div>
                    <div><dt>{t.language}</dt><dd>{lead.locale.toUpperCase()}</dd></div>
                    <div><dt>{t.source}</dt><dd>{lead.source || t.none}</dd></div>
                    <div><dt>{t.assignee}</dt><dd>{lead.assignee?.name ?? t.none}</dd></div>
                    <div><dt>{t.consent}</dt><dd>{lead.consent_at ? fmt.format(new Date(lead.consent_at)) : t.none}</dd></div>
                  </dl>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
      {notice && <div className={`ld-toast ${notice.ok ? "ok" : "bad"}`} role="status">{notice.text}</div>}
    </main>
  );
}
