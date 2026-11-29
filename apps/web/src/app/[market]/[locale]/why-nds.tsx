import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";

const copy = {
  ar: {
    eyebrow: "لماذا NDS",
    title: "شريك تقني يفهم أعمالك وسوقك",
    items: [
      ["نهج يبدأ من الأعمال", "نبدأ من هدف الشركة وعملياتها، ثم نختار التقنية المناسبة."],
      ["خبرة بالسوق المحلي", "فهم لمتطلبات السوقين السعودي والمصري في التشغيل والامتثال."],
      ["هندسة مؤسسية", "أنظمة قابلة للتوسع والتكامل مع ما تستخدمه الشركة اليوم."],
      ["الأمان والامتثال", "ضوابط وصلاحيات وسجلات تدقيق منذ التصميم الأول."],
      ["شراكة مستمرة", "دعم وتطوير بعد التسليم، وليس مجرد تنفيذ مشروع."]
    ]
  },
  en: {
    eyebrow: "WHY NDS",
    title: "A technology partner that understands your business and market",
    items: [
      ["Business-First Approach", "We start from your goals and operations, then choose the right technology."],
      ["Local Market Expertise", "Hands-on understanding of Saudi and Egyptian operating and compliance needs."],
      ["Enterprise Engineering", "Scalable systems that integrate with what your company already runs."],
      ["Security & Compliance", "Access control, permissions and audit trails designed in from day one."],
      ["Continuous Partnership", "Support and evolution after delivery, not just a one-off project."]
    ]
  }
};

export default function WhyNds({ locale }: { locale: LocaleCode }) {
  const t = copy[locale];

  return (
    <section className={styles.why} id="why">
      <div className={styles.sectionHead} data-reveal>
      <p className={styles.kicker}>{t.eyebrow}</p>
      <h2>{t.title}</h2>
      </div>
      <ol className={styles.whyGrid}>
        {t.items.map(([title, body], index) => (
          <li key={title} data-reveal data-spot style={{ transitionDelay: `${index * 70}ms` }}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
