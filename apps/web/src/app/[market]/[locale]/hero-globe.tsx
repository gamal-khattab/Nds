"use client";

import { useEffect, useRef } from "react";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";

type Point = [number, number, number];

const toPoint = (lat: number, lon: number): Point => {
  const a = (lat * Math.PI) / 180;
  const o = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
};

const riyadhPoint = toPoint(24.71, 46.68);
const cairoPoint = toPoint(30.04, 31.24);
// Decorative data lines from the two hubs outwards.
const routes: Array<[Point, Point, number]> = [
  [cairoPoint, riyadhPoint, .22],
  [cairoPoint, toPoint(50, 6), .2],
  [cairoPoint, toPoint(2, 14), .16],
  [riyadhPoint, toPoint(19, 73), .2],
  [riyadhPoint, toPoint(52, 62), .18]
];

/** Point on the great circle between two cities, lifted above the surface. */
function along([from, to, lift]: [Point, Point, number], t: number): Point {
  const dot = from[0] * to[0] + from[1] * to[1] + from[2] * to[2];
  const angle = Math.acos(Math.min(1, Math.max(-1, dot)));
  const a = Math.sin((1 - t) * angle) / Math.sin(angle);
  const b = Math.sin(t * angle) / Math.sin(angle);
  const height = 1 + Math.sin(Math.PI * t) * lift;
  return [0, 1, 2].map((i) => (from[i] * a + to[i] * b) * height) as Point;
}

export default function HeroGlobe({ locale }: { locale: LocaleCode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const riyadh = locale === "ar" ? "الرياض" : "Riyadh";
  const cairo = locale === "ar" ? "القاهرة" : "Cairo";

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
      // Sways around longitude 39°E so both cities stay in view.
      const yaw = (-39 * Math.PI) / 180 + Math.sin(seconds * .22) * .38 + pointer.x * .5;
      const pitch = .38 + pointer.y * .3;
      const spin = seconds * .09;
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

      routes.forEach((route, index) => {
        context.beginPath();
        for (let step = 0; step <= 40; step++) {
          const p = project(along(route, step / 40), yaw);
          if (step) context.lineTo(p.x, p.y); else context.moveTo(p.x, p.y);
        }
        context.strokeStyle = index ? "rgba(212,175,55,.35)" : "rgba(212,175,55,.95)";
        context.lineWidth = index ? 1 : 2;
        context.stroke();
        const head = project(along(route, still ? .5 : (seconds * .22 + index * .23) % 1), yaw);
        context.fillStyle = "#ffe8a3";
        context.shadowColor = "#d4af37";
        context.shadowBlur = 14;
        context.beginPath();
        context.arc(head.x, head.y, index ? 2.2 : 3.6, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      });

      context.font = `700 ${Math.max(12, size * .028)}px ${getComputedStyle(canvas!).fontFamily}`;
      context.textAlign = "center";
      ([[cairoPoint, cairo, -18], [riyadhPoint, riyadh, 28]] as const).forEach(([point, name, offset]) => {
        const p = project(point, yaw);
        const pulse = still ? .4 : (seconds * .6) % 1;
        context.strokeStyle = `rgba(212,175,55,${1 - pulse})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(p.x, p.y, 6 + pulse * 18, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = "#d4af37";
        context.beginPath();
        context.arc(p.x, p.y, 5, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#fff";
        context.fillText(name, p.x, p.y + offset);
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
  }, [riyadh, cairo]);

  return <canvas ref={ref} className={styles.globe} role="img" aria-label={`${riyadh} · ${cairo}`} />;
}
