import styles from "./[market]/[locale]/page.module.css";
import HeroGlobe from "./[market]/[locale]/hero-globe";

const markets = [
  { code: "sa", name: { ar: "السعودية", en: "Saudi Arabia" } },
  { code: "eg", name: { ar: "مصر", en: "Egypt" } }
];

export default function HomePage() {
  return (
    <main className={`${styles.site} ${styles.stage} ${styles.gateway}`}>
      <header className={styles.header}>
        <a className={styles.logo} href="/" aria-label="NDS Technology home">NDS<span>.</span></a>
      </header>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>NDS TECHNOLOGY</p>
          <h1 lang="ar">اختر السوق واللغة</h1>
          <p className={styles.summary}>Choose your market and language.</p>
          {markets.map((market) => (
            <nav className={styles.markets} key={market.code} aria-label={market.name.en}>
              <a href={`/${market.code}/ar`} lang="ar">{market.name.ar} · العربية</a>
              <a href={`/${market.code}/en`}>{market.name.en} · English</a>
            </nav>
          ))}
        </div>
        <HeroGlobe locale="en" />
      </section>
    </main>
  );
}
