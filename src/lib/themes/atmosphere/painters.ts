import type { ThemeId } from "@/lib/themes/definitions";
import {
  fbm,
  hash2,
  mixPointer,
  ridge,
  turbulence,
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

/* ─── celestial: starfield + nebula (NO orbits) ─── */
const celestial: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, pointer } = m;
  const c = mixPointer(w * 0.52, h * 0.34, pointer, 0.1);
  // Two-layer fBm nebula clouds (not orbs alone)
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 28; i++) {
      const ux = hash2(i, 10 + layer);
      const uy = hash2(i, 20 + layer);
      const x = c.x + (ux - 0.5) * w * (0.7 - layer * 0.15);
      const y = c.y + (uy - 0.5) * h * (0.45 - layer * 0.08);
      const n = fbm(ux * 3 + t * 0.04, uy * 3 + layer, 3);
      if (n < 0.42) continue;
      softOrb(m, x, y, 40 + n * 90, glow, 0.04 + n * 0.08);
    }
  }
  // Far + near parallax stars
  for (let i = 0; i < 110; i++) {
    const far = i < 55;
    const px = far ? 0.006 : 0.015;
    const x =
      ((hash2(i, 1) + Math.sin(t * px + i) * 0.01) % 1) * w;
    const y =
      ((hash2(i, 2) + Math.cos(t * px * 0.7 + i) * 0.008) % 1) * h;
    const tw = 0.15 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.75 + i * 1.7));
    ctx.fillStyle = `rgba(255,255,255,${tw * (far ? 0.28 : 0.48)})`;
    ctx.fillRect(x, y, far ? 1 : 1.35, far ? 1 : 1.35);
  }
};

/* ─── ocean: horizontal wave / caustic bands ─── */
const ocean: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.12, w * 0.55, glow, 0.2);
  const drift = pointer.active ? (pointer.x / w - 0.5) * 22 : 0;
  // Deep mid-frame caustic nets (horizontal signature)
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.strokeStyle = i % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.05 + i * 0.007;
    ctx.lineWidth = 1.15;
    const y0 = h * (0.22 + i * 0.09) + Math.sin(t * 0.2 + i) * 12;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 8) {
      const n = fbm(x * 0.01 + t * 0.18, i * 1.7 + t * 0.06, 3);
      const y =
        y0 +
        Math.sin(x * 0.016 + t * 0.5 + i) * (10 + i * 2.2) +
        Math.sin(x * 0.004 + t * 0.15) * 8 +
        n * 12 +
        drift;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Intersecting bright arcs (second caustic layer)
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = glow;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const y0 = h * (0.35 + i * 0.12);
    for (let x = 0; x <= w; x += 10) {
      const y =
        y0 +
        Math.sin(x * 0.022 - t * 0.35 + i * 2) * 18 +
        Math.cos(x * 0.009 + t * 0.2) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── forest: canopy god-ray shafts + dapples ─── */
const forest: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.02, w * 0.6, glow, 0.32);
  const lean = pointer.active ? (pointer.x / w - 0.5) * 0.12 : 0;
  // Volumetric shafts from canopy (signature — not pollen, not mottle)
  for (let i = 0; i < 8; i++) {
    const x0 = w * (0.1 + i * 0.11) + Math.sin(t * 0.035 + i * 1.3) * 14;
    const width = 14 + (i % 3) * 10 + fbm(i, t * 0.02, 2) * 12;
    const g = ctx.createLinearGradient(
      x0,
      0,
      x0 + lean * h * 0.7,
      h * 0.88
    );
    g.addColorStop(0, accent);
    g.addColorStop(0.35, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.055 + (i % 2) * 0.02;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - width * 0.3, 0);
    ctx.lineTo(x0 + width * 0.7, 0);
    ctx.lineTo(x0 + lean * h * 0.7 + width * 0.25, h * 0.88);
    ctx.lineTo(x0 + lean * h * 0.7 - width * 0.55, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  // Leaf-light dapples under canopy
  for (let i = 0; i < 22; i++) {
    const x =
      ((Math.sin(i * 2.1 + t * 0.035) + 1) / 2) * w * 0.9 + w * 0.05;
    const y =
      ((Math.cos(i * 1.4 + t * 0.03) + 1) / 2) * h * 0.65 + h * 0.08;
    softOrb(m, x, y, 18 + (i % 5) * 7, accent, 0.035);
  }
  ctx.globalAlpha = 1;
};

/* ─── desert-dusk: dune silhouettes + low sun + mirage ─── */
const desertDusk: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  // Low sun
  softOrb(m, w * 0.68, h * 0.28, w * 0.32, glow, 0.42);
  softOrb(m, w * 0.68, h * 0.28, w * 0.14, accent, 0.2);
  // Ground heat bloom
  softOrb(m, w * 0.5, h * 0.95, h * 0.4, accent, 0.14);
  // Mirage shear bands (heat haze)
  const amp = pointer.active ? 7 : 4;
  ctx.strokeStyle = glow;
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.48 + i * 0.06) + Math.sin(t * 1.6 + i) * 3;
    ctx.globalAlpha = 0.04;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 10) {
      ctx.lineTo(
        x,
        y + Math.sin(x * 0.04 + t * 1.8 + i) * amp * (1 - i * 0.12)
      );
    }
    ctx.stroke();
  }
  // Dune silhouettes (structure unique to desert)
  ctx.fillStyle = accent;
  for (let i = 0; i < 4; i++) {
    const yBase = h * (0.58 + i * 0.09);
    ctx.globalAlpha = 0.06 + i * 0.02;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) {
      const n = fbm(x * 0.005 + i * 2, t * 0.015, 2);
      ctx.lineTo(
        x,
        yBase +
          Math.sin(x * 0.007 + i * 1.6) * (22 + i * 8) +
          Math.sin(x * 0.02 + i) * 6 +
          n * 14
      );
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── rain-glass: droplet trails on fogged glass ─── */
const rainGlass: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  // Frosted veil
  softOrb(m, w * 0.5, h * 0.45, w * 0.55, glow, 0.12);
  ctx.fillStyle = glow;
  ctx.globalAlpha = 0.04;
  ctx.fillRect(0, 0, w, h);
  const wind = pointer.active ? (pointer.x / w - 0.5) * 48 : 8;
  // Static condensation speckles
  for (let i = 0; i < 48; i++) {
    const x = hash2(i, 80) * w;
    const y = hash2(i, 81) * h;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.03 + hash2(i, 82) * 0.04;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + hash2(i, 83) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stick–slide droplet trails (signature)
  for (let i = 0; i < 55; i++) {
    const col = ((i * 37) % 1000) / 1000;
    const speed = 0.55 + hash2(i, 84) * 0.45;
    const phase = (t * speed * 0.2 + hash2(i, 85)) % 1;
    const x0 = col * w + Math.sin(t * 0.15 + i) * 4 + wind * phase * 0.15;
    const y0 = phase * (h + 40) - 20;
    const len = 22 + (i % 8) * 7;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.06 + (i % 4) * 0.015;
    ctx.lineWidth = 1 + (i % 3 === 0 ? 0.6 : 0);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + wind * 0.04, y0 + len);
    ctx.stroke();
    // Head bead
    ctx.globalAlpha *= 1.4;
    ctx.beginPath();
    ctx.arc(x0 + wind * 0.04, y0 + len, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  // Cursor fog-clear hole
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 110, m.bg, 0.35);
  }
  ctx.globalAlpha = 1;
};

