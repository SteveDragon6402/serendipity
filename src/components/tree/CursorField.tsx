"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/themes/ThemeProvider";
import type { ThemeId } from "@/lib/themes/definitions";

type BlendMode = "soft" | "screen" | "multiply" | "normal";

type Personality = {
  count: number;
  attractR: number;
  attractForce: number;
  drift: number;
  alphaNear: number;
  washR: number;
  washA: number;
  sizeMin: number;
  sizeMax: number;
  blend: BlendMode;
  /** Mix --glow into particle tint (0–1). */
  glowMix: number;
  /** Second wash from --glow (tokyo neon dual bloom). */
  dualGlow: boolean;
  /** Short-lived ink speckles near cursor (ink-paper). */
  inkSpawn: boolean;
  /** Alternate particle tint with --glow (tokyo neon). */
  splitGlowParticles: boolean;
};

/** Restrained magnetic dust — theme id only tunes feel, never clip-art shapes. */
function personalityFor(theme: ThemeId): Personality {
  switch (theme) {
    case "celestial":
      return {
        count: 48,
        attractR: 260,
        attractForce: 0.03,
        drift: 0.0034,
        alphaNear: 0.34,
        washR: 200,
        washA: 0.09,
        sizeMin: 0.45,
        sizeMax: 1.35,
        blend: "screen",
        glowMix: 0.55,
        dualGlow: false,
        inkSpawn: false,
        splitGlowParticles: false,
      };
    case "tokyo-neon":
      return {
        count: 44,
        attractR: 210,
        attractForce: 0.048,
        drift: 0.005,
        alphaNear: 0.42,
        washR: 150,
        washA: 0.14,
        sizeMin: 0.55,
        sizeMax: 1.55,
        blend: "screen",
        glowMix: 0,
        dualGlow: true,
        inkSpawn: false,
        splitGlowParticles: true,
      };
    case "ink-paper":
      return {
        count: 34,
        attractR: 160,
        attractForce: 0.024,
        drift: 0.0024,
        alphaNear: 0.28,
        washR: 110,
        washA: 0.07,
        sizeMin: 0.4,
        sizeMax: 1.05,
        blend: "multiply",
        glowMix: 0,
        dualGlow: false,
        inkSpawn: true,
        splitGlowParticles: false,
      };
    case "aurora":
    case "midnight-jazz":
      return {
        count: 44,
        attractR: 240,
        attractForce: 0.032,
        drift: 0.004,
        alphaNear: 0.32,
        washR: 180,
        washA: 0.085,
        sizeMin: 0.45,
        sizeMax: 1.3,
        blend: "screen",
        glowMix: 0.4,
        dualGlow: false,
        inkSpawn: false,
        splitGlowParticles: false,
      };
    case "candlelit-library":
    case "paper-lantern":
    case "arctic-ice":
      return {
        count: 36,
        attractR: 180,
        attractForce: 0.026,
        drift: 0.003,
        alphaNear: 0.26,
        washR: 130,
        washA: 0.065,
        sizeMin: 0.4,
        sizeMax: 1.15,
        blend: "soft",
        glowMix: 0.15,
        dualGlow: false,
        inkSpawn: false,
        splitGlowParticles: false,
      };
    default:
      return {
        count: 40,
        attractR: 220,
        attractForce: 0.036,
        drift: 0.0042,
        alphaNear: 0.32,
        washR: 165,
        washA: 0.09,
        sizeMin: 0.5,
        sizeMax: 1.35,
        blend: "soft",
        glowMix: 0.25,
        dualGlow: false,
        inkSpawn: false,
        splitGlowParticles: false,
      };
  }
}

type Rgb = [number, number, number];

function parseCssColor(raw: string, fallback: Rgb): Rgb {
  const s = raw.trim();
  if (!s) return fallback;
  const hex = s.replace("#", "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const rgba = s.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i
  );
  if (rgba) {
    return [
      Math.round(Number(rgba[1])),
      Math.round(Number(rgba[2])),
      Math.round(Number(rgba[3])),
    ];
  }
  return fallback;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const u = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * u),
    Math.round(a[1] + (b[1] - a[1]) * u),
    Math.round(a[2] + (b[2] - a[2]) * u),
  ];
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  drift: number;
  kind: "dust" | "ink";
  life: number;
  useGlow: boolean;
};

