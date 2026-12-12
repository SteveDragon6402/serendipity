"use client";

import { useEffect, useRef } from "react";
import type { ThemeId } from "@/lib/themes/definitions";

type Props = {
  theme: ThemeId;
  reducedMotion: boolean;
};

/**
 * Generative canvas backgrounds — one visual language per theme.
 * Drawn with 2D canvas for speed; no stock imagery.
 */
export function ThemeCanvas({ theme, reducedMotion }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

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

    const stars = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.2,
      tw: Math.random() * Math.PI * 2,
    }));

    const drops = Array.from({ length: 60 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.3 + Math.random() * 0.8,
      len: 8 + Math.random() * 18,
    }));

    const leaves = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      a: Math.random() * Math.PI * 2,
      s: 0.4 + Math.random() * 0.8,
    }));

    const t0 = performance.now();

    const draw = (now: number) => {
      if (!running) return;
      const t = (now - t0) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const motion = reducedMotion ? 0 : 1;

      ctx.clearRect(0, 0, w, h);

      const paint = painters[theme] || painters.celestial;
      paint(ctx, {
        w,
        h,
        t: t * motion,
        stars,
        drops,
        leaves,
        reducedMotion,
      });

      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };

    draw(performance.now());
    if (reducedMotion) {
      // single frame already drawn
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [theme, reducedMotion]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="theme-canvas"
    />
  );
}

type Frame = {
  w: number;
  h: number;
  t: number;
  stars: { x: number; y: number; r: number; tw: number }[];
  drops: { x: number; y: number; s: number; len: number }[];
  leaves: { x: number; y: number; a: number; s: number }[];
  reducedMotion: boolean;
};

