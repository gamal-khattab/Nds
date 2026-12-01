"use client";

import { useEffect } from "react";

/** Page-wide polish: scroll progress bar, pointer spotlight + tilt, staggered reveal of existing sections. */
export default function FxLayer() {
  useEffect(() => {
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    root.classList.add("nx-js");

    const bar = document.createElement("div");
    bar.className = "nx-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = root.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const spot = ".nx-card,.nx-metric,.nx-logo,.nx-feat li,.nx-term,.sx-ch";
    let tilted: HTMLElement | null = null;
    const reset = (el: HTMLElement | null) => {
      el?.style.setProperty("--rx", "0deg");
      el?.style.setProperty("--ry", "0deg");
    };
    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest?.(spot) as HTMLElement | null;
      if (tilted && tilted !== el) { reset(tilted); tilted = null; }
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = event.clientX - r.left;
      const y = event.clientY - r.top;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      if (el.classList.contains("nx-card")) {
        el.style.setProperty("--rx", `${(x / r.width - .5) * 9}deg`);
        el.style.setProperty("--ry", `${-(y / r.height - .5) * 9}deg`);
        tilted = el;
      }
    };
    if (fine && !calm) window.addEventListener("pointermove", onMove, { passive: true });

    let io: IntersectionObserver | null = null;
    if (!calm && "IntersectionObserver" in window) {
      const items = document.querySelectorAll<HTMLElement>('[class*="timeline"] li,[class*="sectorTabs"] > *');
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          io?.unobserve(el);
          el.setAttribute("data-nx-in", "");
          window.setTimeout(() => { el.removeAttribute("data-nx-pre"); el.removeAttribute("data-nx-in"); el.style.removeProperty("--nx-d"); }, 1500);
        });
      }, { threshold: .2, rootMargin: "0px 0px -6% 0px" });
      items.forEach((el, i) => {
        el.setAttribute("data-nx-pre", "");
        el.style.setProperty("--nx-d", `${(i % 8) * 70}ms`);
        io?.observe(el);
      });
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      io?.disconnect();
      bar.remove();
      root.classList.remove("nx-js");
      document.querySelectorAll("[data-nx-pre]").forEach((el) => { el.removeAttribute("data-nx-pre"); el.removeAttribute("data-nx-in"); });
    };
  }, []);

  return null;
}
