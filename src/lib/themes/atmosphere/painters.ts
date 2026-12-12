import type { ThemeId } from "@/lib/themes/definitions";
import {
  fbm,
  hash2,
  mixPointer,
  type AtmosphereContext,
} from "./noise";

type Painter = (m: AtmosphereContext) => void;

function baseWash(m: AtmosphereContext) {
  const { ctx, w, h, bg, elevated } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const wash = ctx.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, elevated);
  wash.addColorStop(0.5, bg);
  wash.addColorStop(1, bg);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

function softOrb(
  m: AtmosphereContext,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 1
) {
  const { ctx } = m;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

const celestial: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, pointer } = m;
  const c = mixPointer(w * 0.5, h * 0.36, pointer, 0.08);
  for (let i = 0; i < 3; i++) {
    const x = w * (0.22 + i * 0.28) + Math.sin(t * 0.11 + i) * 50;
    const y = h * (0.28 + (i % 2) * 0.14) + Math.cos(t * 0.09 + i) * 30;
    softOrb(m, x, y, 160 + i * 20, glow, 0.32);
  }
  softOrb(m, c.x, c.y, Math.max(w, h) * 0.42, glow, 0.22);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 97) % 1000) / 1000 * w;
    const y = ((i * 53) % 1000) / 1000 * h;
    const tw = 0.12 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.7 + i));
    ctx.fillStyle = `rgba(255,255,255,${tw * 0.4})`;
    ctx.fillRect(x, y, 1.15, 1.15);
  }
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

const ocean: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.2, w * 0.55, glow, 0.25);
  const drift = pointer.active ? (pointer.x / w - 0.5) * 18 : 0;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.055 + i * 0.008;
    ctx.lineWidth = 1.1;
    const y0 = h * (0.28 + i * 0.1) + Math.sin(t * 0.22 + i) * 14;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 10) {
      const n = fbm(x * 0.008 + t * 0.15, i * 2 + t * 0.05, 3);
      ctx.lineTo(
        x,
        y0 + Math.sin(x * 0.014 + t * 0.45 + i) * (12 + i * 2) + n * 10 + drift
      );
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const forest: Painter = (m) => {
  baseWash(m);
  const { w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.15, w * 0.4, glow, 0.2);
  for (let i = 0; i < 14; i++) {
    const x = ((Math.sin(i * 1.7 + t * 0.04) + 1) / 2) * w;
    const y = ((Math.cos(i * 1.3 + t * 0.035) + 1) / 2) * h * 0.75;
    softOrb(m, x, y, 70 + (i % 5) * 12, accent, 0.045);
  }
};

const desertDusk: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.55, h * 0.3, w * 0.5, glow, 0.28);
  for (let i = 0; i < 5; i++) {
    const x = w * (0.15 + i * 0.18);
    softOrb(m, x, h * 0.92, h * 0.55, accent, 0.07);
  }
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = accent;
  for (let i = 0; i < 8; i++) {
    const y = h * 0.55 + i * 10 + Math.sin(t * 0.8 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + Math.sin(t * 0.5 + i) * 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const rainGlass: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.4, w * 0.45, glow, 0.18);
  const wind = pointer.active ? (pointer.x / w - 0.5) * 40 : 0;
  for (let i = 0; i < 70; i++) {
    const x0 = ((i * 37 + t * 12) % (w + 40)) - 20;
    const len = 18 + (i % 7) * 6;
    const y0 = ((i * 53 + t * (40 + (i % 5) * 8)) % (h + 60)) - 30;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.04 + (i % 5) * 0.01;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + wind * 0.2, y0);
    ctx.lineTo(x0 + wind * 0.2 + 2, y0 + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const tokyoNeon: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.7, h * 0.35, w * 0.35, glow, 0.3);
  for (let i = 0; i < 7; i++) {
    const x = ((i / 7 + t * 0.025) % 1) * w;
    const g = ctx.createLinearGradient(x, 0, x + 70, h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.45, accent);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 80, h);
  }
  ctx.globalAlpha = 0.06;
  softOrb(m, w * 0.25, h * 0.7, 120, accent, 1);
  ctx.globalAlpha = 1;
};

const inkPaper: Painter = (m) => {
  const { ctx, w, h, bg, elevated } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, elevated);
  g.addColorStop(0.5, bg);
  g.addColorStop(1, elevated);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  softOrb(m, w * 0.5, h * 0.35, w * 0.5, "rgba(255,255,255,0.35)", 0.35);
};

