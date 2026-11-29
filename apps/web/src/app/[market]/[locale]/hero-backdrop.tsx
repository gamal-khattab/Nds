"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { HeroAppearance } from "@/lib/appearance-shared";

/** Background image + overlay for the home hero. Optional gentle parallax, off for reduced motion. */
export default function HeroBackdrop({ look }: { look: HeroAppearance }) {
  const media = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = media.current;
    const hero = node?.closest<HTMLElement>("[data-hero]");
    if (!node || !hero || !look.bg.parallax) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const shift = Math.min(Math.max(window.scrollY * 0.22, 0), hero.offsetHeight * 0.04);
      node.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      node.style.transform = "";
    };
  }, [look.bg.parallax, look.bg.src]);

  return (
    <div className="hx-bg" aria-hidden="true">
      <div className="hx-media" ref={media} style={{ filter: look.bg.blur ? `blur(${look.bg.blur}px)` : undefined }}>
        <Image src={look.bg.src} alt="" fill priority sizes="100vw" quality={80} style={{ objectFit: "cover", objectPosition: `${look.bg.posX}% ${look.bg.posY}%` }} />
      </div>
      <div className="hx-shade" />
    </div>
  );
}
