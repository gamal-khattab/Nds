"use client";

import { useEffect, useRef } from "react";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";

type Point = [number, number, number];

type City = {
  lat: number; lon: number;
  ar: string; en: string; arSub: string; enSub: string;
  hub?: boolean;
  /** Label card offset from the city, as a fraction of the canvas size. */
  ox: number; oy: number;
};

/** Add a country here: one line. The entry with hub:true is the origin of the main routes. */
const CITIES: City[] = [
  { lat: 24.71, lon: 46.68, ar: "الرياض", en: "Riyadh", arSub: "السعودية", enSub: "Saudi Arabia", hub: true, ox: -.01, oy: .13 },
  { lat: 30.04, lon: 31.24, ar: "القاهرة", en: "Cairo", arSub: "مصر", enSub: "Egypt", ox: -.12, oy: .1 },
  { lat: 25.2, lon: 55.27, ar: "دبي", en: "Dubai", arSub: "الإمارات", enSub: "UAE", ox: .15, oy: .02 },
  { lat: 33.31, lon: 44.36, ar: "بغداد", en: "Baghdad", arSub: "العراق", enSub: "Iraq", ox: .02, oy: -.14 },
  { lat: 32.89, lon: 13.19, ar: "طرابلس", en: "Tripoli", arSub: "ليبيا", enSub: "Libya", ox: -.17, oy: -.1 }
];

const toPoint = (lat: number, lon: number): Point => {
  const a = (lat * Math.PI) / 180;
  const o = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
};
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const cityPoints = CITIES.map((c) => toPoint(c.lat, c.lon));
const hubIndex = Math.max(0, CITIES.findIndex((c) => c.hub));

// Routes: [from, to, lift, bright]. Hub -> every city, Cairo -> Tripoli, plus faint decorative lines.
const routes: Array<[Point, Point, number, boolean]> = [
  ...CITIES.flatMap((_, i) => (i === hubIndex ? [] : [[cityPoints[hubIndex], cityPoints[i], .18, true] as [Point, Point, number, boolean]])),
  [cityPoints[1], cityPoints[4], .14, true],
  [cityPoints[1], toPoint(50, 6), .2, false],
  [cityPoints[1], toPoint(2, 14), .16, false],
  [cityPoints[hubIndex], toPoint(19, 73), .2, false],
  [cityPoints[hubIndex], toPoint(52, 62), .18, false]
];