/* ─── tokyo-neon: wet asphalt scanlines + chroma blooms ─── */
const tokyoNeon: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  // Horizontal wet-asphalt scanlines (signature — not a lone blob)
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 3) {
    ctx.globalAlpha = 0.035 + (y % 9 === 0 ? 0.02 : 0);
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin(t * 0.4 + y * 0.05) * 0.4);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Vertical neon slabs with chroma offset
  const followX = pointer.active ? pointer.x : w * 0.65;
  for (let i = 0; i < 4; i++) {
    const x =
      ((i / 4 + t * 0.03 + (i === 2 ? followX / w * 0.15 : 0)) % 1) * w;
    const g = ctx.createLinearGradient(x - 2, 0, x + 60, h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, i % 2 === 0 ? accent : glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 55, h);
    // Chroma bleed twin
    ctx.globalAlpha = 0.035;
    ctx.fillRect(x + 2, 0, 55, h);
  }
  // Specular puddle ellipses on wet ground
  for (let i = 0; i < 4; i++) {
    const px = w * (0.15 + i * 0.22) + Math.sin(t * 0.2 + i) * 10;
    const py = h * (0.72 + (i % 2) * 0.1);
    ctx.globalAlpha = 0.07;
    const eg = ctx.createRadialGradient(px, py, 0, px, py, 50);
    eg.addColorStop(0, i % 2 === 0 ? accent : glow);
    eg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(px, py, 55, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── ink-paper: letterpress grain + ink bleed ─── */
const inkPaper: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, t, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Soft paper plane
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, elevated);
  g.addColorStop(0.45, bg);
  g.addColorStop(1, elevated);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Letterpress grain (multiply-ish dark speckles)
  for (let i = 0; i < 220; i++) {
    const x = hash2(i, 90) * w;
    const y = hash2(i, 91) * h;
    const n = fbm(x * 0.02, y * 0.02 + t * 0.02, 3);
    if (n < 0.5) continue;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.025 + (n - 0.5) * 0.06;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  // Slow ink blot (domain-warped threshold)
  const blot = mixPointer(w * 0.38, h * 0.42, pointer, 0.15);
  const br = 90 + Math.sin(t * 0.06) * 18;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const rr = br * (0.6 + fbm(Math.cos(a) + t * 0.05, Math.sin(a), 3) * 0.5);
    const x = blot.x + Math.cos(a) * rr;
    const y = blot.y + Math.sin(a) * rr * 0.85;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.018;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  softOrb(m, w * 0.5, h * 0.35, w * 0.55, "rgba(255,255,255,0.4)", 0.28);
  ctx.globalAlpha = 1;
};

/* ─── botanical: rising pollen / spores ONLY ─── */
const botanical: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  // Soft herbarium floor wash only — no shafts
  softOrb(m, w * 0.5, h * 0.85, w * 0.5, glow, 0.14);
  const ax = pointer.active ? pointer.x : w * 0.5;
  const ay = pointer.active ? pointer.y : h * 0.55;
  for (let i = 0; i < 90; i++) {
    const rise = 0.008 + hash2(i, 3) * 0.016;
    let x =
      hash2(i, 2) * w +
      Math.sin(t * 0.5 + i * 0.7) * 22 +
      Math.sin(t * 0.17 + i) * 10;
    let y = h - ((t * rise * h + hash2(i, 5) * h) % (h * 1.15));
    if (pointer.active) {
      x += (ax - x) * 0.025;
      y += (ay - y) * 0.015;
    }
    const flake = i % 7 === 0;
    ctx.fillStyle = i % 4 === 0 ? glow : accent;
    ctx.globalAlpha = 0.1 + hash2(i, 9) * 0.12;
    if (flake) {
      // Abstract petal-scale ellipse (not leaf clip-art)
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        2.2 + hash2(i, 11) * 2,
        1.1 + hash2(i, 12),
        t * 0.2 + i,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + hash2(i, 11) * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

/* ─── aurora: vertical ribbon curtains (crafted, not generic) ─── */
const aurora: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const pull = pointer.active ? (pointer.x / w - 0.5) * 0.12 : 0;
  // Vertical ribbon columns with domain-warped edges
  for (let band = 0; band < 5; band++) {
    const xBase = w * (0.12 + band * 0.18) + Math.sin(t * 0.1 + band) * 30;
    ctx.beginPath();
    for (let y = h * 0.08; y <= h * 0.82; y += 5) {
      const u = y / h;
      const n = fbm(band * 0.8 + t * 0.1, u * 2.5 + t * 0.06, 4);
      const warp = fbm(u * 1.2 + band, t * 0.05, 3) - 0.5;
      const x =
        xBase +
        (n - 0.5) * 70 +
        warp * 45 +
        pull * h * (1 - u) +
        Math.sin(u * 6 + t * 0.3 + band) * 12;
      if (y === h * 0.08) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.11 + band * 0.015;
    ctx.lineWidth = 22 - band * 3;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  // Fine vertical filaments
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.055;
  ctx.strokeStyle = accent;
  for (let i = 0; i < 28; i++) {
    const x = ((i / 28 + t * 0.012) % 1) * w;
    const n = fbm(i * 0.3, t * 0.08, 2);
    ctx.beginPath();
    ctx.moveTo(x, h * 0.12);
    ctx.lineTo(x + (n - 0.5) * 20, h * (0.5 + n * 0.25));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── candlelit-library: single flickering pool ─── */
const candlelit: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, pointer } = m;
  const flicker =
    1 + Math.sin(t * 8) * 0.04 + Math.sin(t * 19) * 0.02 + Math.sin(t * 1.7) * 0.015;
  const c = mixPointer(w * 0.5, h * 0.44, pointer, 0.08);
  // Deep vignette — intimate single source
  const vig = ctx.createRadialGradient(c.x, c.y, 40, c.x, c.y, Math.max(w, h) * 0.7);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(0.55, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  softOrb(
    m,
    c.x + Math.sin(t * 0.25) * 10,
    c.y,
    Math.max(w, h) * 0.5 * flicker,
    "rgba(255,200,120,0.16)",
    1
  );
  softOrb(m, c.x, c.y + 20, Math.max(w, h) * 0.28 * flicker, glow, 0.6);
  softOrb(m, c.x, c.y + 10, 50 * flicker, accent, 0.18);
  // Sparse dust motes in the cone
  for (let i = 0; i < 18; i++) {
    const a = hash2(i, 100) * Math.PI * 2;
    const r = hash2(i, 101) * Math.max(w, h) * 0.22;
    const x = c.x + Math.cos(a + t * 0.1) * r;
    const y = c.y + Math.sin(a * 0.7 + t * 0.08) * r * 0.7;
    ctx.fillStyle = "rgba(255,220,180,0.5)";
    ctx.globalAlpha = 0.05 + hash2(i, 102) * 0.06;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;
};

/* ─── brutalist: hard daylight concrete geometry ─── */
const brutalist: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, t, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Hard top-left daylight slab
  const g = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.55);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.35, "rgba(255,255,255,0.08)");
  g.addColorStop(1, "rgba(0,0,0,0.1)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Concrete value-noise grit
  for (let i = 0; i < 180; i++) {
    const x = hash2(i, 110) * w;
    const y = hash2(i, 111) * h;
    const n = fbm(x * 0.04, y * 0.04, 2);
    ctx.fillStyle = n > 0.55 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)";
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x, y, 1.5 + n, 1.5);
  }
  // Sliding shadow edge
  const edgeX = w * (0.55 + Math.sin(t * 0.008) * 0.04);
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.moveTo(edgeX, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(edgeX - w * 0.08, h);
  ctx.closePath();
  ctx.fill();
  // Architectural slab floor
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = elevated;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w * 0.06, h * 0.08, w * 0.88, h * 0.66);
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 80, "rgba(255,255,255,0.5)", 0.15);
  }
  ctx.globalAlpha = 1;
};

