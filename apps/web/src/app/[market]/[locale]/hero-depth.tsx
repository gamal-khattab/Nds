"use client";

import { useEffect } from "react";

/**
 * Pointer parallax for the hero. It only writes two CSS variables (--px, --py);
 * the motion itself lives in home.module.css. Off for reduced motion and touch.
 */
export default function HeroDepth() {
  useEffect(() => {
    const hero = document.getElementById("top");
    if (!hero) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const loop = () => {
      x += (tx - x) * .08;
      y += (ty - y) * .08;
      hero.style.setProperty("--px", x.toFixed(3));
      hero.style.setProperty("--py", y.toFixed(3));
      frame = Math.abs(tx - x) > .001 || Math.abs(ty - y) > .001 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(loop); };
    const move = (event: PointerEvent) => {
      const box = hero.getBoundingClientRect();
      tx = ((event.clientX - box.left) / box.width - .5) * 2;
      ty = ((event.clientY - box.top) / box.height - .5) * 2;
      kick();
    };
    const leave = () => { tx = 0; ty = 0; kick(); };

    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    return () => {
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
