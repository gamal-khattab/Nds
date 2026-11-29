"use client";

import { useEffect } from "react";

/** Soft light that follows the mouse over the home page. Off for touch and reduced motion. */
export default function SiteFx() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      root.style.setProperty("--gx", `${x}px`);
      root.style.setProperty("--gy", `${y}px`);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", move, { passive: true });
    root.dataset.fx = "on";
    return () => {
      window.removeEventListener("pointermove", move);
      delete root.dataset.fx;
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <div className="sfx-glow" aria-hidden="true" />;
}