/* ─── fog-moor: layered horizontal fog sheets ─── */
const fogMoor: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, pointer } = m;
  softOrb(m, w * 0.5, h * 0.5, w * 0.45, glow, 0.1);
  const speeds = [0.015, 0.028, 0.04, 0.055, 0.07];
  for (let i = 0; i < 5; i++) {
    const y =
      h * (0.12 + i * 0.15) +
      Math.sin(t * speeds[i] * 8 + i * 1.4) * (18 + i * 4);
    const g = ctx.createLinearGradient(0, y - 40, 0, y + 100);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.45, accent);
    g.addColorStop(0.55, glow);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.045 + i * 0.01;
    ctx.fillStyle = g;
    // Stretched sheet with soft noise scallops
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) {
      const n = fbm(x * 0.004 + t * speeds[i], i, 2);
      ctx.lineTo(x, y + (n - 0.5) * 28);
    }
    ctx.lineTo(w, y + 110);
    ctx.lineTo(0, y + 110);
    ctx.closePath();
    ctx.fill();
  }
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 130, m.bg, 0.4);
  }
  ctx.globalAlpha = 1;
};

/* ─── volcanic: rising heat embers + basalt glow ─── */
const volcanic: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.92, h * 0.5, accent, 0.22);
  softOrb(m, w * 0.5, h * 0.95, h * 0.32, glow, 0.3);
  // Heat shimmer columns above glow
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const x0 = w * (0.25 + i * 0.1);
    ctx.globalAlpha = 0.04;
    ctx.beginPath();
    for (let y = h * 0.45; y < h * 0.9; y += 8) {
      const x =
        x0 +
        Math.sin(y * 0.04 + t * 1.2 + i) * 6 +
        (pointer.active ? (pointer.x / w - 0.5) * 8 : 0);
      if (y === h * 0.45) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Rising embers (opposite of ash fall)
  for (let i = 0; i < 40; i++) {
    let x = hash2(i, 1) * w + Math.sin(t * 0.4 + i) * 12;
    const speed = 0.05 + hash2(i, 2) * 0.09;
    const life = (t * speed + hash2(i, 3)) % 1;
    const y = h * 0.95 - life * h * 0.7;
    if (pointer.active) x += (pointer.x - x) * 0.03 * (1 - life);
    ctx.fillStyle = life < 0.3 ? glow : accent;
    ctx.globalAlpha = (1 - life) * (0.1 + hash2(i, 4) * 0.12);
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + hash2(i, 5) * 2.2 * (1 - life * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── arctic-ice: ice sheet floor + crystalline scars ─── */
const arcticIce: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, glow, t, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.5, h * 0.22, w * 0.5, "rgba(255,255,255,0.6)", 0.55);
  softOrb(m, w * 0.5, h * 0.2, w * 0.25, glow, 0.15);
  // Ice sheet floor
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = elevated;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
  floor.addColorStop(0, "rgba(255,255,255,0.25)");
  floor.addColorStop(1, "rgba(0,0,0,0.05)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  // Crystalline diagonal scars (ridge-lit)
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 12; i++) {
    const x0 = (w / 11) * i - w * 0.1;
    const shimmer = 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.1 + i));
    ctx.globalAlpha = shimmer;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + w * 0.22, h * 0.75);
    ctx.stroke();
  }
  // Frost sparkles
  for (let i = 0; i < 36; i++) {
    if (Math.sin(t * 2 + i * 3.1) < 0.85) continue;
    const x = hash2(i, 120) * w;
    const y = hash2(i, 121) * h * 0.75;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.globalAlpha = 0.15;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  // Ridge scars on floor
  ctx.strokeStyle = accent;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.76 + i * 0.04);
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 14) {
      const r = ridge(x * 0.01, i + t * 0.02, 3);
      ctx.lineTo(x, y + (r - 0.5) * 10);
    }
    ctx.stroke();
  }
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 60, "rgba(255,255,255,0.7)", 0.12);
  }
  ctx.globalAlpha = 1;
};

