"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import type { MarketCode } from "@/lib/content-api";
import "./pos-live.css";

type Item = { id: string; name: string; price: number; tone: string; stock: number; glyph: string };

const PATHS: Record<string, string> = {
  cup: "M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z|M16 9h1.5a2.5 2.5 0 0 1 0 5H16|M8 3v2|M12 3v2",
  bread: "M4 16c.6-5 3.6-8 8-8s7.4 3 8 8c0 1-.6 1.5-1.5 1.5h-13C4.6 17.5 4 17 4 16z|M9 9.5l1.5 7|M15 9.5l-1.5 7",
  glass: "M7 4h10l-1.4 14.2a2 2 0 0 1-2 1.8h-3.2a2 2 0 0 1-2-1.8z|M7.8 10h8.4",
  cake: "M4 19h16|M5 19l1.6-9h10.8L19 19|M8 10l1-3h6l1 3",
  bottle: "M10 3h4|M10 3v3l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V3|M8 13h8"
};

const MENU: Item[] = [
  { id: "flat", name: "Flat White", price: 18, tone: "#d4af37", stock: 48, glyph: "cup" },
  { id: "croi", name: "Butter Croissant", price: 12, tone: "#f0a35e", stock: 32, glyph: "bread" },
  { id: "juice", name: "Fresh Orange Juice", price: 15, tone: "#ff8a3d", stock: 27, glyph: "glass" },
  { id: "cake", name: "Cheesecake Slice", price: 22, tone: "#f3d9a4", stock: 15, glyph: "cake" },
  { id: "brew", name: "Cold Brew", price: 20, tone: "#6ee6d4", stock: 40, glyph: "cup" },
  { id: "water", name: "Sparkling Water", price: 6, tone: "#7fb5ff", stock: 60, glyph: "bottle" }
];
const ORDER = ["flat", "croi", "juice", "cake"];
const BARS = [.42, .58, .5, .7, .62, .78];
const FLOW = ["Sale", "Payment", "E-invoice", "Stock", "Reports"];
// Duration of each step in ms: idle, 4 items, review, tap card, authorizing, approved.
const DUR = [1500, 1100, 1100, 1100, 1100, 1400, 1700, 1300, 4200];
const LAST = DUR.length - 1;

