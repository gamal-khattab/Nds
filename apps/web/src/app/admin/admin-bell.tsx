"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./admin-icons";
import { loadOverview, type OverviewData } from "./admin-data";
import { useAdminLocale } from "./admin-locale";

const text = {
  ar: { title: "التنبيهات", review: "بانتظار المراجعة", leads: "طلبات جديدة", queue: "مجدول للنشر", clear: "لا شيء يحتاج انتباهك" },
  en: { title: "Alerts", review: "Awaiting review", leads: "New requests", queue: "Scheduled", clear: "Nothing needs attention" }
};

export default function AdminBell({ onNavigate }: { onNavigate: (key: string) => void }) {
  const locale = useAdminLocale();
  const t = text[locale];
  const [data, setData] = useState<OverviewData | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const run = () => { loadOverview().then((value) => { if (alive) setData(value); }).catch(() => undefined); };
    run();
    const id = window.setInterval(run, 30000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const rows = [
    { id: "review", icon: "clock", n: data?.pending_review ?? 0, label: t.review, target: "publishing", tone: "amber" },
    { id: "leads", icon: "inbox", n: data?.leads?.new ?? 0, label: t.leads, target: "leads", tone: "teal" },
    { id: "queue", icon: "calendar", n: data?.scheduled?.length ?? 0, label: t.queue, target: "publishing", tone: "violet" }
  ];
  const alerts = rows[0].n + rows[1].n;

  return (
    <div className="ov-bell" ref={box}>
      <button type="button" className="icon-button" onClick={() => setOpen(!open)} aria-label={t.title} title={t.title} aria-expanded={open}>
        <Icon name="bell" size={17} />
        {alerts > 0 && <span className="ov-badge"><i />{alerts > 99 ? "99+" : alerts}</span>}
      </button>
      {open && (
        <div className="ov-bell-pop" role="menu">
          <p className="ov-bell-title"><Icon name="bell" size={14} />{t.title}</p>
          {alerts === 0 && rows[2].n === 0 && <p className="ov-bell-empty"><Icon name="check" size={18} />{t.clear}</p>}
          {rows.map((row) => row.n > 0 && (
            <button type="button" role="menuitem" key={row.id} className={`ov-bell-row tone-${row.tone}`} onClick={() => { setOpen(false); onNavigate(row.target); }}>
              <span className="ov-chip"><Icon name={row.icon} size={15} /></span>
              <span>{row.label}</span>
              <b>{row.n}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