/* ─── orchard-dusk: falling petal flakes + violet-rose haze ─── */
const orchardDusk: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const swirl = mixPointer(w * 0.5, h * 0.4, pointer, 0.18);
  softOrb(m, swirl.x, swirl.y, w * 0.4, glow, 0.22);
  softOrb(m, w * 0.3, h * 0.55, 160, accent, 0.1);
  softOrb(m, w * 0.72, h * 0.48, 140, accent, 0.08);
  // Falling soft ellipses (fruit-fall / dusk petals — not rising pollen)
  for (let i = 0; i < 32; i++) {
    const fall = 0.01 + hash2(i, 130) * 0.012;
    let x = hash2(i, 131) * w + Math.sin(t * 0.3 + i) * 20;
    let y = ((t * fall * h + hash2(i, 132) * h) % (h + 30)) - 15;
    // Swirl toward center
    x += (swirl.x - x) * 0.02 * Math.sin(t * 0.2 + i);
    ctx.fillStyle = i % 3 === 0 ? glow : accent;
    ctx.globalAlpha = 0.08 + hash2(i, 133) * 0.1;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      3 + hash2(i, 134) * 4,
      1.5 + hash2(i, 135) * 2,
      t * 0.15 + i,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── midnight-jazz: smoke haze + stage rim lights (no soundwave squiggles) ─── */
const midnightJazz: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.28, h * 0.78, 220, glow, 0.2);
  softOrb(m, w * 0.75, h * 0.35, 130, accent, 0.09);
  // Soft vertical smoke plumes (flow-field, not thick squiggles)
  for (let p = 0; p < 5; p++) {
    ctx.beginPath();
    const x0 = w * (0.2 + p * 0.15);
    for (let s = 0; s < 40; s++) {
      const u = s / 40;
      const y = h * (0.85 - u * 0.7);
      const n = fbm(p * 0.5 + t * 0.25, u * 3 + t * 0.1, 3);
      const bias = pointer.active
        ? (pointer.x / w - 0.5) * 30 * u
        : 0;
      const x = x0 + (n - 0.5) * 50 + Math.sin(u * 4 + t * 0.4 + p) * 18 + bias;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = p % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.05;
    ctx.lineWidth = 14 - p;
    ctx.stroke();
  }
  // Thin horizontal brush-smoke bands
  for (let i = 0; i < 5; i++) {
    const y = h * (0.3 + i * 0.1) + Math.sin(t * 0.14 + i) * 5;
    const g = ctx.createLinearGradient(0, y, w, y);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, accent);
    g.addColorStop(0.7, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, 8);
  }
  const lx = pointer.active ? pointer.x : w * 0.45;
  softOrb(m, lx, h * 0.28, 65, glow, 0.14);
  ctx.globalAlpha = 1;
};