const botanical: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.45, h * 0.3, w * 0.4, glow, 0.22);
  for (let i = 0; i < 40; i++) {
    const x =
      ((hash2(i, 2) + t * 0.01 * (0.2 + hash2(i, 3))) % 1) * w;
    const y =
      ((hash2(i, 5) + t * 0.008 * (0.15 + hash2(i, 7))) % 1) * h;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.06 + hash2(i, 9) * 0.05;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + hash2(i, 11) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const aurora: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const shift = pointer.active ? (pointer.x / w - 0.5) * 0.15 : 0;
  for (let band = 0; band < 4; band++) {
    ctx.beginPath();
    const yBase = h * (0.18 + band * 0.12);
    for (let x = 0; x <= w; x += 6) {
      const u = x / w + shift;
      const n = fbm(u * 2.2 + t * 0.08 + band, t * 0.05 + band * 0.4, 4);
      const warp = fbm(u * 0.7 + t * 0.04, band, 3) - 0.5;
      const y = yBase + (n - 0.5) * 90 + warp * 50;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.1 + band * 0.02;
    ctx.lineWidth = 18 - band * 3;
    ctx.stroke();
  }
  // vertical filaments
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const x = ((i / 24 + t * 0.01) % 1) * w;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.1);
    ctx.lineTo(x + Math.sin(t + i) * 8, h * 0.55);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const candlelit: Painter = (m) => {
  baseWash(m);
  const { w, h, t, glow, pointer } = m;
  const flicker = 1 + Math.sin(t * 2.1) * 0.04 + Math.sin(t * 5.3) * 0.02;
  const c = mixPointer(w * 0.5, h * 0.42, pointer, 0.06);
  softOrb(
    m,
    c.x + Math.sin(t * 0.2) * 16,
    c.y,
    Math.max(w, h) * 0.48 * flicker,
    "rgba(255,200,120,0.14)",
    1
  );
  softOrb(m, c.x, c.y + 30, Math.max(w, h) * 0.35, glow, 0.55);
};

const brutalist: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w * 0.6, h * 0.5);
  g.addColorStop(0, "rgba(255,255,255,0.45)");
  g.addColorStop(0.4, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,0,0.08)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = elevated;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = accent;
  ctx.strokeRect(w * 0.08, h * 0.1, w * 0.84, h * 0.7);
  ctx.globalAlpha = 1;
};

const fogMoor: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow } = m;
  softOrb(m, w * 0.5, h * 0.4, w * 0.5, glow, 0.15);
  for (let i = 0; i < 5; i++) {
    const y = h * (0.15 + i * 0.16) + Math.sin(t * 0.12 + i) * 22;
    const g = ctx.createLinearGradient(0, y - 50, 0, y + 90);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.05)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 50, w, 140);
  }
};

const volcanic: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.85, h * 0.55, accent, 0.18);
  softOrb(m, w * 0.5, h * 0.9, h * 0.4, glow, 0.25);
  for (let i = 0; i < 28; i++) {
    const x = hash2(i, 1) * w;
    const speed = 0.04 + hash2(i, 2) * 0.08;
    const y = h - ((t * speed * h + hash2(i, 3) * h) % (h * 0.7));
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.08 + hash2(i, 4) * 0.1;
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + hash2(i, 5) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const arcticIce: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, t } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.5, h * 0.3, w * 0.45, "rgba(255,255,255,0.55)", 0.5);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.07;
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = (w / 14) * i + Math.sin(t * 0.08 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w * 0.07, h);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = elevated;
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  ctx.globalAlpha = 1;
};

const orchardDusk: Painter = (m) => {
  baseWash(m);
  const { w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.35, w * 0.4, glow, 0.25);
  softOrb(
    m,
    w * 0.3 + Math.sin(t * 0.1) * 20,
    h * 0.45,
    140,
    accent,
    0.08
  );
  softOrb(
    m,
    w * 0.7 + Math.cos(t * 0.12) * 18,
    h * 0.5,
    160,
    accent,
    0.07
  );
};

const midnightJazz: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.35, h * 0.55, 180, glow, 0.2);
  softOrb(m, w * 0.7, h * 0.4, 120, accent, 0.08);
  for (let i = 0; i < 5; i++) {
    const x = w * (0.2 + i * 0.15);
    ctx.beginPath();
    for (let y = h * 0.2; y < h; y += 8) {
      const n = fbm(i + t * 0.05, y * 0.01 + t * 0.08, 3);
      const px = x + (n - 0.5) * 60;
      if (y === h * 0.2) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.05;
    ctx.lineWidth = 14;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const coralReef: Painter = (m) => {
  ocean(m);
  const { ctx, w, h, t, accent } = m;
  for (let i = 0; i < 35; i++) {
    const x = hash2(i, 20) * w;
    const y = h * 0.35 + hash2(i, 21) * h * 0.55;
    const bob = Math.sin(t * 0.6 + i) * 6;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.07;
    ctx.beginPath();
    ctx.arc(x, y + bob, 1.2 + hash2(i, 22) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const wheatfield: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.25, w * 0.45, glow, 0.22);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 0; i < 36; i++) {
    const y = h * 0.45 + i * 8;
    ctx.globalAlpha = 0.035 + (i % 4) * 0.008;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 14) {
      const n = fbm(x * 0.01 + t * 0.2, i * 0.2, 2);
      ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 1.2 + i) * 5 + n * 6);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const mercury: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.55, h * 0.4, pointer, 0.2);
  const g = ctx.createLinearGradient(
    0,
    0,
    w + Math.sin(t * 0.15) * 80,
    h
  );
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.45, accent);
  g.addColorStop(0.55, glow);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, c.x, c.y, 160, glow, 0.35);
  ctx.globalAlpha = 1;
};

