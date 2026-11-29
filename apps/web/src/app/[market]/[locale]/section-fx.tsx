"use client";

import { useEffect } from "react";

/** Counts the impact numbers up the first time they scroll into view. */
export default function SectionFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const restore: Array<() => void> = [];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const node = Array.from(entry.target.childNodes).find((child) => child.nodeType === 3 && /\d/.test(child.nodeValue ?? ""));
        if (!node) continue;
        const text = node.nodeValue ?? "";
        const target = Number(text.match(/\d+/)![0]);
        let frame = 0;
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / 1600);
          node.nodeValue = t < 1 ? text.replace(/\d+/, String(Math.round(target * (1 - (1 - t) ** 3)))) : text;
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        restore.push(() => { cancelAnimationFrame(frame); node.nodeValue = text; });
      }
    }, { threshold: .6 });
    document.querySelectorAll("main[data-home] > dl dd").forEach((element) => observer.observe(element));
    return () => { observer.disconnect(); restore.forEach((undo) => undo()); };
  }, []);

  return null;
}
