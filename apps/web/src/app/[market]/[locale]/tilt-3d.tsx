"use client";

import { useEffect } from "react";

/**
 * 3D tilt for cards marked with [data-tilt]. Only writes CSS variables
 * (--ax, --ay, --az, --aa) read by the global `rotate` rule. Mouse only; off for reduced motion.
 */
export default function Tilt3D() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const root = document.querySelector<HTMLElement>("main[data-home]");
    if (!root) return;

    let active: HTMLElement | null = null;
    const reset = (element: HTMLElement) => {
      element.style.transition = "rotate .45s ease-out";
      element.style.setProperty("--az", "1");
      element.style.setProperty("--aa", "0deg");
      window.setTimeout(() => element.style.removeProperty("transition"), 480);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const element = (event.target as Element).closest<HTMLElement>("[data-tilt]");
      if (active && active !== element) { reset(active); active = null; }
      if (!element) return;
      active = element;
      const box = element.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - .5;
      const py = (event.clientY - box.top) / box.height - .5;
      element.style.removeProperty("transition");
      element.style.setProperty("--ax", String(-py * 2));
      element.style.setProperty("--ay", String(px * 2));
      element.style.setProperty("--az", "0");
      element.style.setProperty("--aa", `${(Math.hypot(px, py) * 14).toFixed(2)}deg`);
    };
    const leave = () => { if (active) { reset(active); active = null; } };

    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, []);

  return null;
}
