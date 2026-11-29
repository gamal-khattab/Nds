"use client";

import { useEffect, useState } from "react";
import { Icon } from "./admin-icons";
import { LEAD_STATUSES, parseLead, patchLead, useLeads, type Lead, type LeadStatus } from "./admin-leads-live";

const T = {
  ar: {
    back: "كل الطلبات", requests: "الطلبات", live: "مباشر", newer: "الأحدث", older: "الأقدم", copyLink: "نسخ الرابط", copied: "تم النسخ",
    missing: "الطلب غير موجود أو لا تملك صلاحية عرضه", status: "مسار الطلب", readOnly: "صلاحية القراءة فقط", saved: "تم تحديث الحالة", failed: "تعذر تحديث الحالة",
    choices: "اختيارات العميل", solutions: "الحلول المطلوبة", sectors: "القطاع", sizes: "حجم الشركة", noChoices: "لم يحدد اختيارات",
    message: "رسالة العميل", noMessage: "لا توجد رسالة", contact: "بيانات التواصل", email: "البريد الإلكتروني", phone: "الهاتف", whatsapp: "واتساب", company: "الشركة", call: "اتصال",
    details: "تفاصيل الطلب", market: "السوق", language: "اللغة", source: "المصدر", assignee: "المسؤول", consent: "تاريخ الموافقة", received: "وصل", sa: "السعودية", eg: "مصر", none: "—",
    new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل ناجح", closed: "مغلق"
  },
  en: {
    back: "All requests", requests: "Requests", live: "Live", newer: "Newer", older: "Older", copyLink: "Copy link", copied: "Copied",
    missing: "The request does not exist or you cannot view it", status: "Request flow", readOnly: "Read-only access", saved: "Status updated", failed: "Could not update the status",
    choices: "Customer choices", solutions: "Solutions", sectors: "Sector", sizes: "Company size", noChoices: "No choices recorded",
    message: "Customer message", noMessage: "No message", contact: "Contact", email: "Email", phone: "Phone", whatsapp: "WhatsApp", company: "Company", call: "Call",
    details: "Request details", market: "Market", language: "Language", source: "Source", assignee: "Assigned to", consent: "Consent date", received: "Received", sa: "Saudi Arabia", eg: "Egypt", none: "—",
    new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed"
  }
};

function ago(iso: string, locale: "ar" | "en"): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(diff)) return "";
  const f = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 3600000) return f.format(Math.round(diff / 60000), "minute");
  if (abs < 86400000) return f.format(Math.round(diff / 3600000), "hour");
  return f.format(Math.round(diff / 86400000), "day");
}

