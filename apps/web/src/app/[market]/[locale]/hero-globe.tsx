"use client";

import { useEffect, useRef } from "react";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";

type Point = [number, number, number];
type Poly = Array<[number, number]>; // [lon, lat]

type City = {
  lat: number; lon: number; ar: string; en: string; hub?: boolean;
  align: CanvasTextAlign; dx: number; dy: number;
};

/** Add a country here: one line. The first entry with hub:true is the origin of all routes. */
const CITIES: City[] = [
  { lat: 24.71, lon: 46.68, ar: "الرياض", en: "Riyadh", hub: true, align: "center", dx: 0, dy: 26 },
  { lat: 30.04, lon: 31.24, ar: "القاهرة", en: "Cairo", align: "right", dx: -12, dy: 4 },
  { lat: 25.2, lon: 55.27, ar: "دبي", en: "Dubai", align: "left", dx: 12, dy: 5 },
  { lat: 33.31, lon: 44.36, ar: "بغداد", en: "Baghdad", align: "center", dx: 0, dy: -14 },
  { lat: 32.89, lon: 13.19, ar: "ليبيا", en: "Libya", align: "right", dx: -12, dy: 4 }
];

const toPoint = (lat: number, lon: number): Point => {
  const a = (lat * Math.PI) / 180;
  const o = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
};
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const angleBetween = (a: Point, b: Point) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));

/** Coarse continent outlines [lon, lat] used only to place the dots. */
const LAND: Poly[] = [
  // Africa
  [[-17,21],[-17,15],[-12,7],[-8,4.5],[5,4.5],[9,4],[9,-1],[13,-6],[12,-17],[15,-27],[18,-34.5],[26,-34],[32,-28],[35,-24],[35,-19],[40,-15],[40,-10],[39,-5],[41,-1],[51,11.5],[44,11],[43,12.5],[38,18],[35,24],[32,30],[32.5,31.3],[25,31.8],[20,32],[19,30.3],[11,33],[10,37],[0,35.7],[-6,35.8],[-10,30],[-13,27.5]],
  // Europe
  [[-9,37],[-9,43.7],[-1.8,43.4],[-4.7,48.5],[1.5,50.9],[4,53],[8,54],[8.5,57.3],[10.5,57.7],[12.5,56],[14,54.5],[20,54.5],[21,57],[24,59.5],[30,60],[28,70],[40,67],[50,68],[60,69],[60,55],[50,47],[48,42],[40,43.5],[37.5,45.2],[33,44.5],[30,45.5],[28.7,41],[26,40],[24,38],[22,37],[20,40],[19,42],[13.5,45.5],[12.3,44.5],[16,41.5],[18.5,40],[16,38],[15.7,40],[12,42],[10,44],[8,44],[3.5,43.3],[0,39.5],[-2,36.8],[-5.3,36]],
  // Asia + Middle East + Arabia
  [[26,40],[26.5,36.8],[30,36.2],[36,36.5],[35.8,34],[34.9,32],[34.3,31.3],[34.9,29.5],[37,25],[39,21],[42.7,16],[43.2,12.7],[45,12.8],[49,14],[52.2,16],[55,17.5],[57.5,19],[59.8,22.5],[56.3,24.7],[56.4,26.2],[54,24.2],[51.6,24.3],[51.3,26],[50.2,26.5],[49.5,27.5],[48.5,30],[50,30.2],[51,28.8],[52.5,27.5],[54.5,26.5],[56.2,27.1],[57.2,25.8],[61.5,25.2],[66.5,25.4],[68.8,23.5],[70,21],[72.8,20],[73.5,16],[76.5,9],[77.5,8],[80,10],[80.2,15.5],[82,17],[87,21.5],[89,22],[92,21],[94,16],[97.5,16.5],[98,10],[99.5,7],[101,3],[103.5,1.5],[103,5],[100.5,13.5],[105,9],[109,11.5],[106.5,20],[108.5,21.8],[110,20.5],[117,23],[121,28],[122,31],[120.5,36.5],[122,40],[124,40],[125,39.5],[126.5,37],[126.5,34.5],[129.3,35.2],[129.5,37],[128,40],[131,43],[138,47],[141,53],[150,59.5],[160,61.5],[170,64],[180,65],[180,69],[160,70],[140,72],[113,73.5],[100,77],[80,73],[68,69],[60,69],[60,55],[50,47],[48,42],[41.5,41.5],[35,42],[28.7,41.2]],
  // North America
  [[-168,66],[-160,71],[-140,70],[-120,70],[-95,72],[-82,69],[-80,63],[-94,59],[-93,57],[-82,55],[-79,51],[-78,62],[-65,60],[-62,56],[-56,52],[-60,47],[-66,45],[-70,43],[-76,39],[-76,35],[-81,31],[-80,26],[-82,27],[-84,30],[-90,29.5],[-97,27],[-97.5,22],[-94,18.5],[-90,21],[-87,21.5],[-88,16],[-83.5,15],[-83.5,10.5],[-80,9],[-77.5,8.5],[-79,7.5],[-82.5,8],[-86,11],[-87.5,13],[-92,14.5],[-96,15.8],[-105,20],[-106,23],[-112,29],[-115,30],[-110,23],[-112,25],[-117,32.5],[-120.5,34.5],[-124,40],[-124.5,48],[-130,54],[-135,58],[-148,60],[-152,59],[-158,57],[-165,54.5],[-158,59],[-162,63],[-166,62]],
  // South America
  [[-77.5,8.5],[-72,12],[-62,10.5],[-52,5],[-50,0],[-44,-2.5],[-35,-5.5],[-38,-13],[-39,-18],[-41,-22],[-48,-26],[-48.5,-28],[-53,-34],[-58,-35],[-57,-38],[-62,-39],[-65,-41],[-64,-45],[-67.5,-46.5],[-66,-48],[-69,-51],[-68.5,-53],[-72,-53],[-75,-47],[-73.5,-40],[-71.5,-30],[-70.5,-18],[-76,-14],[-81,-5],[-80,-1.5],[-78,2]],
  // Australia
  [[114,-22],[122,-18],[129,-15],[131,-12],[137,-12],[136,-15],[140,-17.5],[142,-10.5],[146,-19],[153,-26],[151,-34],[150,-37.5],[144,-38.5],[138,-35.5],[135,-34.5],[131,-31.5],[124,-33.5],[115,-34],[115,-31],[114,-26]],
  // Greenland, UK, Japan, Sumatra, Borneo, Java, Madagascar
  [[-55,60],[-43,60],[-20,70],[-20,80],[-60,82],[-72,78],[-58,70]],
  [[-5,50],[1.5,51],[0,53],[-2,56],[-3,58.5],[-6,58],[-5,55],[-3,54],[-4.5,53]],
  [[130,31],[132,34],[135,34],[140,35.5],[142,39.5],[141.5,45],[140,41],[139.5,38],[136,36.5],[132,35.5],[130,33]],
  [[95,5.5],[98,4],[104,-1],[106,-6],[102,-4],[97,1]],
  [[109,1],[111,2],[117,7],[119,5],[118,1],[116,-4],[110,-3]],
  [[105.5,-6.5],[114.5,-7.5],[114,-8.7],[106,-7.5]],
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]]
];

