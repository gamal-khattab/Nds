const markets = [
  { code: "sa", name: "Saudi Arabia", locales: ["ar", "en"] },
  { code: "eg", name: "Egypt", locales: ["ar", "en"] }
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <nav className="topbar" aria-label="Main navigation">
        <a className="brand" href="/" aria-label="NDS Technology home">NDS<span>.</span></a>
        <div className="nav-meta">Technology · Strategy · Growth</div>
      </nav>

      <section className="hero">
        <p className="eyebrow">NDS TECHNOLOGY</p>
        <h1>Technology that moves<br />business forward.</h1>
        <p className="intro">
          We design and deliver connected digital experiences, business platforms
          and technology solutions for ambitious organizations.
        </p>
        <div className="hero-actions">
          <a className="primary-action" href="mailto:info@nds-technology.com">Start a conversation</a>
          <span className="availability">Saudi Arabia · Egypt</span>
        </div>
      </section>

      <section className="markets" aria-labelledby="markets-title">
        <div>
          <p className="eyebrow">OUR MARKETS</p>
          <h2 id="markets-title">Built for the region.</h2>
        </div>
        <div className="market-list">
          {markets.map((market) => (
            <article className="market-card" key={market.code}>
              <h3>{market.name}</h3>
              <p>Available experiences</p>
              <div className="locale-links">
                {market.locales.map((locale) => (
                  <a href={`/${market.code}/${locale}`} key={locale}>{locale.toUpperCase()}</a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer>© {new Date().getFullYear()} NDS Technology. All rights reserved.</footer>
    </main>
  );
}
