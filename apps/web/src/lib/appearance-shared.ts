export type MarketKey = "sa" | "eg";
export type LocaleKey = "ar" | "en";
export type RGB = [number, number, number];

export const FONTS = {
  alexandria: { label: "Alexandria", stack: '"Alexandria Variable", "Segoe UI", Tahoma, sans-serif', hint: { ar: "عربي ولاتيني · عصري", en: "Arabic & Latin · modern" } },
  manrope: { label: "Manrope", stack: '"Manrope Variable", "Alexandria Variable", "Segoe UI", Tahoma, sans-serif', hint: { ar: "لاتيني نظيف · العربية بـ Alexandria", en: "Clean Latin · Arabic via Alexandria" } },
  system: { label: "System UI", stack: 'system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif', hint: { ar: "خط الجهاز · أسرع تحميل", en: "Device font · fastest" } },
  serif: { label: "Serif", stack: 'Georgia, "Times New Roman", "Noto Naskh Arabic", serif', hint: { ar: "كلاسيكي رسمي", en: "Classic and formal" } }
} as const;
export type FontKey = keyof typeof FONTS;
export const FONT_KEYS = Object.keys(FONTS) as FontKey[];
export const WEIGHTS = [600, 700, 800, 900] as const;
export type Weight = (typeof WEIGHTS)[number];
export const DIRECTIONS = ["side", "bottom", "uniform"] as const;
export type OverlayDirection = (typeof DIRECTIONS)[number];

export type HeroTexts = { eyebrow: string; title: string; summary: string; primaryCta: string; secondaryCta: string };
/** Phone-only overrides. Empty text fields, or custom=false, fall back to the desktop values. */
export type HeroMobile = {
  bg: { custom: boolean; src: string; posX: number; posY: number; overlay: number; direction: OverlayDirection };
  texts: Record<LocaleKey, HeroTexts>;
  fx: boolean;
};
export type HeroAppearance = {
  bg: { src: string; posX: number; posY: number; parallax: boolean; blur: number };
  overlay: { color: string; opacity: number; direction: OverlayDirection };
  type: { heading: FontKey; body: FontKey; weight: Weight; scale: number };
  colors: { heading: string; accent: string; text: string; buttonBg: string; buttonText: string };
  texts: Record<LocaleKey, HeroTexts>;
  mobile: HeroMobile;
};
export type AppearanceFile = { version: 1; updatedAt: string | null; updatedBy: string | null; markets: Record<MarketKey, HeroAppearance> };

const emptyTexts = (): HeroTexts => ({ eyebrow: "", title: "", summary: "", primaryCta: "", secondaryCta: "" });

export function defaultMobile(): HeroMobile {
  return {
    bg: { custom: false, src: "", posX: 50, posY: 50, overlay: 64, direction: "uniform" },
    texts: { ar: emptyTexts(), en: emptyTexts() },
    fx: true
  };
}

export function defaultHero(): HeroAppearance {
  return {
    bg: { src: "/images/hero-bg.jpg", posX: 50, posY: 50, parallax: true, blur: 0 },
    overlay: { color: "#071a33", opacity: 58, direction: "side" },
    type: { heading: "alexandria", body: "alexandria", weight: 800, scale: 1 },
    colors: { heading: "#ffffff", accent: "#e6cd7a", text: "#dce6f2", buttonBg: "#d4af37", buttonText: "#0a2342" },
    texts: { ar: emptyTexts(), en: emptyTexts() },
    mobile: defaultMobile()
  };
}

/* ---------- sanitizing (used on the server for every save) ---------- */
const HEX = /^#[0-9a-f]{6}$/i;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number, fb: string) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : fb);
const num = (v: unknown, min: number, max: number, fb: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb);
const hex = (v: unknown, fb: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : fb);
const pick = <T extends string | number>(v: unknown, list: readonly T[], fb: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : fb);
const src = (v: unknown, fb: string) =>
  typeof v === "string" && !v.includes("..") && /^\/(images|api\/appearance\/media)\/[A-Za-z0-9._-]+$/.test(v) ? v : fb;

function sanitizeMobile(input: unknown, fb: HeroMobile): HeroMobile {
  const i = rec(input), bg = rec(i.bg), tx = rec(i.texts);
  const text = (k: LocaleKey): HeroTexts => {
    const t = rec(tx[k]), f = fb.texts[k];
    return {
      eyebrow: str(t.eyebrow, 80, f.eyebrow), title: str(t.title, 100, f.title), summary: str(t.summary, 200, f.summary),
      primaryCta: str(t.primaryCta, 40, f.primaryCta), secondaryCta: str(t.secondaryCta, 40, f.secondaryCta)
    };
  };
  return {
    bg: {
      custom: typeof bg.custom === "boolean" ? bg.custom : fb.bg.custom, src: src(bg.src, fb.bg.src),
      posX: num(bg.posX, 0, 100, fb.bg.posX), posY: num(bg.posY, 0, 100, fb.bg.posY),
      overlay: num(bg.overlay, 0, 90, fb.bg.overlay), direction: pick(bg.direction, DIRECTIONS, fb.bg.direction)
    },
    texts: { ar: text("ar"), en: text("en") },
    fx: typeof i.fx === "boolean" ? i.fx : fb.fx
  };
}