/**
 * Subtle cursor-reactive field — magnetic dust, not a gimmick trail.
 * Always mounts the canvas (hydration-stable); animation + visibility gate on reduced motion.
 */
export function CursorField({ enabled = true }: { enabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useTheme();
  const personality = personalityFor(theme);
  const active = enabled && !reducedMotion;
  // Keep SSR + first client paint identical; gate visibility after mount.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const pcfg = personalityFor(theme);
    let raf = 0;
    let mx = -999;
    let my = -999;
    let smx = -999;
    let smy = -999;
    let lastSpawn = 0;
    let activeInk = 0;

    const particles: Particle[] = Array.from({ length: pcfg.count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0,
      vy: 0,
      r: pcfg.sizeMin + Math.random() * (pcfg.sizeMax - pcfg.sizeMin),
      drift: Math.random() * Math.PI * 2,
      kind: "dust" as const,
      life: 1,
      useGlow: pcfg.splitGlowParticles && i % 3 === 0,
    }));

    let accent: Rgb = [200, 190, 160];
    let glow: Rgb = [170, 190, 255];
    let tint: Rgb = accent;
    const refreshColors = () => {
      const cs = getComputedStyle(document.documentElement);
      accent = parseCssColor(cs.getPropertyValue("--accent"), [200, 190, 160]);
      glow = parseCssColor(cs.getPropertyValue("--glow"), [170, 190, 255]);
      tint = mixRgb(accent, glow, pcfg.glowMix);
    };
    refreshColors();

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

    const softFalloff = (dist: number, radius: number) => {
      if (dist >= radius) return 0;
      const t = 1 - dist / radius;
      return t * t * (3 - 2 * t);
    };

    const drawDot = (
      x: number,
      y: number,
      r: number,
      rgb: Rgb,
      a: number
    ) => {
      if (a <= 0.01 || r <= 0) return;
      // Soft halo
      const halo = r * 2.4;
      const g = ctx.createRadialGradient(x, y, 0, x, y, halo);
      g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`);
      g.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a * 0.4})`);
      g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, halo, 0, Math.PI * 2);
      ctx.fill();
      // Tiny core so dust reads as intentional without hard discs
      ctx.beginPath();
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(0.55, a * 1.35)})`;
      ctx.arc(x, y, Math.max(0.35, r * 0.55), 0, Math.PI * 2);
      ctx.fill();
    };

    let last = performance.now();
    let colorTick = 0;
    const tick = (now: number) => {
      const dt = Math.min(32, now - last) / 16.67;
      last = now;
      const w = innerWidth;
      const h = innerHeight;
      // Theme tokens settle after crossfade — refresh occasionally
      if ((colorTick++ & 31) === 0) refreshColors();

      if (smx < 0) {
        smx = mx;
        smy = my;
      } else {
        const lag = pcfg.dualGlow ? 0.18 : 0.11;
        smx += (mx - smx) * lag * dt;
        smy += (my - smy) * lag * dt;
      }

      if (
        pcfg.inkSpawn &&
        mx > 0 &&
        activeInk < 3 &&
        now - lastSpawn > 240
      ) {
        const slot = particles.find((p) => p.kind === "dust");
        if (slot) {
          const jitter = 22;
          slot.kind = "ink";
          slot.life = 1;
          slot.x = (mx + (Math.random() - 0.5) * jitter) / w;
          slot.y = (my + (Math.random() - 0.5) * jitter) / h;
          slot.vx = (Math.random() - 0.5) * 0.18;
          slot.vy = 0.06 + Math.random() * 0.14;
          slot.r = pcfg.sizeMin + Math.random() * 0.4;
          activeInk += 1;
          lastSpawn = now;
        }
      }

      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        const px = p.x * w;
        const py = p.y * h;
        const dx = mx - px;
        const dy = my - py;
        const dist = Math.hypot(dx, dy) || 1;
        const fall = softFalloff(dist, pcfg.attractR);

        if (p.kind === "dust" && fall > 0) {
          p.vx += (dx / dist) * fall * pcfg.attractForce * dt;
          p.vy += (dy / dist) * fall * pcfg.attractForce * dt;
        }

        if (p.kind === "dust") {
          p.vx += Math.sin(now / 4000 + p.drift) * pcfg.drift * dt;
          p.vy += Math.cos(now / 4500 + p.drift) * pcfg.drift * dt;
        }

        const damp = p.kind === "ink" ? 0.94 : 0.9;
        p.vx *= Math.pow(damp, dt);
        p.vy *= Math.pow(damp, dt);
        p.x = (p.x * w + p.vx) / w;
        p.y = (p.y * h + p.vy) / h;

        if (p.kind === "ink") {
          p.life -= 0.011 * dt;
          if (p.life <= 0) {
            p.kind = "dust";
            p.life = 1;
            p.x = Math.random();
            p.y = Math.random();
            p.vx = 0;
            p.vy = 0;
            p.r =
              pcfg.sizeMin + Math.random() * (pcfg.sizeMax - pcfg.sizeMin);
            activeInk = Math.max(0, activeInk - 1);
          }
        } else {
          if (p.x < 0 || p.x > 1) p.vx *= -0.55;
          if (p.y < 0 || p.y > 1) p.vy *= -0.55;
          p.x = Math.max(0, Math.min(1, p.x));
          p.y = Math.max(0, Math.min(1, p.y));
        }

        const nearBoost = Math.max(0.04, pcfg.alphaNear * (0.35 + fall * 0.65));
        const a =
          p.kind === "ink"
            ? Math.max(0.04, 0.32 * p.life)
            : nearBoost * (0.55 + softFalloff(dist, 900) * 0.45);
        const rgb =
          p.kind === "ink"
            ? accent
            : p.useGlow
              ? glow
              : tint;
        drawDot(p.x * w, p.y * h, p.r, rgb, a);
      }

      if (mx > 0) {
        const wr = pcfg.washR;
        // Primary wash stays on accent (magenta on tokyo) — not muddied tint
        const washRgb = pcfg.dualGlow ? accent : tint;
        const g = ctx.createRadialGradient(smx, smy, 0, smx, smy, wr);
        g.addColorStop(
          0,
          `rgba(${washRgb[0]},${washRgb[1]},${washRgb[2]},${pcfg.washA})`
        );
        g.addColorStop(
          0.45,
          `rgba(${washRgb[0]},${washRgb[1]},${washRgb[2]},${pcfg.washA * 0.35})`
        );
        g.addColorStop(1, `rgba(${washRgb[0]},${washRgb[1]},${washRgb[2]},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(smx - wr, smy - wr, wr * 2, wr * 2);

        if (pcfg.dualGlow) {
          // Lagging cyan puddle — offset so hues read as two blooms
          const gx = smx + 28 + (mx - smx) * 0.35;
          const gy = smy + 18 + (my - smy) * 0.35;
          const wr2 = wr * 0.85;
          const g2 = ctx.createRadialGradient(gx, gy, 0, gx, gy, wr2);
          g2.addColorStop(
            0,
            `rgba(${glow[0]},${glow[1]},${glow[2]},${pcfg.washA * 1.05})`
          );
          g2.addColorStop(
            0.5,
            `rgba(${glow[0]},${glow[1]},${glow[2]},${pcfg.washA * 0.35})`
          );
          g2.addColorStop(1, `rgba(${glow[0]},${glow[1]},${glow[2]},0)`);
          ctx.fillStyle = g2;
          ctx.fillRect(gx - wr2, gy - wr2, wr2 * 2, wr2 * 2);
        }
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, theme]);

  // Class + data-blend only diverge after hydrate so SSR markup matches.
  const off = hydrated && !active;
  const blend = hydrated ? personality.blend : "soft";
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={off ? "cursor-field cursor-field--off" : "cursor-field"}
      data-blend={blend}
    />
  );
}