/* ─── coral-reef: vertical warm columns + biolume (NO wave bands) ─── */
const coralReef: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.88, w * 0.6, glow, 0.3);
  const lean = pointer.active ? (pointer.x / w - 0.5) * 20 : 0;
  // Warm vertical light columns rising from sand (≠ ocean horizontals)
  for (let i = 0; i < 10; i++) {
    const x0 = w * (0.06 + i * 0.095) + Math.sin(t * 0.14 + i * 0.8) * 12;
    const g = ctx.createLinearGradient(x0, h, x0 + lean, h * 0.1);
    g.addColorStop(0, accent);
    g.addColorStop(0.4, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.075 + (i % 3) * 0.018;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - 12, h);
    ctx.quadraticCurveTo(
      x0 + lean * 0.5 + Math.sin(t * 0.35 + i) * 10,
      h * 0.5,
      x0 + lean,
      h * 0.1
    );
    ctx.lineTo(x0 + lean + 16, h * 0.1);
    ctx.quadraticCurveTo(x0 + 14, h * 0.5, x0 + 14, h);
    ctx.closePath();
    ctx.fill();
  }
  // Biolume motes drifting upward
  for (let i = 0; i < 48; i++) {
    let x = hash2(i, 20) * w + Math.sin(t * 0.55 + i) * 8;
    const y =
      h - ((t * (0.025 + hash2(i, 21) * 0.035) * h + hash2(i, 22) * h) % h);
    if (pointer.active) x += (pointer.x - x) * 0.02;
    ctx.fillStyle = i % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.12 + hash2(i, 23) * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, 1.3 + hash2(i, 24) * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── wheatfield: dense wind-driven grain stalks ─── */
const wheatfield: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.2, w * 0.5, glow, 0.24);
  const windAmp = pointer.active ? 14 : 9;
  // Dense short golden strokes = grain heads in wind (horizontal field read)
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 0; i < 120; i++) {
    const col = i % 40;
    const row = Math.floor(i / 40);
    const x = (col / 39) * w + hash2(i, 140) * 8;
    const yBase = h * (0.42 + row * 0.16) + hash2(i, 141) * 10;
    const phase = x * 0.02 + t * 1.1 + row;
    const bend = Math.sin(phase) * windAmp + fbm(x * 0.01, t * 0.2, 2) * 5;
    ctx.globalAlpha = 0.05 + (i % 5) * 0.012;
    ctx.beginPath();
    ctx.moveTo(x, yBase + 18);
    ctx.quadraticCurveTo(x + bend * 0.5, yBase + 6, x + bend, yBase - 4);
    ctx.stroke();
  }
  // Horizon wind bands tying the field
  for (let i = 0; i < 8; i++) {
    const y = h * 0.48 + i * 14;
    ctx.globalAlpha = 0.03;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 12) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + t * 1.2 + i) * 4);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── mercury: anisotropic specular metal sweep ─── */