export function sanitizeHero(input: unknown, fb: HeroAppearance): HeroAppearance {
  const i = rec(input), bg = rec(i.bg), ov = rec(i.overlay), ty = rec(i.type), co = rec(i.colors), tx = rec(i.texts);
  const text = (k: LocaleKey): HeroTexts => {
    const t = rec(tx[k]), f = fb.texts[k];
    return {
      eyebrow: str(t.eyebrow, 80, f.eyebrow), title: str(t.title, 140, f.title), summary: str(t.summary, 360, f.summary),
      primaryCta: str(t.primaryCta, 40, f.primaryCta), secondaryCta: str(t.secondaryCta, 40, f.secondaryCta)
    };
  };
  return {
    bg: { src: src(bg.src, fb.bg.src), posX: num(bg.posX, 0, 100, fb.bg.posX), posY: num(bg.posY, 0, 100, fb.bg.posY), parallax: typeof bg.parallax === "boolean" ? bg.parallax : fb.bg.parallax, blur: num(bg.blur, 0, 16, fb.bg.blur) },
    overlay: { color: hex(ov.color, fb.overlay.color), opacity: num(ov.opacity, 0, 90, fb.overlay.opacity), direction: pick(ov.direction, DIRECTIONS, fb.overlay.direction) },
    type: { heading: pick(ty.heading, FONT_KEYS, fb.type.heading), body: pick(ty.body, FONT_KEYS, fb.type.body), weight: pick(ty.weight, WEIGHTS, fb.type.weight), scale: num(ty.scale, 0.8, 1.25, fb.type.scale) },
    colors: { heading: hex(co.heading, fb.colors.heading), accent: hex(co.accent, fb.colors.accent), text: hex(co.text, fb.colors.text), buttonBg: hex(co.buttonBg, fb.colors.buttonBg), buttonText: hex(co.buttonText, fb.colors.buttonText) },
    texts: { ar: text("ar"), en: text("en") },
    mobile: sanitizeMobile(i.mobile, fb.mobile)
  };
}

export function sanitizeAppearance(input: unknown): AppearanceFile {
  const i = rec(input), m = rec(i.markets);
  return {
    version: 1,
    updatedAt: typeof i.updatedAt === "string" ? i.updatedAt.slice(0, 40) : null,
    updatedBy: typeof i.updatedBy === "string" ? i.updatedBy.slice(0, 120) : null,
    markets: { sa: sanitizeHero(m.sa, defaultHero()), eg: sanitizeHero(m.eg, defaultHero()) }
  };
}

/* ---------- color math ---------- */
export function hexRgb(h: string): RGB {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function luminance([r, g, b]: RGB): number {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrastRgb(a: RGB, b: RGB): number {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
export function mixRgb(base: RGB, over: RGB, alpha: number): RGB {
  return [0, 1, 2].map((i) => base[i] * (1 - alpha) + over[i] * alpha) as RGB;
}

/* ---------- shared by the real hero and the admin preview ---------- */
export function overlayCss(a: HeroAppearance, rtl: boolean): string {
  const [r, g, b] = hexRgb(a.overlay.color);
  const o = a.overlay.opacity / 100;
  const c = (k: number) => `rgba(${r},${g},${b},${(o * k).toFixed(3)})`;
  const top = "linear-gradient(to bottom, rgba(0,0,0,.38), rgba(0,0,0,0) 24%)";
  const main =
    a.overlay.direction === "bottom" ? `linear-gradient(to top, ${c(1)} 0%, ${c(0.6)} 55%, ${c(0.25)} 100%)`
    : a.overlay.direction === "uniform" ? `linear-gradient(${c(1)}, ${c(1)})`
    : `linear-gradient(${rtl ? "to left" : "to right"}, ${c(1)} 0%, ${c(0.8)} 45%, ${c(0.3)} 100%)`;
  return `${top}, ${main}`;
}

export function heroVars(a: HeroAppearance, rtl: boolean): Record<string, string> {
  return {
    "--hx-heading": a.colors.heading, "--hx-accent": a.colors.accent, "--hx-text": a.colors.text,
    "--hx-btn-bg": a.colors.buttonBg, "--hx-btn-text": a.colors.buttonText,
    "--hx-heading-font": FONTS[a.type.heading].stack, "--hx-body-font": FONTS[a.type.body].stack,
    "--hx-weight": String(a.type.weight), "--hx-scale": String(a.type.scale),
    "--hx-overlay": overlayCss(a, rtl),
    ...(a.mobile.bg.custom ? { "--hx-overlay-m": overlayCss({ ...a, overlay: { ...a.overlay, opacity: a.mobile.bg.overlay, direction: a.mobile.bg.direction } }, rtl) } : {})
  };
}
