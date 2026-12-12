"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/themes/ThemeProvider";

/** Subtle cursor-reactive field — magnetic dust, not a gimmick trail. */
export function CursorField({ enabled = true }: { enabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useTheme();

  useEffect(() => {
    if (!enabled || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let mx = -999;
    let my = -999;
    let smx = -999;
    let smy = -999;
    const particles = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0,
      vy: 0,
      r: 0.5 + Math.random() * 1.2,
      drift: Math.random() * Math.PI * 2,
    }));

    const accent = () => {
      const raw = getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim();
      return raw || "#c9b896";
    };

    const hexToRgb = (hex: string): [number, number, number] => {
      const m = hex.replace("#", "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (!m) return [200, 190, 160];
      let h = m[1];
      if (h.length === 3) h = h.split("").map((c) => c + c).join("");
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
      ];
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.floor(innerWidth * dpr);
      canvas.height = Math.floor(innerHeight * dpr);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(32, now - last) / 16.67; // normalize to ~60fps steps
      last = now;
      const w = innerWidth;
      const h = innerHeight;
      // ease cursor for wash (restrained lag)
      if (smx < 0) {
        smx = mx;
        smy = my;
      } else {
        smx += (mx - smx) * 0.12 * dt;
        smy += (my - smy) * 0.12 * dt;
      }
      ctx.clearRect(0, 0, w, h);
      const [ar, ag, ab] = hexToRgb(accent());
      for (const p of particles) {
        const px = p.x * w;
        const py = p.y * h;
        const dx = mx - px;
        const dy = my - py;
        const dist = Math.hypot(dx, dy) || 1;
        // soft attract within radius; no hard snap
        if (dist < 220) {
          const force = (1 - dist / 220) * 0.55;
          p.vx += (dx / dist) * force * 0.035 * dt;
          p.vy += (dy / dist) * force * 0.035 * dt;
        }
        // slow ambient drift
        p.vx += Math.sin(now / 4000 + p.drift) * 0.004 * dt;
        p.vy += Math.cos(now / 4500 + p.drift) * 0.004 * dt;
        p.vx *= Math.pow(0.9, dt);
        p.vy *= Math.pow(0.9, dt);
        p.x = (p.x * w + p.vx) / w;
        p.y = (p.y * h + p.vy) / h;
        if (p.x < 0 || p.x > 1) p.vx *= -0.6;
        if (p.y < 0 || p.y > 1) p.vy *= -0.6;
        p.x = Math.max(0, Math.min(1, p.x));
        p.y = Math.max(0, Math.min(1, p.y));
        const a = Math.max(0.03, 0.28 - dist / 1100);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${a})`;
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mx > 0) {
        const g = ctx.createRadialGradient(smx, smy, 0, smx, smy, 160);
        g.addColorStop(0, `rgba(${ar},${ag},${ab},0.055)`);
        g.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(smx - 160, smy - 160, 320, 320);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [enabled, reducedMotion, theme]);

  if (!enabled || reducedMotion) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="cursor-field"
    />
  );
}