const BOXES = LAND.map((poly) => {
  const lons = poly.map((p) => p[0]);
  const lats = poly.map((p) => p[1]);
  return [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)] as const;
});

function inside(lon: number, lat: number, poly: Poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

type Dot = { p: Point; glow: number };

function buildLand(step: number, cityPoints: Point[]) {
  const base: Dot[] = [];
  const lit: Dot[] = [];
  let row = 0;
  for (let lat = -58; lat <= 80; lat += step, row++) {
    const stepLon = step / Math.max(Math.cos((lat * Math.PI) / 180), .2);
    for (let lon = -180 + (row % 2) * (stepLon / 2); lon < 180; lon += stepLon) {
      const onLand = LAND.some((poly, i) => {
        const [x0, x1, y0, y1] = BOXES[i];
        return lon >= x0 && lon <= x1 && lat >= y0 && lat <= y1 && inside(lon, lat, poly);
      });
      if (!onLand) continue;
      const p = toPoint(lat, lon);
      let glow = 0;
      for (const c of cityPoints) glow = Math.max(glow, 1 - angleBetween(p, c) / .16);
      (glow > 0 ? lit : base).push({ p, glow });
    }
  }
  return { base, lit };
}

/** Point on the great circle between two cities, lifted above the surface. */
function along(from: Point, to: Point, lift: number, t: number): Point {
  const dot = from[0] * to[0] + from[1] * to[1] + from[2] * to[2];
  const angle = Math.acos(clamp(dot, -1, 1));
  const a = Math.sin((1 - t) * angle) / Math.sin(angle);
  const b = Math.sin(t * angle) / Math.sin(angle);
  const height = 1 + Math.sin(Math.PI * t) * lift;
  return [0, 1, 2].map((i) => (from[i] * a + to[i] * b) * height) as Point;
}

export default function HeroGlobe({ locale }: { locale: LocaleCode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const names = CITIES.map((city) => (locale === "ar" ? city.ar : city.en));

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const light = window.innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    const cityPoints = CITIES.map((c) => toPoint(c.lat, c.lon));
    const hubIndex = Math.max(0, CITIES.findIndex((c) => c.hub));
    const { base, lit } = buildLand(light ? 3.6 : 2.5, cityPoints);

    const pairs: Array<[number, number]> = [];
    CITIES.forEach((_, i) => { if (i !== hubIndex) pairs.push([hubIndex, i]); });
    pairs.push([1, 4]); // Cairo – Libya
    const routes = pairs.map(([a, b]) => ({
      from: cityPoints[a], to: cityPoints[b], hub: a === hubIndex,
      lift: .06 + angleBetween(cityPoints[a], cityPoints[b]) * .16
    }));

    let size = 0;
    let frame = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function draw(time: number) {
      if (!context || !size) return;
      pointer.x += (pointer.tx - pointer.x) * .05;
      pointer.y += (pointer.ty - pointer.y) * .05;
      const seconds = still ? 0 : time / 1000;
      // Centered on longitude 34°E so Libya and the Gulf both stay in view.
      const yaw = (-34 * Math.PI) / 180 + Math.sin(seconds * .2) * .3 + pointer.x * .5;
      const pitch = .42 + pointer.y * .25;
      const radius = size * .39;
      const c = size / 2;

      const project = ([x, y, z]: Point) => {
        const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
        const z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
        const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
        const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
        const scale = 1 + z2 * .06;
        return { x: c + x1 * radius * scale, y: c - y2 * radius * scale, z: z2 };
      };

      context.clearRect(0, 0, size, size);

      // Atmosphere glow
      const halo = context.createRadialGradient(c, c, radius * .92, c, c, radius * 1.35);
      halo.addColorStop(0, "rgba(70,150,255,.30)");
      halo.addColorStop(1, "rgba(70,150,255,0)");
      context.fillStyle = halo;
      context.fillRect(0, 0, size, size);

      // Ocean disc
      const ocean = context.createRadialGradient(c - radius * .3, c - radius * .35, radius * .1, c, c, radius);
      ocean.addColorStop(0, "rgba(34,96,176,.55)");
      ocean.addColorStop(1, "rgba(6,22,52,.88)");
      context.fillStyle = ocean;
      context.beginPath();
      context.arc(c, c, radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(140,200,255,.38)";
      context.lineWidth = 1.2;
      context.stroke();

      // Land dots
      context.fillStyle = "rgb(150,195,245)";
      for (const dot of base) {
        const p = project(dot.p);
        if (p.z <= .02) continue;
        context.globalAlpha = .16 + p.z * .55;
        context.beginPath();
        context.arc(p.x, p.y, .9 + p.z * .9, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = "rgb(110,230,212)";
      for (const dot of lit) {
        const p = project(dot.p);
        if (p.z <= .02) continue;
        context.globalAlpha = clamp((.35 + p.z * .6) * (.55 + dot.glow * .45));
        context.beginPath();
        context.arc(p.x, p.y, (1.1 + p.z * 1.1) * (1 + dot.glow * .25), 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      // Routes (only the visible side of the globe)
      routes.forEach((route, index) => {
        context.beginPath();
        let pen = false;
        for (let step = 0; step <= 48; step++) {
          const p = project(along(route.from, route.to, route.lift, step / 48));
          if (p.z < -.02) { pen = false; continue; }
          if (pen) context.lineTo(p.x, p.y); else context.moveTo(p.x, p.y);
          pen = true;
        }
        context.strokeStyle = route.hub ? "rgba(212,175,55,.8)" : "rgba(110,230,212,.45)";
        context.lineWidth = route.hub ? 1.6 : 1;
        context.stroke();
        const head = project(along(route.from, route.to, route.lift, still ? .5 : (seconds * .2 + index * .21) % 1));
        if (head.z > 0) {
          context.fillStyle = "#ffe8a3";
          context.shadowColor = "#d4af37";
          context.shadowBlur = 14;
          context.beginPath();
          context.arc(head.x, head.y, route.hub ? 3 : 2.2, 0, Math.PI * 2);
          context.fill();
          context.shadowBlur = 0;
        }
      });

      // Cities + labels
      const fontSize = Math.max(12, size * .028);
      const family = getComputedStyle(canvas!).fontFamily;
      CITIES.forEach((city, i) => {
        const p = project(cityPoints[i]);
        if (p.z < .05) return;
        const fade = clamp(p.z * 4);
        const color = city.hub ? "#d4af37" : "#6ee6d4";
        const pulse = still ? .4 : (seconds * .6 + i * .2) % 1;
        context.globalAlpha = fade;
        context.strokeStyle = city.hub ? `rgba(212,175,55,${1 - pulse})` : `rgba(110,230,212,${1 - pulse})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(p.x, p.y, (city.hub ? 6 : 4) + pulse * (city.hub ? 18 : 13), 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = color;
        context.beginPath();
        context.arc(p.x, p.y, city.hub ? 5 : 3.6, 0, Math.PI * 2);
        context.fill();

        context.font = `700 ${city.hub ? fontSize * 1.1 : fontSize}px ${family}`;
        context.textAlign = city.align;
        context.lineJoin = "round";
        context.lineWidth = 4;
        context.strokeStyle = "rgba(4,16,38,.85)";
        const label = locale === "ar" ? city.ar : city.en;
        context.strokeText(label, p.x + city.dx, p.y + city.dy);
        context.fillStyle = "#fff";
        context.fillText(label, p.x + city.dx, p.y + city.dy);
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
