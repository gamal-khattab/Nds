"use client";

import { useEffect, useState } from "react";
import { Icon } from "./admin-icons";
import { useLeadsPolling, type Lead } from "./admin-leads-live";

/** Pops up when a request arrives while the dashboard is open. */
export default function LeadToast() {
  useLeadsPolling();
  const [items, setItems] = useState<Lead[]>([]);
  const [en, setEn] = useState(false);

  useEffect(() => {
    const onNew = (event: Event) => {
      const fresh = (event as CustomEvent<Lead[]>).detail ?? [];
      if (!fresh.length) return;
      setEn(document.querySelector(".admin-shell")?.getAttribute("lang") === "en");
      setItems((current) => [...fresh, ...current].slice(0, 3));
      fresh.forEach((lead) => window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== lead.id)), 9000));
    };
    window.addEventListener("nds-new-leads", onNew);
    return () => window.removeEventListener("nds-new-leads", onNew);
  }, []);

  if (!items.length) return null;
  return (
    <div className="lt-stack" role="status" aria-live="polite">
      {items.map((lead) => (
        <a key={lead.id} className="lt-toast" href={`/admin/leads/${lead.id}`}>
          <span className="lt-ic"><Icon name="inbox" size={18} /></span>
          <span className="lt-tx">
            <small>{en ? "New request" : "طلب جديد"}</small>
            <strong>{lead.name}</strong>
            <em>{lead.service_interest || lead.company || lead.email}</em>
          </span>
          <button type="button" className="lt-x" aria-label={en ? "Close" : "إغلاق"} onClick={(event) => { event.preventDefault(); setItems((current) => current.filter((item) => item.id !== lead.id)); }}>
            <Icon name="x" size={14} />
          </button>
        </a>
      ))}
    </div>
  );
}