const mercury: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.55, h * 0.42, pointer, 0.35);
  // Brushed metal bands
  for (let i = 0; i < 14; i++) {
    const y = (i / 14) * h;
    const n = fbm(t * 0.15, i * 0.4, 3);
    const g = ctx.createLinearGradient(0, y, w, y + 2);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.35 + n * 0.1, accent);
    g.addColorStop(0.5, glow);
    g.addColorStop(0.65 - n * 0.1, accent);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.04 + n * 0.04;
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, h / 12);
  }
  // Sliding specular lobe (primary signature)
  const sx = c.x + Math.sin(t * 0.2) * 40;
  const sy = c.y;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 180);
  sg.addColorStop(0, "rgba(255,255,255,0.35)");
  sg.addColorStop(0.25, glow);
  sg.addColorStop(0.55, accent);
  sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 160, 55, Math.sin(t * 0.1) * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // High-contrast valley darkening
  const vg = ctx.createLinearGradient(0, 0, w, h);
  vg.addColorStop(0, "rgba(0,0,0,0.15)");
  vg.addColorStop(0.5, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.2)");
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
};

/* ─── ember-ash: cooling FALLING ash (≠ volcanic rise) ─── */
const emberAsh: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const pulse = 0.18 + 0.04 * Math.sin(t * 0.05 * Math.PI * 2);
  softOrb(m, w * 0.5, h * 0.95, h * 0.38, glow, pulse);
  softOrb(m, w * 0.5, h * 0.98, h * 0.2, accent, 0.1);
  for (let i = 0; i < 64; i++) {
    let x = hash2(i, 30) * w + Math.sin(t * 0.22 + i) * 10;
    const fall = 0.012 + hash2(i, 31) * 0.022;
    let y = ((t * fall * h + hash2(i, 32) * h) % (h + 20)) - 10;
    if (pointer.active) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 20000) {
        x += dx * 0.04;
        y += dy * 0.02;
      }
    }
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.05 + hash2(i, 33) * 0.08;
    const s = 1 + hash2(i, 34) * 1.8;
    ctx.fillRect(x, y, s, s * 0.7);
  }
  // Rare dying spark
  if (Math.sin(t * 3.7) > 0.98) {
    softOrb(m, w * hash2(Math.floor(t), 35), h * 0.7, 20, glow, 0.2);
  }
  ctx.globalAlpha = 1;
};

/* ─── lilac-storm: diagonal stormfront sheets + lightning veil ─── */
const lilacStorm: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.45, h * 0.25, w * 0.4, glow, 0.2);
  const angle = 0.45; // ~25°
  for (let i = 0; i < 4; i++) {
    const drift = ((t * 0.03 + i * 0.22) % 1.4) - 0.2;
    const x0 = w * drift + (pointer.active ? (pointer.x / w - 0.5) * 40 : 0);
    ctx.save();
    ctx.translate(x0, 0);
    ctx.transform(1, 0, Math.tan(angle), 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 120, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, accent);
    g.addColorStop(0.6, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 140, h);
    ctx.restore();
  }
  // Rare soft lightning flash (veil, not bolt drawing)
  const flash = Math.sin(t * 0.45);
  if (flash > 0.96) {
    ctx.globalAlpha = (flash - 0.96) * 2.5;
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalAlpha = 1;
};