const painters: Record<ThemeId, (ctx: CanvasRenderingContext2D, f: Frame) => void> = {
  celestial(ctx, { w, h, t, stars }) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.5, h * 0.85);
    g.addColorStop(0, "#152038");
    g.addColorStop(0.55, "#0a101c");
    g.addColorStop(1, "#05070d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (const s of stars) {
      const a = 0.35 + Math.sin(t * 1.2 + s.tw) * 0.35;
      ctx.beginPath();
      ctx.fillStyle = `rgba(230,235,255,${a})`;
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // orbits
    ctx.strokeStyle = "rgba(201,184,150,0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.42, w * (0.18 + i * 0.1), h * (0.1 + i * 0.06), t * 0.03 + i, 0, Math.PI * 2);
      ctx.stroke();
      const ang = t * (0.2 + i * 0.05) + i;
      const rx = w * (0.18 + i * 0.1);
      const ry = h * (0.1 + i * 0.06);
      ctx.beginPath();
      ctx.fillStyle = "rgba(201,184,150,0.7)";
      ctx.arc(w * 0.5 + Math.cos(ang) * rx, h * 0.42 + Math.sin(ang) * ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  ocean(ctx, { w, h, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0a2a38");
    g.addColorStop(1, "#020b12");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(94,196,192,${0.08 + i * 0.03})`;
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= w; x += 8) {
        const y =
          h * (0.35 + i * 0.1) +
          Math.sin(x * 0.01 + t * (0.6 + i * 0.1) + i) * (10 + i * 4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // phosphorescent dots
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97) % w) + Math.sin(t + i) * 8;
      const y = ((i * 53) % h) * 0.7 + h * 0.25;
      ctx.fillStyle = `rgba(120,220,210,${0.15 + (Math.sin(t + i) + 1) * 0.1})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  forest(ctx, { w, h, t, leaves }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1a3320");
    g.addColorStop(1, "#07100a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // trunks
    for (let i = 0; i < 9; i++) {
      const x = (w / 9) * i + 20;
      ctx.fillStyle = `rgba(20,40,24,${0.4 + (i % 3) * 0.1})`;
      ctx.fillRect(x, h * 0.25, 18 + (i % 4) * 6, h);
    }
    for (const L of leaves) {
      const x = ((L.x + t * 0.02 * L.s) % 1) * w;
      const y = ((L.y + Math.sin(t + L.a) * 0.02) % 1) * h;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(L.a + t * 0.2);
      ctx.fillStyle = "rgba(163,194,107,0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * L.s, 3 * L.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },

  "desert-dusk"(ctx, { w, h, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3a1d28");
    g.addColorStop(0.45, "#8a4a32");
    g.addColorStop(1, "#1a0d0a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(224,138,77,0.25)";
    ctx.beginPath();
    ctx.arc(w * 0.75, h * 0.28, 48 + Math.sin(t * 0.3) * 4, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(40,18,12,${0.35 + i * 0.1})`;
      const base = h * (0.55 + i * 0.08);
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) {
        const y = base + Math.sin(x * 0.008 + i + t * 0.05) * 18;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.fill();
    }
  },

  "rain-glass"(ctx, { w, h, t, drops }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#2a3340");
    g.addColorStop(1, "#10141a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(180,200,220,0.05)";
    ctx.fillRect(0, 0, w, h);
    for (const d of drops) {
      const y = ((d.y + t * d.s * 0.15) % 1) * h;
      const x = d.x * w + Math.sin(t + d.y) * 4;
      ctx.strokeStyle = "rgba(190,210,230,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 1, y + d.len);
      ctx.stroke();
    }
  },

  "tokyo-neon"(ctx, { w, h, t }) {
    ctx.fillStyle = "#080510";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      const x = ((i * 137) % w) + Math.sin(t * 0.4 + i) * 6;
      const y = 40 + ((i * 89) % (h * 0.7));
      const col = i % 2 === 0 ? "255,79,216" : "80,220,255";
      ctx.fillStyle = `rgba(${col},${0.08 + (Math.sin(t + i) + 1) * 0.06})`;
      ctx.fillRect(x, y, 8 + (i % 5) * 10, 28 + (i % 4) * 18);
      ctx.fillStyle = `rgba(${col},0.55)`;
      ctx.fillRect(x, y, 2, 28 + (i % 4) * 18);
    }
    // wet street reflection
    const rg = ctx.createLinearGradient(0, h * 0.7, 0, h);
    rg.addColorStop(0, "rgba(255,79,216,0)");
    rg.addColorStop(1, "rgba(80,220,255,0.08)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
  },

  "ink-paper"(ctx, { w, h, t }) {
    ctx.fillStyle = "#f1ece3";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(28,26,23,0.06)";
    for (let y = 48; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(w - 48, y);
      ctx.stroke();
    }
    // ink bloom
    ctx.beginPath();
    ctx.fillStyle = "rgba(20,18,16,0.06)";
    ctx.arc(w * 0.7, h * 0.3, 80 + Math.sin(t * 0.2) * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = "rgba(20,18,16,0.25)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * (0.25 + i * 0.08));
      ctx.bezierCurveTo(
        w * 0.3,
        h * (0.2 + i * 0.08) + Math.sin(t + i) * 10,
        w * 0.5,
        h * (0.35 + i * 0.05),
        w * 0.72,
        h * (0.28 + i * 0.07)
      );
      ctx.stroke();
    }
  },

  botanical(ctx, { w, h, t, leaves }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#243528");
    g.addColorStop(1, "#101a12");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = (w / 12) * i + 10;
      ctx.strokeStyle = "rgba(210,192,122,0.2)";
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + Math.sin(t + i) * 20, h * 0.5, x + 10, h * 0.15);
      ctx.stroke();
    }
    for (const L of leaves) {
      const x = L.x * w;
      const y = ((L.y + t * 0.01) % 1) * h;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(L.a);
      ctx.fillStyle = "rgba(180,200,120,0.25)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 * L.s, 4 * L.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },

  aurora(ctx, { w, h, t, stars }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0b1220");
    g.addColorStop(1, "#05070f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const s of stars.slice(0, 80)) {
      ctx.fillStyle = `rgba(220,230,255,${0.3 + Math.sin(t + s.tw) * 0.2})`;
      ctx.fillRect(s.x * w, s.y * h * 0.6, 1.5, 1.5);
    }
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const hue = i % 2 === 0 ? "109,255,181" : "120,160,255";
      ctx.fillStyle = `rgba(${hue},0.08)`;
      ctx.moveTo(0, h * 0.2);
      for (let x = 0; x <= w; x += 10) {
        const y =
          h * (0.2 + i * 0.05) +
          Math.sin(x * 0.01 + t * 0.4 + i) * 40 +
          Math.sin(x * 0.003 + t * 0.2) * 20;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
    }
  },

  "candlelit-library"(ctx, { w, h, t }) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.7, 20, w * 0.5, h * 0.5, h * 0.8);
    g.addColorStop(0, "#3a2414");
    g.addColorStop(1, "#0c0805");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // shelf lines
    for (let i = 0; i < 6; i++) {
      const y = h * 0.2 + i * 40;
      ctx.fillStyle = "rgba(80,50,25,0.35)";
      ctx.fillRect(40, y, w - 80, 8);
      for (let b = 0; b < 20; b++) {
        ctx.fillStyle = `rgba(${100 + b * 5},${70 + (b % 5) * 8},40,0.35)`;
        ctx.fillRect(50 + b * ((w - 100) / 20), y - 22 - (b % 3) * 4, 10, 22 + (b % 3) * 4);
      }
    }
    const flicker = 0.55 + Math.sin(t * 8) * 0.08 + Math.sin(t * 13) * 0.05;
    ctx.beginPath();
    ctx.fillStyle = `rgba(224,164,90,${flicker * 0.35})`;
    ctx.arc(w * 0.5, h * 0.72, 60, 0, Math.PI * 2);
    ctx.fill();
  },

  brutalist(ctx, { w, h, t }) {
    ctx.fillStyle = "#c4c2bd";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(20,20,20,0.2)";
    ctx.lineWidth = 2;
    const offset = (t * 8) % 40;
    for (let x = -40; x < w + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x + offset, 0);
      ctx.lineTo(x + offset, h);
      ctx.stroke();
    }
    for (let y = -40; y < h + 40; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y + offset * 0.3);
      ctx.lineTo(w, y + offset * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(20,20,20,0.08)";
    ctx.fillRect(w * 0.55, h * 0.15, w * 0.3, h * 0.45);
    ctx.fillRect(w * 0.12, h * 0.4, w * 0.28, h * 0.35);
  },

  "fog-moor"(ctx, { w, h, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3a403c");
    g.addColorStop(1, "#151816");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(200,210,200,${0.04 + i * 0.02})`;
      const y0 = h * (0.3 + i * 0.1) + Math.sin(t * 0.2 + i) * 12;
      ctx.moveTo(0, y0);
      for (let x = 0; x <= w; x += 16) {
        ctx.lineTo(x, y0 + Math.sin(x * 0.01 + t * 0.3 + i) * 20);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
    }
  },

  volcanic(ctx, { w, h, t }) {
    ctx.fillStyle = "#120808";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = (w / 8) * i + Math.sin(t * 0.5 + i) * 10;
      ctx.strokeStyle = `rgba(255,90,42,${0.15 + (Math.sin(t + i) + 1) * 0.1})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.bezierCurveTo(x - 20, h * 0.6, x + 30, h * 0.4, x + Math.sin(t + i) * 20, h * 0.2);
      ctx.stroke();
    }
    const ember = ctx.createRadialGradient(w * 0.5, h, 10, w * 0.5, h, h * 0.6);
    ember.addColorStop(0, "rgba(255,80,30,0.25)");
    ember.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = ember;
    ctx.fillRect(0, 0, w, h);
  },

  "arctic-ice"(ctx, { w, h, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#eef5f8");
    g.addColorStop(1, "#c5d6e2");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(47,111,134,0.2)";
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      const x0 = (w / 10) * i + Math.sin(t * 0.1 + i) * 4;
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 40, h);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    for (let x = 0; x <= w; x += 12) {
      ctx.lineTo(x, h * 0.7 + Math.sin(x * 0.02 + t * 0.2) * 10);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
  },

  "orchard-dusk"(ctx, { w, h, t }) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3a2440");
    g.addColorStop(0.5, "#6a3a4a");
    g.addColorStop(1, "#1a1020");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const x = (w / 7) * i + 30;
      ctx.strokeStyle = "rgba(40,20,30,0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + Math.sin(t * 0.2 + i) * 6, h * 0.35);
      ctx.stroke();
      ctx.fillStyle = "rgba(217,139,176,0.18)";
      ctx.beginPath();
      ctx.arc(x, h * 0.35, 36 + Math.sin(t + i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  "midnight-jazz"(ctx, f) { painters["tokyo-neon"](ctx, f); },
  "coral-reef"(ctx, f) { painters.ocean(ctx, f); },
  wheatfield(ctx, f) { painters["desert-dusk"](ctx, f); },
  mercury(ctx, f) { painters.brutalist(ctx, f); },
  "ember-ash"(ctx, f) { painters.volcanic(ctx, f); },
  "lilac-storm"(ctx, f) { painters.aurora(ctx, f); },
  machinery(ctx, f) { painters.brutalist(ctx, f); },
  "paper-lantern"(ctx, f) { painters["candlelit-library"](ctx, f); },
  "glacier-split"(ctx, f) { painters["arctic-ice"](ctx, f); },
  "moss-stone"(ctx, f) { painters.forest(ctx, f); },
  "cinema-red"(ctx, f) { painters.volcanic(ctx, f); },
  "saffron-dust"(ctx, f) { painters["desert-dusk"](ctx, f); },
  "deep-well"(ctx, f) { painters.ocean(ctx, f); },

};