/** Point on the great circle between two cities, lifted above the surface. */
function along(from: Point, to: Point, lift: number, t: number): Point {
  const dot = from[0] * to[0] + from[1] * to[1] + from[2] * to[2];
  const angle = Math.acos(clamp(dot, -1, 1));
  const a = Math.sin((1 - t) * angle) / Math.sin(angle);
  const b = Math.sin(t * angle) / Math.sin(angle);
  const height = 1 + Math.sin(Math.PI * t) * lift;
  return [0, 1, 2].map((i) => (from[i] * a + to[i] * b) * height) as Point;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function HeroGlobe({ locale }: { locale: LocaleCode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const names = CITIES.map((c) => (locale === "ar" ? c.ar : c.en));

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const light = window.innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    const count = light ? 650 : 1300;
    const dots: Point[] = Array.from({ length: count }, (_, i) => {
      const y = 1 - (2 * (i + .5)) / count;
      const r = Math.sqrt(1 - y * y);
      const o = i * Math.PI * (3 - Math.sqrt(5));
      return [Math.cos(o) * r, y, Math.sin(o) * r];
    });

    let size = 0;
    let frame = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function draw(time: number) {
      if (!context || !size) return;
      pointer.x += (pointer.tx - pointer.x) * .05;
      pointer.y += (pointer.ty - pointer.y) * .05;
      const seconds = still ? 0 : time / 1000;
      // Sways around longitude 36°E so Libya and the Gulf both stay in view.
      const yaw = (-36 * Math.PI) / 180 + Math.sin(seconds * .22) * .34 + pointer.x * .5;
      const pitch = .38 + pointer.y * .3;
      const spin = seconds * .05;
      const radius = size * .39;

      const project = ([x, y, z]: Point, turn: number) => {
        const x1 = x * Math.cos(turn) + z * Math.sin(turn);
        const z1 = z * Math.cos(turn) - x * Math.sin(turn);
        const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
        const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
        const scale = 1 + z2 * .08;
        return { x: size / 2 + x1 * radius * scale, y: size / 2 - y2 * radius * scale, z: z2 };
      };

      context.clearRect(0, 0, size, size);
      const glow = context.createRadialGradient(size / 2, size / 2, radius * .6, size / 2, size / 2, radius * 1.3);
      glow.addColorStop(0, "rgba(40,120,210,.28)");
      glow.addColorStop(1, "rgba(40,120,210,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, size, size);

      for (const dot of dots) {
        const p = project(dot, yaw + spin);
        const alpha = p.z > 0 ? .25 + p.z * .65 : .08;
        context.fillStyle = `rgba(150,195,245,${alpha})`;
        context.beginPath();
        context.arc(p.x, p.y, p.z > 0 ? 1 + p.z * .8 : .7, 0, Math.PI * 2);
        context.fill();
      }

      routes.forEach(([from, to, lift, bright], index) => {
        context.beginPath();
        for (let step = 0; step <= 40; step++) {
          const p = project(along(from, to, lift, step / 40), yaw);
          if (step) context.lineTo(p.x, p.y); else context.moveTo(p.x, p.y);
        }
        context.strokeStyle = bright ? "rgba(212,175,55,.8)" : "rgba(212,175,55,.3)";
        context.lineWidth = bright ? 1.6 : 1;
        context.stroke();
        const head = project(along(from, to, lift, still ? .5 : (seconds * .22 + index * .17) % 1), yaw);
        context.fillStyle = "#ffe8a3";
        context.shadowColor = "#d4af37";
        context.shadowBlur = 14;
        context.beginPath();
        context.arc(head.x, head.y, bright ? 3 : 2, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      });

      const title = Math.max(12, size * .03);
      const sub = title * .74;
      const family = getComputedStyle(canvas!).fontFamily;
      context.textAlign = "center";
      context.textBaseline = "middle";

      CITIES.forEach((city, i) => {
        const p = project(cityPoints[i], yaw);
        if (p.z < .08) return;
        const fade = clamp(p.z * 4);
        const accent = city.hub ? "212,175,55" : "110,230,212";

        // Pulse ring + marker
        const pulse = still ? .4 : (seconds * .6 + i * .2) % 1;
        context.globalAlpha = fade;
        context.strokeStyle = `rgba(${accent},${1 - pulse})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(p.x, p.y, (city.hub ? 6 : 4.5) + pulse * (city.hub ? 18 : 14), 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = `rgb(${accent})`;
        context.beginPath();
        context.arc(p.x, p.y, city.hub ? 5 : 4, 0, Math.PI * 2);
        context.fill();

        // Label card: staggered entrance, then a gentle float
        const enter = still ? 1 : easeOut(clamp((seconds - .5 - i * .35) / .75));
        if (enter <= 0) { context.globalAlpha = 1; return; }
        const bob = still ? 0 : Math.sin(seconds * 1.1 + i * 1.7) * 2.2;
        const cx = p.x + city.ox * size * enter;
        const cy = p.y + city.oy * size * enter + bob;
        const name = locale === "ar" ? city.ar : city.en;
        const country = locale === "ar" ? city.arSub : city.enSub;

        const nameSize = city.hub ? title * 1.12 : title;
        context.font = `800 ${nameSize}px ${family}`;
        const nameWidth = context.measureText(name).width;
        context.font = `600 ${sub}px ${family}`;
        const subWidth = context.measureText(country).width;
        const w = Math.max(nameWidth, subWidth) + 30;
        const h = nameSize + sub + 18;
        const x = cx - w / 2;
        const y = cy - h / 2;

        context.globalAlpha = fade * enter;
        // Leader line with a dot at the card end
        const line = context.createLinearGradient(p.x, p.y, cx, cy);
        line.addColorStop(0, `rgba(${accent},.9)`);
        line.addColorStop(1, `rgba(${accent},.15)`);
        context.strokeStyle = line;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(p.x, p.y);
        context.lineTo(cx, cy);
        context.stroke();

        // Glass card
        context.save();
        context.shadowColor = `rgba(${accent},.45)`;
        context.shadowBlur = 18;
        pill(context, x, y, w, h, h / 2.6);
        context.fillStyle = "rgba(8,24,52,.78)";
        context.fill();
        context.restore();
        context.strokeStyle = `rgba(${accent},.7)`;
        context.lineWidth = 1.2;
        pill(context, x, y, w, h, h / 2.6);
        context.stroke();

        // Light sweep across the card
        if (!still) {
          context.save();
          pill(context, x, y, w, h, h / 2.6);
          context.clip();
          const sweep = ((seconds * .22 + i * .37) % 1.7) - .35;
          const sx = x + sweep * w * 1.6 - w * .3;
          const shine = context.createLinearGradient(sx, y, sx + w * .35, y + h);
          shine.addColorStop(0, "rgba(255,255,255,0)");
          shine.addColorStop(.5, "rgba(255,255,255,.18)");
          shine.addColorStop(1, "rgba(255,255,255,0)");
          context.fillStyle = shine;
          context.fillRect(x, y, w, h);
          context.restore();
        }

        context.font = `800 ${nameSize}px ${family}`;
        context.fillStyle = "#fff";
        context.fillText(name, cx, cy - sub * .5);
        context.font = `600 ${sub}px ${family}`;
        context.fillStyle = `rgb(${accent})`;
        context.fillText(country, cx, cy + nameSize * .5 + 1);
        context.globalAlpha = 1;
      });
      canvas!.dataset.ready = "true";
    }

    function loop(time: number) {
      draw(time);
      frame = !still && visible ? requestAnimationFrame(loop) : 0;
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      size = canvas!.clientWidth;
      canvas!.width = size * ratio;
      canvas!.height = size * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointer.tx = event.clientX / window.innerWidth - .5;
      pointer.ty = event.clientY / window.innerHeight - .5;
    }

    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !still && !frame) frame = requestAnimationFrame(loop);
    });
    watcher.observe(canvas);
    if (!still) window.addEventListener("pointermove", move);
    void document.fonts?.ready.then(() => draw(performance.now()));

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      visible = false;
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [locale]);

  return <canvas ref={ref} className={styles.globe} role="img" aria-label={names.join(" · ")} />;
}
