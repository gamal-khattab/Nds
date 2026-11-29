"use client";

import { useEffect } from "react";

const SPOT = ".stat-card, .dashboard-card, .overview-banner, .pages-library-card, .leads-module, .ov-card, .ov-hero, .ov-orb";
const TILT = ".stat-card, .overview-banner, .ov-kpi, .ov-orb";

/**
 * Pointer effects for the admin shell. It only writes CSS variables
 * (--sx/--sy, --mx/--my, --px/--py); all motion lives in admin-3d.css.
 * Off for reduced motion and touch.
 */
export default function AdminFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let last: PointerEvent | null = null;
    let tilted: HTMLElement | null = null;

    const clearTilt = (element: HTMLElement) => {
      element.style.removeProperty("--px");
      element.style.removeProperty("--py");
    };

    const update = () => {
      frame = 0;
      const event = last;
      last = null;
      if (!event || !(event.target instanceof Element)) return;
      const target = event.target;
      if (!target.closest(".admin-shell")) return;

      const sidebar = target.closest<HTMLElement>(".admin-sidebar");
      if (sidebar) {
        const box = sidebar.getBoundingClientRect();
        sidebar.style.setProperty("--sx", `${event.clientX - box.left}px`);
        sidebar.style.setProperty("--sy", `${event.clientY - box.top}px`);
      }

      const spot = target.closest<HTMLElement>(SPOT);
      if (spot) {
        const box = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${event.clientX - box.left}px`);
        spot.style.setProperty("--my", `${event.clientY - box.top}px`);
      }

      const tilt = target.closest<HTMLElement>(TILT);
      if (tilted && tilted !== tilt) {
        clearTilt(tilted);
        tilted = null;
      }
      if (tilt) {
        const box = tilt.getBoundingClientRect();
        tilt.style.setProperty("--px", String(((event.clientX - box.left) / box.width - 0.5) * 2));
        tilt.style.setProperty("--py", String(((event.clientY - box.top) / box.height - 0.5) * 2));
        tilted = tilt;
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      last = event;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const leave = () => {
      if (tilted) {
        clearTilt(tilted);
        tilted = null;
      }
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