export default function LeadView({ id, canManage, locale, onBack, onOpen }: {
  id: number; canManage: boolean; locale: "ar" | "en"; onBack: () => void; onOpen: (id: number) => void;
}) {
  const t = T[locale];
  const { leads, loaded } = useLeads();
  const fromList = leads.find((row) => row.id === id) ?? null;
  const [fetched, setFetched] = useState<Lead | null>(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => { setFetched(null); setMissing(false); }, [id]);

  useEffect(() => {
    if (!loaded || fromList) return;
    let alive = true;
    fetch(`/api/admin/leads/${id}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("load");
        const payload = await response.json();
        if (alive) setFetched(payload.data as Lead);
      })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [id, loaded, fromList]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "Escape" && !(target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) onBack();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onBack]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const lead = fromList ?? fetched;
  const parsed = lead ? parseLead(lead) : null;
  const index = leads.findIndex((row) => row.id === id);
  const newer = index > 0 ? leads[index - 1] : null;
  const older = index >= 0 && index < leads.length - 1 ? leads[index + 1] : null;
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "long", timeStyle: "short" });
  const flowIndex = lead ? LEAD_STATUSES.indexOf(lead.status) : 0;

  function copy(key: string, value: string) {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1600);
    }).catch(() => undefined);
  }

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
      patchLead(payload.data as Lead);
      setFetched(payload.data as Lead);
      setNotice({ ok: true, text: t.saved });
    } catch {
      setNotice({ ok: false, text: t.failed });
    } finally {
      setSaving(false);
    }
  }

  const contactRows = lead ? [
    { k: "email", icon: "mail", label: t.email, value: lead.email, href: `mailto:${lead.email}` },
    ...(lead.phone ? [
      { k: "phone", icon: "phone", label: t.phone, value: lead.phone, href: `tel:${lead.phone.replace(/[^+\d]/g, "")}` },
      { k: "wa", icon: "chat", label: t.whatsapp, value: lead.phone, href: `https://wa.me/${lead.phone.replace(/\D/g, "")}` }
    ] : []),
    ...(lead.company ? [{ k: "company", icon: "building", label: t.company, value: lead.company, href: "" }] : [])
  ] : [];

  return (
    <div className="lv">
      <div className="lv-bar">
        <button type="button" className="lv-back" onClick={onBack}><Icon name="arrow" size={15} />{t.back}</button>
        <span className="lv-crumb">{t.requests} / <b>#{id}</b></span>
        <span className="lv-live"><i />{t.live}</span>
        <div className="lv-nav">
          <button type="button" disabled={!newer} onClick={() => newer && onOpen(newer.id)} aria-label={t.newer} title={t.newer}><Icon name="chevl" size={16} /></button>
          <span dir="ltr">{index >= 0 ? `${index + 1} / ${leads.length}` : "—"}</span>
          <button type="button" disabled={!older} onClick={() => older && onOpen(older.id)} aria-label={t.older} title={t.older}><Icon name="chevr" size={16} /></button>
        </div>
        <button type="button" className="lv-copylink" onClick={() => copy("link", `${window.location.origin}/admin#leads/${id}`)}>
          <Icon name={copied === "link" ? "check" : "link"} size={15} />{copied === "link" ? t.copied : t.copyLink}
        </button>
      </div>

      {!lead && (missing
        ? <p className="lv-empty"><Icon name="inbox" size={26} />{t.missing}</p>
        : <div className="lv-skel"><i /><i /><i /></div>)}

      {lead && parsed && (
        <>
          <section className={`lv-hero ls-${lead.status}`}>
            <span className="lv-av">{(lead.name || "?").trim().charAt(0).toUpperCase()}</span>
            <div className="lv-id">
              <div className="lv-tags">
                <span>#{lead.id}</span>
                <span><Icon name="globe" size={12} />{t[lead.market]}</span>
                <span dir="ltr">{lead.locale.toUpperCase()}</span>
              </div>
              <h1>{lead.name}</h1>
              <p>
                <span><Icon name="building" size={14} />{lead.company || t.none}</span>
                <span><Icon name="clock" size={14} />{t.received} {fmt.format(new Date(lead.created_at))}</span>
              </p>
            </div>
            <div className="lv-side">
              <span className="ls-badge big">{t[lead.status]}</span>
              <div className="lv-acts">
                <a className="lv-act" href={`mailto:${lead.email}`}><Icon name="mail" size={15} />{t.email}</a>
                {lead.phone && <a className="lv-act" href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`}><Icon name="phone" size={15} />{t.call}</a>}
                {lead.phone && <a className="lv-act gold" href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><Icon name="chat" size={15} />{t.whatsapp}</a>}
              </div>
            </div>
          </section>

          <div className="lv-stats">
            {[
              { icon: "layers", tone: "blue", label: t.solutions, value: String(parsed.solutions.length) },
              { icon: "building", tone: "violet", label: t.sectors, value: String(parsed.sectors.length) },
              { icon: "users", tone: "amber", label: t.sizes, value: parsed.sizes.join(" · ") || t.none },
              { icon: "clock", tone: "teal", label: t.received, value: ago(lead.created_at, locale) }
            ].map((item) => (
              <div className={`lv-stat tone-${item.tone}`} key={item.label}>
                <span className="ov-chip"><Icon name={item.icon} size={17} /></span>
                <span><small>{item.label}</small><b>{item.value}</b></span>
              </div>
            ))}
          </div>

          <section className="lv-card lv-flowcard">
            <h3><Icon name="send" size={16} />{t.status}{!canManage && <em>{t.readOnly}</em>}</h3>
            <ol className="lv-flow">
              {LEAD_STATUSES.map((key, i) => (
                <li key={key} className={`ls-${key} ${lead.status === key ? "is-on" : ""} ${i < flowIndex ? "is-done" : ""}`}>
                  <button type="button" disabled={!canManage || saving} onClick={() => void setStatus(key)}>
                    <span className="lv-node">{i < flowIndex ? <Icon name="check" size={16} /> : i + 1}</span>
                    <b>{t[key]}</b>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <div className="lv-grid">
            <div className="lv-col">
              <section className="lv-card">
                <h3><Icon name="sparkles" size={16} />{t.choices}</h3>
                {([["solutions", "layers", parsed.solutions], ["sectors", "building", parsed.sectors], ["sizes", "users", parsed.sizes]] as const).map(([key, icon, list]) => (
                  <div className="lv-group" key={key}>
                    <div className="lv-gh"><span><Icon name={icon} size={14} /></span><b>{t[key]}</b><em>{list.length}</em></div>
                    {list.length
                      ? <div className="lv-chips">{list.map((item) => <span key={item}><Icon name="check" size={12} />{item}</span>)}</div>
                      : <p className="lv-dim">{t.noChoices}</p>}
                  </div>
                ))}
              </section>

              <section className="lv-card">
                <h3><Icon name="news" size={16} />{t.message}
                  {parsed.body && <button type="button" className="lv-mini" onClick={() => copy("msg", parsed.body)}><Icon name={copied === "msg" ? "check" : "copy"} size={13} />{copied === "msg" ? t.copied : ""}</button>}
                </h3>
                {parsed.body ? <blockquote className="lv-msg">{parsed.body}</blockquote> : <p className="lv-dim">{t.noMessage}</p>}
              </section>
            </div>

            <div className="lv-col">
              <section className="lv-card">
                <h3><Icon name="user" size={16} />{t.contact}</h3>
                <ul className="lv-contact">
                  {contactRows.map((row) => (
                    <li key={row.k}>
                      <span className="lv-ci"><Icon name={row.icon} size={15} /></span>
                      <span className="lv-cv"><small>{row.label}</small>
                        {row.href ? <a href={row.href} dir="ltr" target={row.k === "wa" ? "_blank" : undefined} rel="noreferrer">{row.value}</a> : <strong>{row.value}</strong>}
                      </span>
                      <button type="button" className="lv-mini" onClick={() => copy(row.k, row.value)} aria-label={t.copyLink}><Icon name={copied === row.k ? "check" : "copy"} size={13} /></button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="lv-card">
                <h3><Icon name="globe" size={16} />{t.details}</h3>
                <dl className="lv-meta">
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
      {notice && <div className={`lv-toast ${notice.ok ? "ok" : "bad"}`} role="status">{notice.text}</div>}
    </div>
  );
}