/* ─── machinery: industrial grid + scanline + hatch ─── */
const machinery: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.4, w * 0.3, glow, 0.08);
  // Isometric hatch
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.035;
  for (let i = -h; i < w + h; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h * 0.5, h);
    ctx.stroke();
  }
  // Timing grid
  const step = 48;
  ctx.globalAlpha = 0.05;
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
  // Scanner line
  const scanY = ((t * 45) % (h + 40)) - 20;
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = glow;
  ctx.beginPath();
  ctx.moveTo(0, scanY);
  ctx.lineTo(w, scanY);
  ctx.stroke();
  // Amber status blips
  for (let i = 0; i < 5; i++) {
    const bx = w * (0.15 + i * 0.18);
    const by = h * 0.2 + Math.sin(t * 2.4 + i) * 4;
    const on = Math.sin(t * (1.2 + i * 0.3) + i) > 0.3;
    ctx.globalAlpha = on ? 0.2 : 0.04;
    softOrb(m, bx, by, 18, accent, 1);
  }
  // Radial scanner arc bias toward cursor
  const cx = w * 0.5;
  const cy = h * 0.5;
  const ang = pointer.active
    ? Math.atan2(pointer.y - cy, pointer.x - cx)
    : t * 0.4;
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.28, ang - 0.35, ang + 0.35);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

/* ─── paper-lantern: multi-orb festival + paper fibre ─── */
const paperLantern: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const orbs = [
    [0.26, 0.34, 115],
    [0.64, 0.4, 100],
    [0.46, 0.64, 135],
    [0.8, 0.26, 85],
    [0.18, 0.58, 75],
  ] as const;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < orbs.length; i++) {
    const [ux, uy, r] = orbs[i];
    let x = w * ux + Math.sin(t * 0.35 + i * 1.2) * 14;
    let y = h * uy + Math.cos(t * 0.28 + i) * 11;
    if (pointer.active) {
      const d = Math.hypot(pointer.x - x, pointer.y - y);
      if (d < 220) {
        x += (pointer.x - x) * 0.06;
        y += (pointer.y - y) * 0.06;
      }
    }
    softOrb(m, x, y, r, i % 2 === 0 ? glow : accent, 0.18 + (i % 3) * 0.04);
  }
  ctx.globalCompositeOperation = "source-over";
  // Paper fibre bands
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const y = h * (0.15 + i * 0.055) + Math.sin(t * 0.12 + i) * 3;
    ctx.globalAlpha = 0.035;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 20) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 1.5);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── glacier-split: deep crevasse fractures ─── */
const glacierSplit: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.35, w * 0.35, glow, 0.15);
  const breath = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 6));
  // Deep blue cleft fills
  const clefts = [
    [0.18, 0.05, 0.32, 0.55, 0.22, 1.0, 55],
    [0.48, 0.0, 0.58, 0.45, 0.72, 1.0, 70],
    [0.7, 0.08, 0.78, 0.5, 0.88, 0.95, 45],
  ] as const;
  for (const c of clefts) {
    const [x0, y0, x1, y1, x2, y2, width] = c;
    const g = ctx.createLinearGradient(w * x0, 0, w * x2, h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, accent);
    g.addColorStop(0.7, "rgba(4,16,24,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.1 + breath * 0.04;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(w * x0 - width * 0.3, h * y0);
    ctx.lineTo(w * x1, h * y1);
    ctx.lineTo(w * x2 + width * 0.2, h * y2);
    ctx.lineTo(w * x2 - width * 0.5, h * y2);
    ctx.lineTo(w * x1 - width * 0.4, h * y1);
    ctx.lineTo(w * x0 - width, h * y0);
    ctx.closePath();
    ctx.fill();
    // Bright ice-edge strokes
    ctx.strokeStyle = glow;
    ctx.globalAlpha = 0.12 + breath * 0.05;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * x0, h * y0);
    ctx.lineTo(w * x1, h * y1);
    ctx.lineTo(w * x2, h * y2);
    ctx.stroke();
  }
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 40, glow, 0.15);
  }
  ctx.globalAlpha = 1;
};

/* ─── moss-stone: turbulence mottle + seepage drips ─── */
const mossStone: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.5, h * 0.7, w * 0.35, glow, 0.1);
  // Turbulence mottling (signature — not fog sheets, not pollen)
  for (let i = 0; i < 140; i++) {
    const x = hash2(i, 40) * w;
    const y = hash2(i, 41) * h;
    const n = turbulence(x * 0.01 + t * 0.015, y * 0.01, 5);
    if (n < 0.35) continue;
    ctx.fillStyle = n > 0.55 ? accent : glow;
    ctx.globalAlpha = 0.04 + (n - 0.35) * 0.18;
    const r = 1.5 + n * 5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Seepage drips
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    const x = w * (0.12 + i * 0.12);
    const len = 50 + hash2(i, 44) * 90;
    const y0 = h * 0.2 + Math.sin(t * 0.18 + i) * 10;
    const seep = ((t * 0.02 + hash2(i, 45)) % 1) * len;
    ctx.globalAlpha = 0.07;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + Math.sin(t * 0.25 + i) * 5, y0 + seep);
    ctx.stroke();
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 0.25 + i) * 5, y0 + seep, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  // Wet specular dots near pointer
  if (pointer.active) {
    for (let i = 0; i < 8; i++) {
      const a = hash2(i, 46) * Math.PI * 2;
      const r = 20 + hash2(i, 47) * 50;
      softOrb(
        m,
        pointer.x + Math.cos(a) * r,
        pointer.y + Math.sin(a) * r,
        6,
        glow,
        0.12
      );
    }
  }
  ctx.globalAlpha = 1;
};

