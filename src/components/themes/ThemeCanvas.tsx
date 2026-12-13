"use client";

import { useEffect, useRef } from "react";
import type { ThemeId } from "@/lib/themes/definitions";
import { paintThemeAtmosphere } from "@/lib/themes/atmosphere/painters";
import type { Pointer } from "@/lib/themes/atmosphere/noise";

type Props = {
  theme: ThemeId;
  reducedMotion: boolean;
};

/**
 * Atmosphere host — grain, vignette, dispatch to per-theme painters.
 * No clip-art objects. See DESIGN.md §10.
 */
export function ThemeCanvas({ theme, reducedMotion }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer: Pointer = { x: 0, y: 0, active: false };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);

    const resize = () => {
      const { innerWidth: w, innerHeight: h } = window;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const grain = document.createElement("canvas");
    const gctx = grain.getContext("2d")!;
    grain.width = 128;
    grain.height = 128;
    const img = gctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 105 + Math.random() * 55;
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 26 + Math.random() * 20;
    }
    gctx.putImageData(img, 0, 0);

    const read = (name: string, fallback: string) => {
      const v = getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
      return v || fallback;
    };

    const t0 = performance.now();

    const frame = (now: number) => {
      if (!running) return;
      const t = ((now - t0) / 1000) * (reducedMotion ? 0 : 1);
      const w = window.innerWidth;
      const h = window.innerHeight;

      paintThemeAtmosphere(theme, {
        ctx,
        w,
        h,
        t,
        accent: read("--accent", "#c9b896"),
        glow: read("--glow", "rgba(170,190,255,0.28)"),
        bg: read("--bg", "#07090f"),
        elevated: read("--bg-elevated", "#0e1420"),
        fg: read("--fg", "#ece8e0"),
        reducedMotion,
        pointer,
      });

      // Film grain (monochrome, screen-locked)
      const lightField =
        theme === "ink-paper" ||
        theme === "brutalist" ||
        theme === "arctic-ice" ||
        theme === "wheatfield";
      ctx.globalAlpha = lightField ? 0.1 : 0.065;
      const pattern = ctx.createPattern(grain, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalAlpha = 1;

      // Vignette — lighter on paper / light-heat fields
      const vigStrength = lightField ? 0.22 : 0.48;
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        Math.min(w, h) * 0.18,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(0,0,0,${vigStrength})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!reducedMotion) raf = requestAnimationFrame(frame);
    };

    frame(performance.now());
    if (reducedMotion) {
      // paint once
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [theme, reducedMotion]);

  return <canvas ref={ref} aria-hidden className="theme-canvas" />;
}
