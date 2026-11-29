import { promises as fs } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { sanitizeAppearance, type AppearanceFile, type HeroAppearance, type MarketKey } from "./appearance-shared";

// In production set NDS_DATA_DIR to a persistent folder outside the build output.
const dir = () => process.env.NDS_DATA_DIR || path.join(process.cwd(), ".data");
const file = () => path.join(dir(), "site-appearance.json");
const mediaDir = () => path.join(dir(), "appearance-media");

export async function readAppearance(): Promise<AppearanceFile> {
  try { return sanitizeAppearance(JSON.parse(await fs.readFile(file(), "utf8"))); } catch { return sanitizeAppearance(null); }
}

export async function writeAppearance(markets: unknown, by: string): Promise<AppearanceFile> {
  const next = sanitizeAppearance({ markets, updatedAt: new Date().toISOString(), updatedBy: by });
  await fs.mkdir(dir(), { recursive: true });
  const tmp = `${file()}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(next, null, 1), "utf8");
  await fs.rename(tmp, file());
  return next;
}

async function exists(p: string) { try { await fs.access(p); return true; } catch { return false; } }

/** Public site: the saved look, falling back to the old per-market image if hero-bg.jpg is not in /public yet. */
export async function getHeroAppearance(market: MarketKey): Promise<HeroAppearance> {
  const hero = (await readAppearance()).markets[market];
  if (hero.bg.src.startsWith("/images/") && !(await exists(path.join(process.cwd(), "public", hero.bg.src)))) {
    return { ...hero, bg: { ...hero.bg, src: `/images/hero-${market}.jpg` } };
  }
  return hero;
}

export function sniffImage(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export async function saveMedia(buf: Buffer, ext: "jpg" | "png" | "webp"): Promise<string> {
  await fs.mkdir(mediaDir(), { recursive: true });
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(mediaDir(), name), buf);
  return `/api/appearance/media/${name}`;
}

export async function readMedia(name: string): Promise<{ buf: Buffer; mime: string } | null> {
  if (!/^[a-f0-9]{24}\.(jpg|png|webp)$/.test(name)) return null;
  try {
    const buf = await fs.readFile(path.join(mediaDir(), name));
    return { buf, mime: name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg" };
  } catch { return null; }
}