/* ─── cinema-red: projector dust shaft + gate flicker ─── */
const cinemaRed: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  softOrb(m, w * 0.55, h * 0.5, w * 0.45, glow, 0.12);
  // Deep red vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.2,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.7
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(40,0,10,0.45)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  const aimX = pointer.active ? pointer.x : w * 0.72;
  const aimY = pointer.active ? pointer.y : h * 0.55;
  const flicker = 0.15 + Math.sin(t * 14) * 0.018;
  const g = ctx.createLinearGradient(0, h * 0.12, aimX, aimY);
  g.addColorStop(0, accent);
  g.addColorStop(0.3, "rgba(255,60,90,0.14)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = flicker;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.05);
  ctx.lineTo(w * 0.1, h * 0.2);
  ctx.lineTo(aimX + 50, aimY + 35);
  ctx.lineTo(aimX - 70, aimY + 55);
  ctx.closePath();
  ctx.fill();
  // Dust along shaft
  for (let i = 0; i < 44; i++) {
    const u = hash2(i, 60);
    const x = u * aimX * 0.95;
    const y =
      h * 0.12 +
      u * (aimY - h * 0.12) +
      Math.sin(t * 0.5 + i) * 4 +
      (hash2(i, 61) - 0.5) * 30;
    ctx.fillStyle = "rgba(255,220,200,0.55)";
    ctx.globalAlpha = 0.05 + hash2(i, 62) * 0.06;
    ctx.fillRect(x, y, 1.3, 1.3);
  }
  ctx.globalAlpha = 1;
};

/* ─── saffron-dust: swirling spice particulate cloud ─── */
const saffronDust: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.45, h * 0.4, pointer, 0.2);
  softOrb(m, c.x - w * 0.1, c.y - h * 0.1, w * 0.35, glow, 0.28);
  softOrb(m, c.x, c.y, w * 0.22, accent, 0.14);
  // Dense suspended spice motes in vortex
  for (let i = 0; i < 160; i++) {
    const seed = hash2(i, 50);
    const swirl = t * 0.1 + seed * Math.PI * 2;
    const rad = 0.04 + hash2(i, 51) * 0.38;
    const burst = 1 + 0.15 * Math.sin(t * 0.4 + seed * 6);
    const x =
      c.x +
      Math.cos(swirl + t * 0.25 + seed) * rad * w * burst +
      Math.sin(t * 0.18 + i) * 10;
    const y =
      c.y +
      Math.sin(swirl * 0.85 + seed) * rad * h * 0.65 * burst +
      (hash2(i, 52) - 0.5) * 50;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.055 + hash2(i, 53) * 0.1;
    const s = 0.6 + hash2(i, 54) * 1.4;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
};

/* ─── deep-well: descending abyss rings (NO waves) ─── */
const deepWell: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Vertical depth gradient (looking down)
  const depth = ctx.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, "rgba(255,255,255,0.06)");
  depth.addColorStop(0.28, "rgba(0,0,0,0)");
  depth.addColorStop(0.55, "rgba(0,0,0,0.25)");
  depth.addColorStop(1, "rgba(0,0,0,0.7)");
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, w, h);
  const c = mixPointer(w * 0.5, h * 0.22, pointer, 0.12);
  softOrb(m, c.x, c.y, Math.min(w, h) * 0.22, glow, 0.22);
  // Aperture ring at top
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, Math.min(w, h) * 0.16, Math.min(w, h) * 0.05, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Descending rings into abyss
  for (let i = 1; i <= 6; i++) {
    const descend = (t * 0.022 + i * 0.16) % 1;
    const r = 18 + descend * Math.min(w, h) * 0.48;
    const y = c.y + descend * h * 0.65;
    ctx.globalAlpha = 0.08 * (1 - descend);
    ctx.beginPath();
    ctx.ellipse(c.x, y, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shy bubbles rising from deep
  for (let i = 0; i < 14; i++) {
    let x = c.x + (hash2(i, 70) - 0.5) * 90;
    const y = h - ((t * 0.03 + hash2(i, 71)) % 1) * h * 0.55;
    if (pointer.active) x += (x - pointer.x) * 0.03;
    ctx.globalAlpha = 0.06;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + hash2(i, 72), 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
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
