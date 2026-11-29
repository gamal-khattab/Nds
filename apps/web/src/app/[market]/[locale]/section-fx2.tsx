"use client";

import { useEffect, useState } from "react";
import type { LocaleCode } from "@/lib/content-api";

const ITEMS: Array<[string, string, string]> = [
  ["top", "الرئيسية", "Home"],
  ["about", "من نحن", "About"],
  ["solutions", "الحلول", "Solutions"],
  ["sectors", "القطاعات", "Industries"],
  ["why", "لماذا NDS", "Why NDS"],
  ["stories", "قصص النجاح", "Stories"],
  ["faq", "الأسئلة", "FAQ"]
];
const HOSTS = "#about article, #stories article, #why li, #solutions article, main[data-home] ol[data-progress] > li";

/** Cursor glow on cards + a side dot navigation for the home sections. */
export default function SectionFx2({ locale }: { locale: LocaleCode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [active, setActive] = useState("top");
  const isArabic = locale === "ar";

  useEffect(() => {
    const root = document.querySelector("main[data-home]");
    if (!root) return;

    const glows: HTMLElement[] = [];
    root.querySelectorAll<HTMLElement>(HOSTS).forEach((host) => {
      if (host.querySelector(":scope > .v7-glow")) return;
      const glow = document.createElement("i");
      glow.className = "v7-glow";
      glow.setAttribute("aria-hidden", "true");
      host.classList.add("v7-host");
      host.setAttribute("data-spot", "");
      host.appendChild(glow);
      glows.push(glow);
    });

    const found = ITEMS.map(([id]) => id).filter((id) => document.getElementById(id));
    setIds(found);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
    }, { rootMargin: "-45% 0px -50% 0px" });
    found.forEach((id) => observer.observe(document.getElementById(id)!));

    return () => {
      observer.disconnect();
      glows.forEach((glow) => {
        glow.parentElement?.classList.remove("v7-host");
        glow.parentElement?.removeAttribute("data-spot");
        glow.remove();
      });
    };
  }, []);

  if (ids.length < 3) return null;
  return (
    <nav className="v7-dots" aria-label={isArabic ? "أقسام الصفحة" : "Page sections"}>
      {ITEMS.filter(([id]) => ids.includes(id)).map(([id, ar, en]) => (
        <a key={id} href={`#${id}`} data-label={isArabic ? ar : en} aria-label={isArabic ? ar : en} aria-current={active === id ? "true" : undefined}><i /></a>
      ))}
    </nav>
  );
}
