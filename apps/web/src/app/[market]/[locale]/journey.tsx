import type { LocaleCode } from "@/lib/content-api";
import { journey } from "./home-content";
import styles from "./home.module.css";

export default function Journey({ locale }: { locale: LocaleCode }) {
  const isArabic = locale === "ar";

  return (
    <section className={styles.journey} aria-labelledby="journey-title">
      <div className={styles.sectionHead} data-reveal>
        <p className={styles.kicker}>{isArabic ? "طريقة عملنا" : "HOW WE WORK"}</p>
        <h2 id="journey-title">{isArabic ? "من فهم النشاط إلى الدعم والتطوير" : "From understanding to continuous support"}</h2>
      </div>
      <ol className={styles.timeline} data-progress>
        {journey.map((step, index) => (
          <li key={step.title.en} data-reveal>
            <span aria-hidden="true">{index + 1}</span>
            <h3>{step.title[locale]}</h3>
            <p>{step.body[locale]}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
