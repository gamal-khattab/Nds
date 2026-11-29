"use client";

import { KeyboardEvent, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { sectors } from "./home-content";
import styles from "./home.module.css";

export default function SectorExplorer({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const isArabic = locale === "ar";
  const [index, setIndex] = useState(0);
  const sector = sectors[index];

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const forward = isArabic ? "ArrowLeft" : "ArrowRight";
    const backward = isArabic ? "ArrowRight" : "ArrowLeft";
    const step = event.key === forward || event.key === "ArrowDown" ? 1 : event.key === backward || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + sectors.length) % sectors.length;
    setIndex(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <section className={styles.sectors} id="sectors" aria-labelledby="sectors-title">
      <div className={styles.sectionHead} data-reveal>
        <p className={styles.kicker}>{isArabic ? "حلول حسب القطاع" : "SOLUTIONS BY INDUSTRY"}</p>
        <h2 id="sectors-title">{isArabic ? "اختر قطاعك وشاهد من أين نبدأ" : "Pick your industry and see where we start"}</h2>
      </div>
      <div className={styles.explorer} data-reveal>
        <div className={styles.sectorTabs} role="tablist" aria-orientation="vertical" aria-label={isArabic ? "القطاعات" : "Industries"} onKeyDown={onKey}>
          {sectors.map((item, position) => (
            <button type="button" role="tab" key={item.id} id={`sector-tab-${item.id}`} aria-selected={position === index} aria-controls="sector-panel" tabIndex={position === index ? 0 : -1} onClick={() => setIndex(position)}>
              {item.name[locale]}
            </button>
          ))}
        </div>
        <div className={styles.sectorPanel} role="tabpanel" id="sector-panel" aria-labelledby={`sector-tab-${sector.id}`}>
          <div className={styles.sectorBody} key={sector.id}>
            <span className={styles.sectorNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <h3>{sector.name[locale]}</h3>
            <h4>{isArabic ? "تحديات شائعة" : "Common challenges"}</h4>
            <ul className={styles.challenges}>{sector.challenges[locale].map((item) => <li key={item}>{item}</li>)}</ul>
            <h4>{isArabic ? "وحدات مناسبة" : "Relevant modules"}</h4>
            <ul className={styles.chips}>{sector.modules[locale].map((item) => <li key={item}>{item}</li>)}</ul>
            <a className={styles.primary} href={`/${market}/${locale}/request-proposal`} data-magnetic>{isArabic ? "اطلب استشارة لقطاعك" : "Get advice for your industry"}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