const emberAsh: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.95, h * 0.45, glow, 0.28);
  for (let i = 0; i < 50; i++) {
    const x = hash2(i, 30) * w + Math.sin(t * 0.3 + i) * 10;
    const y = h - ((t * (0.03 + hash2(i, 31) * 0.06) * h + hash2(i, 32) * h) % h);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.05 + hash2(i, 33) * 0.08;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;
};

const lilacStorm: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.3, w * 0.45, glow, 0.25);
  for (let i = 0; i < 6; i++) {
    const g = ctx.createLinearGradient(
      w * 0.2 + i * 40,
      0,
      w * 0.6 + i * 30,
      h
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, accent);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // rare thin flash
  if (Math.sin(t * 0.7) > 0.97) {
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.1);
    ctx.lineTo(w * 0.55, h * 0.55);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const machinery: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.4, w * 0.35, glow, 0.12);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.04;
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  const y = ((t * 40) % h);
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w, y);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

const paperLantern: Painter = (m) => {
  baseWash(m);
  const { w, h, t, accent, glow } = m;
  softOrb(m, w * 0.35 + Math.sin(t * 0.15) * 12, h * 0.38, 150, glow, 0.35);
  softOrb(m, w * 0.65 + Math.cos(t * 0.12) * 10, h * 0.48, 130, accent, 0.12);
  softOrb(m, w * 0.5, h * 0.7, 180, glow, 0.15);
};

const glacierSplit: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.4, w * 0.4, glow, 0.22);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  const cracks = [
    [0.2, 0.1, 0.45, 0.55, 0.35, 0.9],
    [0.55, 0.05, 0.62, 0.4, 0.8, 0.85],
    [0.4, 0.2, 0.5, 0.5, 0.48, 0.95],
  ];
  for (const c of cracks) {
    ctx.globalAlpha = 0.08 + Math.sin(t * 0.4) * 0.02;
    ctx.beginPath();
    ctx.moveTo(w * c[0], h * c[1]);
    ctx.lineTo(w * c[2], h * c[3]);
    ctx.lineTo(w * c[4], h * c[5]);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

const mossStone: Painter = (m) => {
  fogMoor(m);
  const { ctx, w, h, accent } = m;
  for (let i = 0; i < 60; i++) {
    const x = hash2(i, 40) * w;
    const y = h * 0.4 + hash2(i, 41) * h * 0.55;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.05;
    ctx.beginPath();
    ctx.arc(x, y, 1 + hash2(i, 42) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const cinemaRed: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow } = m;
  softOrb(m, w * 0.5, h * 0.5, w * 0.55, glow, 0.2);
  const g = ctx.createLinearGradient(0, h * 0.35, w * 0.75, h * 0.55);
  g.addColorStop(0, accent);
  g.addColorStop(0.5, "rgba(255,60,90,0.08)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.18 + Math.sin(t * 0.5) * 0.03;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
};

const saffronDust: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.45, h * 0.35, pointer, 0.1);
  softOrb(m, c.x, c.y, w * 0.4, glow, 0.3);
  for (let i = 0; i < 80; i++) {
    const x =
      ((hash2(i, 50) + Math.sin(t * 0.05 + i) * 0.02 + 1) % 1) * w;
    const y =
      ((hash2(i, 51) + t * 0.01 * (0.2 + hash2(i, 52)) + 1) % 1) * h;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.04 + hash2(i, 53) * 0.06;
    ctx.fillRect(x, y, 1.1, 1.1);
  }
  ctx.globalAlpha = 1;
};

const deepWell: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.5, h * 0.45, pointer, 0.12);
  softOrb(m, c.x, c.y, Math.min(w, h) * 0.35, glow, 0.28);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 8; i++) {
    const r =
      i * Math.min(w, h) * 0.045 + Math.sin(t * 0.35 + i) * 3;
    ctx.globalAlpha = 0.045;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

export const THEME_PAINTERS: Record<ThemeId, Painter> = {
  celestial,
  ocean,
  forest,
  "desert-dusk": desertDusk,
  "rain-glass": rainGlass,
  "tokyo-neon": tokyoNeon,
  "ink-paper": inkPaper,
  botanical,
  aurora,
  "candlelit-library": candlelit,
  brutalist,
  "fog-moor": fogMoor,
  volcanic,
  "arctic-ice": arcticIce,
  "orchard-dusk": orchardDusk,
  "midnight-jazz": midnightJazz,
  "coral-reef": coralReef,
  wheatfield,
  mercury,
  "ember-ash": emberAsh,
  "lilac-storm": lilacStorm,
  machinery,
  "paper-lantern": paperLantern,
  "glacier-split": glacierSplit,
  "moss-stone": mossStone,
  "cinema-red": cinemaRed,
  "saffron-dust": saffronDust,
  "deep-well": deepWell,
};

export function paintThemeAtmosphere(
  theme: ThemeId,
  m: AtmosphereContext
) {
  THEME_PAINTERS[theme](m);
}