function Glyph({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name].split("|").map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

/** Live, self-playing point-of-sale demo. Always English. Sample data only. */
export default function PosLive({ market }: { market: MarketCode }) {
  const eg = market === "eg";
  const cur = eg ? "EGP" : "SAR";
  const rate = eg ? 14 : 15;
  const city = eg ? "Cairo" : "Riyadh";

  const [step, setStep] = useState(0);
  const [live, setLive] = useState(false);
  const [calm, setCalm] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const dev = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCalm(true);
      setStep(LAST);
    }
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) { setLive(true); return; }
    const io = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { threshold: .2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (calm || !live) return;
    const timer = window.setTimeout(() => setStep((s) => (s >= LAST ? 0 : s + 1)), DUR[step]);
    return () => window.clearTimeout(timer);
  }, [step, live, calm]);

  const cart = ORDER.slice(0, Math.min(step, ORDER.length)).map((id) => MENU.find((m) => m.id === id)!);
  const hit = step >= 1 && step <= 4 ? ORDER[step - 1] : "";
  const sub = cart.reduce((sum, item) => sum + item.price, 0);
  const vat = (sub * rate) / 100;
  const total = sub + vat;
  const f = (n: number) => n.toFixed(2);
  const paid = step >= 8;
  const phase = step < 5 ? "idle" : step === 5 ? "ready" : step === 6 ? "tap" : step === 7 ? "work" : "done";
  const lit = step <= 5 ? 1 : step <= 7 ? 2 : 5;
  const day = (4820 + (paid ? total : 0)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sold = ORDER.map((id) => MENU.find((m) => m.id === id)!);

  const move = (event: RPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || calm || !dev.current) return;
    const r = event.currentTarget.getBoundingClientRect();
    dev.current.style.setProperty("--rx", `${((event.clientX - r.left) / r.width - .5) * 8}deg`);
    dev.current.style.setProperty("--ry", `${-((event.clientY - r.top) / r.height - .5) * 6}deg`);
  };
  const leave = () => {
    dev.current?.style.setProperty("--rx", "0deg");
    dev.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div className="pl" dir="ltr" lang="en" ref={root} onPointerMove={move} onPointerLeave={leave} aria-hidden="true">
      <div className="pl-glow" />

      {paid && (
        <div className="pl-toasts">
          {["Payment approved", "E-invoice issued", "Stock updated"].map((t, i) => (
            <div className="pl-toast" key={t} style={{ "--i": i } as CSSProperties}><i />{t}</div>
          ))}
        </div>
      )}

      <div className="pl-device" ref={dev}>
        <div className="pl-screen">
          <div className="pl-top">
            <span className="pl-logo">NDS<b>POS</b></span>
            <span className="pl-store">{city} · Branch 01 · Cashier 02</span>
            <span className="pl-sync"><i />Online · Synced with ERP</span>
          </div>

          <div className="pl-main">
            <div className="pl-menu">
              <div className="pl-tabs"><span className="on">All</span><span>Coffee</span><span>Bakery</span><span>Drinks</span></div>
              <div className="pl-tiles">
                {MENU.map((item) => (
                  <div key={item.id} className={`pl-tile${hit === item.id ? " is-hit" : ""}`} style={{ "--tone": item.tone } as CSSProperties}>
                    <span className="pl-ico"><Glyph name={item.glyph} /></span>
                    <b>{item.name}</b>
                    <em>{f(item.price)}</em>
                  </div>
                ))}
              </div>
            </div>

            <div className="pl-ticket">
              <div className="pl-ticket-h"><b>Order #1048</b><span>Dine-in</span></div>
              <ul className="pl-lines">
                {cart.map((item) => (
                  <li key={item.id}><span className="pl-q">1×</span><span>{item.name}</span><em>{f(item.price)}</em></li>
                ))}
                {cart.length === 0 && <li className="pl-empty">Scan or tap an item to begin</li>}
              </ul>
              <dl className="pl-sums">
                <div><dt>Subtotal</dt><dd key={f(sub)}>{f(sub)}</dd></div>
                <div><dt>VAT {rate}%</dt><dd key={f(vat)}>{f(vat)}</dd></div>
                <div className="pl-total"><dt>Total</dt><dd key={f(total)}>{cur} {f(total)}</dd></div>
              </dl>
              <div className={`pl-pay is-${phase}`}>
                {phase === "idle" && <span>Charge</span>}
                {phase === "ready" && <span>Charge {cur} {f(total)}</span>}
                {phase === "tap" && (
                  <>
                    <svg className="pl-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 9a4 4 0 0 1 0 6" /><path d="M12 6.5a8 8 0 0 1 0 11" /><path d="M16 4a12 12 0 0 1 0 16" /></svg>
                    <span>Tap or insert card</span>
                  </>
                )}
                {phase === "work" && <><i className="pl-spin" /><span>Authorizing…</span></>}
                {phase === "done" && (
                  <>
                    <svg className="pl-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
                    <span>Approved</span>
                    <span className="pl-burst">
                      {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--a": `${i * 36}deg` } as CSSProperties} />)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pl-dash">
        <div className="pl-card">
          <h4>Live stock</h4>
          {sold.map((item) => {
            const qty = item.stock - (paid ? 1 : 0);
            return (
              <div className="pl-st" key={item.id}>
                <span>{item.name}</span>
                <b key={qty}>{qty}</b>
                <div className="pl-bar"><i style={{ "--w": `${Math.round((qty / 60) * 100)}%` } as CSSProperties} /></div>
              </div>
            );
          })}
        </div>

        <div className="pl-card">
          <h4>Today&rsquo;s sales</h4>
          <strong key={day}>{cur} {day}</strong>
          <div className="pl-bars">
            {BARS.map((h, i) => <i key={i} style={{ "--h": `${h * 100}%`, "--i": i } as CSSProperties} />)}
            <i className="is-live" style={{ "--h": `${(paid ? .94 : .66) * 100}%`, "--i": BARS.length } as CSSProperties} />
          </div>
          <small>Sample data</small>
        </div>

        <div className={`pl-card pl-rcpt${paid ? " is-on" : ""}`}>
          <h4>E-invoice</h4>
          <div className="pl-rc">
            <div className="nx-qr" />
            <div>
              <b>INV-1048</b>
              <span>{paid ? `${cur} ${f(total)}` : "Awaiting payment"}</span>
              <small>{paid ? "Issued · Sample data" : "Sample data"}</small>
            </div>
          </div>
        </div>
      </div>

      <div className="pl-flow">
        {FLOW.map((label, i) => (
          <div className="pl-flowrow" key={label} style={{ display: "contents" }}>
            {i > 0 && <i className={`pl-fc${i < lit ? " on" : ""}`} style={{ "--i": i } as CSSProperties} />}
            <span className={`pl-fs${i < lit ? " on" : ""}`} style={{ "--i": i } as CSSProperties}><i /><span>{label}</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}
