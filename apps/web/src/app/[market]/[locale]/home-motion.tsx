"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the home page: everything is readable without it,
 * and it stays off for visitors who ask for reduced motion.
 */
export default function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("main[data-home]");
    if (!root) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tracked = Array.from(root.querySelectorAll<HTMLElement>("[data-progress]"));
    let frame = 0;

    function measure() {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      root!.style.setProperty("--page-progress", String(scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0));
      root!.toggleAttribute("data-scrolled", window.scrollY > 24);
      for (const element of tracked) {
        const box = element.getBoundingClientRect();
        const progress = (window.innerHeight * .72 - box.top) / box.height;
        element.style.setProperty("--progress", String(still ? 1 : Math.min(1, Math.max(0, progress))));
      }
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    let observer: IntersectionObserver | null = null;
    if (!still) {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer?.unobserve(entry.target);
        }
      }, { rootMargin: "0px 0px -8% 0px" });
      for (const element of root.querySelectorAll("[data-reveal]")) {
        // Content already on screen must not flash out and back in.
        if (element.getBoundingClientRect().top < window.innerHeight) element.setAttribute("data-shown", "");
        else observer.observe(element);
      }
      root.setAttribute("data-motion", "");
    }

    function onPointer(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target = event.target as Element;
      const spot = target.closest<HTMLElement>("[data-spot]");
      if (spot) {
        const box = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${event.clientX - box.left}px`);
        spot.style.setProperty("--my", `${event.clientY - box.top}px`);
      }
      if (still) return;
      const magnet = target.closest<HTMLElement>("[data-magnetic]");
      if (magnet) {
        const box = magnet.getBoundingClientRect();
        magnet.style.translate = `${(event.clientX - box.left - box.width / 2) * .18}px ${(event.clientY - box.top - box.height / 2) * .3}px`;
      }
    }
    function onLeave(event: Event) {
      const target = event.target as HTMLElement;
      if (target.matches?.("[data-magnetic]")) target.style.translate = "";
    }
    root.addEventListener("pointermove", onPointer);
    root.addEventListener("pointerleave", onLeave, true);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeEventListener("pointermove", onPointer);
      root.removeEventListener("pointerleave", onLeave, true);
      root.removeAttribute("data-motion");
      observer?.disconnect();
    };
  }, []);

  return null;
}
