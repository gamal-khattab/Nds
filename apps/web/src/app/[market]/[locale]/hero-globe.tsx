import type { LocaleCode } from "@/lib/content-api";
import styles from "./page.module.css";

export default function HeroGlobe({ locale }: { locale: LocaleCode }) {
  const riyadh = locale === "ar" ? "الرياض" : "Riyadh";
  const cairo = locale === "ar" ? "القاهرة" : "Cairo";

  return (
    <svg className={styles.globe} viewBox="0 0 400 400" role="img" aria-label={`${riyadh} · ${cairo}`}>
      <g className={styles.ring}>
        <circle cx="200" cy="200" r="170" />
        <ellipse cx="200" cy="200" rx="170" ry="60" />
        <ellipse cx="200" cy="200" rx="60" ry="170" />
        <ellipse cx="200" cy="200" rx="115" ry="170" />
        <line x1="30" y1="200" x2="370" y2="200" />
      </g>
      <path className={styles.route} d="M142 150 Q 175 105 258 168" />
      <g>
        <circle className={styles.ping} cx="142" cy="150" r="6" />
        <circle className={styles.node} cx="142" cy="150" r="5" />
        <text className={styles.label} x="142" y="134" textAnchor="middle">{cairo}</text>
      </g>
      <g>
        <circle className={styles.ping} cx="258" cy="168" r="6" />
        <circle className={styles.node} cx="258" cy="168" r="5" />
        <text className={styles.label} x="258" y="192" textAnchor="middle">{riyadh}</text>
      </g>
    </svg>
  );
}
