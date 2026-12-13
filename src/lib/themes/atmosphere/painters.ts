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

/* ─── celestial: quiet night vault — nebula hush + pinprick stars (no orbits) ─── */
const celestial: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, reducedMotion, pointer } = m;
  const time = reducedMotion ? 0 : t;
  const c = mixPointer(w * 0.5, h * 0.36, pointer, 0.08);

  // Vault depth — cooler crown, deeper void floor (hush, not ocean cyan)
  const vault = ctx.createLinearGradient(0, 0, 0, h);
  vault.addColorStop(0, "rgba(28,36,68,0.55)");
  vault.addColorStop(0.42, "rgba(12,16,32,0.2)");
  vault.addColorStop(1, "rgba(2,4,10,0.55)");
  ctx.fillStyle = vault;
  ctx.fillRect(0, 0, w, h);

  // Soft dust-lane darkeners (silhouette depth — abstract, not galaxies-as-props)
  for (let i = 0; i < 4; i++) {
    const ux = hash2(i, 40);
    const uy = hash2(i, 41);
    const lx = c.x + (ux - 0.5) * w * 0.7;
    const ly = c.y + (uy - 0.5) * h * 0.4;
    softOrb(m, lx, ly, 120 + ux * 90, "rgba(0,0,0,0.55)", 0.35 + uy * 0.2);
  }

  // Nebula blooms — indigo / violet / cool blue (point-field cousin, not vertical curtains)
  ctx.globalCompositeOperation = "lighter";
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 42; i++) {
      const ux = hash2(i, 10 + layer);
      const uy = hash2(i, 20 + layer);
      const n = fbm(ux * 3.2 + time * 0.035, uy * 3 + layer * 0.7, 4);
      if (n < 0.4) continue;
      const x = c.x + (ux - 0.5) * w * (0.92 - layer * 0.14);
      const y = c.y + (uy - 0.5) * h * (0.58 - layer * 0.1) + (n - 0.5) * 40;
      const col =
        layer === 0
          ? "rgba(120,90,220,0.9)"
          : layer === 1
            ? glow
            : "rgba(70,120,255,0.85)";
      softOrb(m, x, y, 42 + n * 120, col, 0.1 + n * 0.16);
    }
  }
  ctx.globalCompositeOperation = "source-over";

  // Far + near parallax pinpricks (stars, not stickers)
  for (let i = 0; i < 180; i++) {
    const far = i < 100;
    const px = far ? 0.005 : 0.014;
    const x = ((hash2(i, 1) + Math.sin(time * px + i) * 0.008) % 1) * w;
    const y = ((hash2(i, 2) + Math.cos(time * px * 0.7 + i) * 0.006) % 1) * h;
    const twBase = 0.5 + 0.5 * Math.sin(i * 1.7);
    const tw = reducedMotion
      ? 0.4 + twBase * 0.45
      : 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(time * 0.7 + i * 1.7));
    ctx.fillStyle = `rgba(255,255,255,${tw * (far ? 0.4 : 0.88)})`;
    const s = far ? 1 : 1.5 + (i % 7 === 0 ? 1.1 : 0);
    ctx.fillRect(x, y, s, s);
  }

  // Sparse brighter guide stars — soft metal glints (accent), never drawn constellations
  for (let i = 0; i < 9; i++) {
    const x = hash2(i, 50) * w;
    const y = hash2(i, 51) * h * 0.72;
    const pulse = reducedMotion
      ? 0.55
      : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.55 + i * 2.1));
    softOrb(m, x, y, 10 + hash2(i, 52) * 8, glow, 0.18 * pulse);
    softOrb(m, x, y, 3.5, accent, 0.35 * pulse);
    ctx.fillStyle = `rgba(255,255,250,${0.75 * pulse})`;
    ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
  }

  // Cursor hush — local glow lift only
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 90, glow, 0.12);
  }
};

/* ─── ocean: open-sea caustic net (tileable sine feedback veins) ─── */
const ocean: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  const time = reducedMotion ? 0.35 : t;
  // Surface light from above + abyss floor (open water silhouette)
  softOrb(m, w * 0.5, h * 0.02, w * 0.75, glow, 0.42);
  softOrb(m, w * 0.5, h * 1.05, w * 0.85, "rgba(0,55,75,0.9)", 0.4);
  const swell = pointer.active ? (pointer.x / w - 0.5) * 0.03 : 0;
  // Iterative caustic net — bright intersecting veins (≠ rings / shafts / rain)
  ctx.globalCompositeOperation = "lighter";
  const step = Math.max(10, Math.floor(w / 64));
  for (let pass = 0; pass < 2; pass++) {
    const phase = pass * 1.7 + time * 0.45;
    ctx.strokeStyle = pass === 0 ? accent : "rgba(160,255,255,0.95)";
    ctx.lineWidth = pass === 0 ? 1.6 : 1.1;
    for (let row = 0; row < 7; row++) {
      ctx.globalAlpha = 0.1 + row * 0.018;
      ctx.beginPath();
      const yBase = h * (0.16 + row * 0.1);
      for (let x = 0; x <= w; x += step) {
        const u = x / w + swell;
        const v = row * 0.14;
        // Hoskins-style feedback approximation via stacked trig
        let px = u * 6;
        let py = v * 4 + phase;
        let c = 0;
        for (let iter = 0; iter < 4; iter++) {
          const t0 = px;
          px = Math.cos(py + phase * 0.3) + Math.sin(t0 * 1.1);
          py = Math.sin(t0 - phase * 0.2) + Math.cos(py * 0.9);
          c += 1 / (0.35 + Math.hypot(px, py) * 0.45);
        }
        const y =
          yBase +
          Math.sin(u * 12 + phase + row) * (10 + row * 2) +
          Math.sin(u * 4.5 - phase * 0.6) * 8 +
          fbm(u * 3 + time * 0.15, row + pass, 2) * 12 -
          (c - 2.2) * 6;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // Cross-hatch caustic arcs (second axis of the net)
  ctx.strokeStyle = glow;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = 0.12 + (i % 2) * 0.04;
    ctx.beginPath();
    const y0 = h * (0.22 + i * 0.11);
    for (let x = 0; x <= w; x += step + 2) {
      const y =
        y0 +
        Math.sin(x * 0.028 - time * 0.4 + i * 2.1) * 26 +
        Math.cos(x * 0.011 + time * 0.22) * 10 +
        swell * w * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
};

/* ─── forest: volumetric canopy god-rays + soft light dapples (no trees) ─── */
const forest: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  // Deep understory — keeps tree titles readable against busy mid grain
  softOrb(m, w * 0.5, h * 1.05, w * 0.85, "rgba(4,14,8,0.95)", 0.55);
  softOrb(m, w * 0.5, 0, w * 0.72, glow, 0.42);
  const lean = pointer.active ? (pointer.x / w - 0.5) * 0.12 : 0;
  const sway = reducedMotion ? 0 : 1;
  // Seven volumetric shafts with intermittent canopy occlusion
  for (let i = 0; i < 7; i++) {
    const x0 =
      w * (0.1 + i * 0.13) +
      Math.sin(t * 0.04 * sway + i * 1.3) * 12 * sway;
    const width = 16 + (i % 3) * 12 + fbm(i * 0.7, t * 0.02, 2) * 14;
    const occlude = turbulence(i * 1.4 + t * 0.03 * sway, 0.4, 3);
    if (occlude > 0.72) continue; // leaf-canopy breaks — field, not icons
    const g = ctx.createLinearGradient(
      x0,
      0,
      x0 + lean * h * 0.65,
      h * 0.88
    );
    g.addColorStop(0, "rgba(210,245,150,0.9)");
    g.addColorStop(0.28, accent);
    g.addColorStop(0.62, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.16 + (1 - occlude) * 0.12;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - width * 0.28, 0);
    ctx.lineTo(x0 + width * 0.72, 0);
    ctx.lineTo(x0 + lean * h * 0.65 + width * 0.22, h * 0.88);
    ctx.lineTo(x0 + lean * h * 0.65 - width * 0.52, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  // Soft light dapples (chlorophyll patches — not leaf drawings)
  const dappleN = reducedMotion ? 10 : 18;
  for (let i = 0; i < dappleN; i++) {
    const x =
      ((Math.sin(i * 2.1 + t * 0.035 * sway) + 1) / 2) * w * 0.88 + w * 0.06;
    const y =
      ((Math.cos(i * 1.4 + t * 0.03 * sway) + 1) / 2) * h * 0.48 + h * 0.06;
    softOrb(m, x, y, 18 + (i % 4) * 7, accent, 0.07 + (i % 3) * 0.02);
  }
  ctx.globalAlpha = 1;
};

/* ─── desert-dusk: blue-hour sky + dune silhouettes + mirage shear (no sun disk) ─── */
const desertDusk: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg, elevated } = m;
  // Blue-hour sky → warm ground (heat world, not a sun icon)
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1a2438");
  sky.addColorStop(0.28, elevated);
  sky.addColorStop(0.52, bg);
  sky.addColorStop(1, "#120a08");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const heat = mixPointer(w * 0.68, h * 0.38, pointer, 0.05);
  softOrb(m, heat.x, heat.y, w * 0.42, glow, 0.38);
  softOrb(m, heat.x, heat.y + h * 0.06, w * 0.22, "rgba(255,170,90,0.85)", 0.28);
  softOrb(m, w * 0.5, h * 0.98, h * 0.48, accent, 0.32);
  // Mirage shear bands above dunes
  const amp = pointer.active ? 11 : 7;
  ctx.strokeStyle = "rgba(255,210,150,0.9)";
  ctx.lineWidth = 1.35;
  for (let i = 0; i < 7; i++) {
    const y = h * (0.4 + i * 0.048) + Math.sin(t * 1.8 + i) * 4;
    ctx.globalAlpha = 0.14 + i * 0.025;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 8) {
      const shear = Math.sin(x * 0.042 + t * 2.1 + i) * amp * (1 - i * 0.08);
      const n = fbm(x * 0.012, t * 0.3 + i, 2) * 4;
      ctx.lineTo(x, y + shear + n);
    }
    ctx.stroke();
  }
  // Layered dune silhouettes (thumbnail signature)
  for (let i = 0; i < 5; i++) {
    const yBase = h * (0.5 + i * 0.095);
    ctx.globalAlpha = 0.16 + i * 0.1;
    ctx.fillStyle =
      i >= 3 ? `rgba(${28 + i * 4},${12 + i},${8},0.9)` : accent;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 7) {
      const n = fbm(x * 0.005 + i * 2.1, t * 0.012, 3);
      ctx.lineTo(
        x,
        yBase +
          Math.sin(x * 0.0065 + i * 1.55) * (26 + i * 11) +
          Math.sin(x * 0.019 + i) * 9 +
          n * 18
      );
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  // Rising heat shimmer columns (atmosphere, not flame art)
  ctx.strokeStyle = "rgba(255,190,120,0.55)";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 12; i++) {
    const x0 = w * (0.08 + i * 0.075) + Math.sin(t * 0.9 + i) * 6;
    ctx.globalAlpha = 0.08 + (i % 3) * 0.03;
    ctx.beginPath();
    for (let s = 0; s < 18; s++) {
      const y = h * 0.55 - s * (h * 0.018);
      const x = x0 + Math.sin(s * 0.55 + t * 2.4 + i) * (4 + s * 0.35);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── rain-glass: fogged cool pane + stick–slide trails (light world) ─── */
const rainGlass: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg, reducedMotion } = m;
  const time = reducedMotion ? 0 : t;
  // Cool daylight glass — never a dark-water twin
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const pane = ctx.createLinearGradient(0, 0, 0, h);
  pane.addColorStop(0, "#e4ebf2");
  pane.addColorStop(0.4, "#c8d4e0");
  pane.addColorStop(1, "#a8b8c8");
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = pane;
  ctx.fillRect(0, 0, w, h);
  // Frost / fog veils (horizontal sheets, not sea bands)
  for (let i = 0; i < 5; i++) {
    const y =
      h * (0.08 + i * 0.18) +
      (reducedMotion ? 0 : Math.sin(time * 0.1 + i) * 10);
    const g = ctx.createLinearGradient(0, y - 40, 0, y + 55);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.45, "rgba(236,242,248,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 40, w, 95);
  }
  softOrb(m, w * 0.55, h * 0.35, w * 0.45, glow, 0.22);
  // Static condensation grit
  for (let i = 0; i < 48; i++) {
    const x = hash2(i, 80) * w;
    const y = hash2(i, 81) * h;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.08 + hash2(i, 82) * 0.1;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + hash2(i, 83) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const wind = pointer.active ? (pointer.x / w - 0.5) * 48 : 8;
  const dropCount = reducedMotion ? 12 : 64;
  // Stick–slide trails: elongated path + bead at tip (not emoji rain)
  for (let i = 0; i < dropCount; i++) {
    const col = hash2(i, 86);
    const speed = 0.5 + hash2(i, 84) * 0.5;
    const phase = reducedMotion
      ? hash2(i, 85)
      : (time * speed * 0.2 + hash2(i, 85)) % 1;
    // Sawtooth stick then slide
    const stick = Math.min(1, phase * 1.35);
    const slide = Math.max(0, phase - 0.55) / 0.45;
    const x0 =
      col * w +
      Math.sin((reducedMotion ? 0 : time) * 0.12 + i) * 4 +
      wind * slide * 0.2;
    const y0 = phase * (h + 36) - 18;
    const len = 18 + (i % 7) * 8 + stick * 10;
    ctx.strokeStyle = "rgba(45,70,95,0.75)";
    ctx.globalAlpha = 0.22 + (i % 4) * 0.05;
    ctx.lineWidth = 1.2 + (i % 3 === 0 ? 0.7 : 0);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + wind * 0.04, y0 + len);
    ctx.stroke();
    ctx.globalAlpha = Math.min(0.55, ctx.globalAlpha * 1.6);
    ctx.beginPath();
    ctx.ellipse(
      x0 + wind * 0.04,
      y0 + len,
      1.6 + hash2(i, 87) * 1.2,
      2.4 + hash2(i, 88),
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(35,55,75,0.85)";
    ctx.fill();
  }
  // Cursor clears local fog (pane wipe)
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 130, "rgba(220,230,240,0.95)", 0.5);
  }
  ctx.globalAlpha = 1;
};

/* ─── tokyo-neon: wet asphalt + HOT magenta/cyan pillars (no purple soup, no sign drawings) ─── */
const tokyoNeon: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, bg, elevated, pointer } = m;
  // Cool asphalt plane — not violet wash
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const asphalt = ctx.createLinearGradient(0, 0, 0, h);
  asphalt.addColorStop(0, elevated);
  asphalt.addColorStop(0.45, bg);
  asphalt.addColorStop(0.72, "#040608");
  asphalt.addColorStop(1, "#020304");
  ctx.fillStyle = asphalt;
  ctx.fillRect(0, 0, w, h);
  // Wet scanlines (street reflection structure)
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 3) {
    const hot = y % 12 === 0;
    ctx.strokeStyle = hot ? glow : accent;
    ctx.globalAlpha = hot ? 0.1 : 0.045;
    ctx.beginPath();
    const wobble = Math.sin(t * 0.45 + y * 0.04) * 0.4;
    ctx.moveTo(0, y + wobble);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Few HOT vertical neon pillars — chroma bleed twins, not neon-soup wash
  ctx.globalCompositeOperation = "lighter";
  const followX = pointer.active ? pointer.x : w * 0.58;
  const pillars = [
    { u: 0.18, magenta: true, width: 14 },
    { u: 0.42, magenta: false, width: 10 },
    { u: 0.68, magenta: true, width: 18 },
  ];
  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i];
    const drift = Math.sin(t * 0.12 + i * 1.7) * w * 0.015;
    const lag =
      i === 1 ? (followX / w - 0.5) * w * 0.18 : 0;
    const x = w * p.u + drift + lag;
    const hot = p.magenta
      ? "rgba(255,30,200,1)"
      : "rgba(0,235,255,1)";
    const core = ctx.createLinearGradient(x - p.width, 0, x + p.width * 3.5, 0);
    core.addColorStop(0, "rgba(0,0,0,0)");
    core.addColorStop(0.28, hot);
    core.addColorStop(0.45, p.magenta ? accent : glow);
    core.addColorStop(0.7, "rgba(0,0,0,0)");
    core.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = core;
    ctx.fillRect(x - p.width, 0, p.width * 4.2, h);
    // Chroma offset twin (±1–2px feel via wider soft bleed)
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = p.magenta ? glow : accent;
    ctx.fillRect(x + 4, 0, p.width * 3.2, h);
  }
  ctx.globalCompositeOperation = "source-over";
  // Puddle speculars — elongated street wetness reflecting pillars
  for (let i = 0; i < 4; i++) {
    const px = w * (0.16 + i * 0.22) + Math.sin(t * 0.22 + i) * 10;
    const py = h * (0.74 + (i % 2) * 0.08);
    const eg = ctx.createRadialGradient(px, py, 0, px, py, 85);
    eg.addColorStop(
      0,
      i % 2 === 0 ? "rgba(255,70,210,0.9)" : "rgba(40,240,255,0.9)"
    );
    eg.addColorStop(0.35, i % 2 === 0 ? accent : glow);
    eg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(px, py, 78, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bottom wet plane darken
  const wet = ctx.createLinearGradient(0, h * 0.55, 0, h);
  wet.addColorStop(0, "rgba(0,0,0,0)");
  wet.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = wet;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  ctx.globalAlpha = 1;
};

/* ─── ink-paper: LIGHT warm paper, letterpress grain, slow ink bleed ─── */
const inkPaper: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, t, pointer, reducedMotion } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Warm gallery paper plane (cream — never cool ice blue)
  const g = ctx.createLinearGradient(0, 0, w * 0.2, h);
  g.addColorStop(0, "#fff9ef");
  g.addColorStop(0.45, elevated);
  g.addColorStop(1, "#e2d8c6");
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Soft print corner burn (letterpress plate, not UI card)
  const corners: [number, number][] = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ];
  for (const [cx, cy] of corners) {
    softOrb(m, cx, cy, Math.max(w, h) * 0.38, "rgba(28,24,18,0.55)", 0.28);
  }
  // Letterpress fibre grain (multiply feel via dark dots)
  const grainT = reducedMotion ? 0 : t * 0.02;
  for (let i = 0; i < 320; i++) {
    const x = hash2(i, 90) * w;
    const y = hash2(i, 91) * h;
    const n = fbm(x * 0.018, y * 0.018 + grainT, 3);
    if (n < 0.5) continue;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.07 + (n - 0.5) * 0.2;
    ctx.fillRect(x, y, 1.2 + (i % 3 === 0 ? 0.8 : 0), 1.2);
  }
  // Domain-warped ink blot — signature on light paper
  const blot = mixPointer(w * 0.38, h * 0.44, pointer, reducedMotion ? 0 : 0.16);
  const breath = reducedMotion ? 0 : Math.sin(t * 0.055) * 14;
  const br = 88 + breath;
  ctx.fillStyle = "rgba(16,14,12,0.94)";
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const warp = fbm(
      Math.cos(a) * 1.4 + (reducedMotion ? 0 : t * 0.04),
      Math.sin(a) * 1.4,
      4
    );
    const rr = br * (0.48 + warp * 0.62);
    const x = blot.x + Math.cos(a) * rr;
    const y = blot.y + Math.sin(a) * rr * 0.78;
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  softOrb(m, blot.x, blot.y, br * 0.8, "rgba(18,16,14,0.92)", 0.5);
  // Feathered bleed tendrils (slow settle)
  if (!reducedMotion) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.35;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + t * 0.018;
      const len = br * (0.65 + hash2(i, 92) * 0.55);
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(blot.x, blot.y);
      ctx.quadraticCurveTo(
        blot.x + Math.cos(a + 0.35) * len * 0.48,
        blot.y + Math.sin(a + 0.35) * len * 0.38,
        blot.x + Math.cos(a) * len,
        blot.y + Math.sin(a) * len * 0.72
      );
      ctx.stroke();
    }
  }
  // Gallery daylight pool (upper third)
  softOrb(m, w * 0.52, h * 0.22, w * 0.48, "rgba(255,252,245,0.7)", 0.32);
  // Cursor micro speckles (cap ~3 clusters)
  if (pointer.active && !reducedMotion) {
    for (let i = 0; i < 3; i++) {
      const sx = pointer.x + (hash2(i, 93) - 0.5) * 28;
      const sy = pointer.y + (hash2(i, 94) - 0.5) * 28;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }
  ctx.globalAlpha = 1;
};

/* ─── botanical: crafty herbarium pollen field (sparse — not sparkle spam) ─── */
const botanical: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  // Specimen-table gold wash + soft canopy veil (no shafts, no vines)
  softOrb(m, w * 0.5, h * 0.92, w * 0.58, "rgba(210,176,88,0.85)", 0.38);
  softOrb(m, w * 0.32, h * 0.78, w * 0.32, accent, 0.16);
  softOrb(m, w * 0.68, h * 0.22, w * 0.4, glow, 0.14);
  softOrb(m, w * 0.5, h * 0.08, w * 0.55, "rgba(120,150,90,0.55)", 0.18);
  const ax = pointer.active ? pointer.x : w * 0.5;
  const ay = pointer.active ? pointer.y : h * 0.55;
  const count = reducedMotion ? 22 : 48;
  const time = reducedMotion ? 0 : t;
  for (let i = 0; i < count; i++) {
    const rise = 0.006 + hash2(i, 3) * 0.01;
    const brownian =
      Math.sin(time * 0.35 + i * 1.7) * 10 +
      Math.cos(time * 0.22 + i * 0.9) * 7 +
      (fbm(i * 0.4 + time * 0.08, hash2(i, 8) * 2, 2) - 0.5) * 14;
    let x = hash2(i, 2) * w + brownian;
    let y = reducedMotion
      ? hash2(i, 5) * h * 0.85 + h * 0.08
      : h - ((time * rise * h + hash2(i, 5) * h) % (h * 1.12));
    if (pointer.active) {
      const dx = ax - x;
      const dy = ay - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 200) {
        const pull = (1 - dist / 200) * 0.04;
        x += dx * pull;
        y += dy * pull * 0.7;
      }
    }
    const flake = i % 9 === 0;
    ctx.fillStyle = i % 5 === 0 ? glow : accent;
    ctx.globalAlpha = 0.18 + hash2(i, 9) * 0.2;
    if (flake) {
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        2.2 + hash2(i, 11) * 1.8,
        1.1 + hash2(i, 12) * 0.8,
        time * 0.15 + i,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      const r = 0.7 + hash2(i, 11) * 1.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

/* ─── aurora: northern curtains — vertical green→violet sheets (≠ nebula / ≠ jazz) ─── */
const aurora: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, reducedMotion, pointer } = m;
  const time = reducedMotion ? 0.35 : t;
  const pull = pointer.active ? (pointer.x / w - 0.5) * 0.16 : 0;

  // Cold northern horizon wash — grounds curtains as sky phenomena
  const horizon = ctx.createLinearGradient(0, h * 0.55, 0, h);
  horizon.addColorStop(0, "rgba(0,0,0,0)");
  horizon.addColorStop(0.45, "rgba(40,70,90,0.18)");
  horizon.addColorStop(1, "rgba(10,30,50,0.45)");
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.5, h * 0.12, w * 0.55, "rgba(80,140,180,0.35)", 0.22);

  // Curtain sheets: domain-warped vertical ribbons with crown→tip color ramp
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let band = 0; band < 7; band++) {
    const xBase =
      w * (0.08 + band * 0.14) + Math.sin(time * 0.11 + band * 1.3) * 40;
    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];
    for (let y = h * 0.04; y <= h * 0.88; y += 5) {
      const u = y / h;
      const n = fbm(band * 0.85 + time * 0.11, u * 2.6 + time * 0.06, 4);
      const warp = fbm(u * 1.3 + band * 0.4, time * 0.05, 3) - 0.5;
      const x =
        xBase +
        (n - 0.5) * 90 +
        warp * 55 +
        pull * h * (1 - u) +
        Math.sin(u * 5.5 + time * 0.32 + band) * 18;
      // Width breathes — curtain sheet, not a neon slab
      const half = (18 + (1 - u) * 22 + n * 14) * (0.85 + (band % 3) * 0.08);
      left.push({ x: x - half, y });
      right.push({ x: x + half, y });
    }
    // Soft fill sheet
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = right.length - 1; i >= 0; i--)
      ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    const midX = xBase + pull * 40;
    const sheet = ctx.createLinearGradient(midX, 0, midX, h * 0.9);
    if (band % 3 === 0) {
      sheet.addColorStop(0, accent);
      sheet.addColorStop(0.45, "rgba(90,220,200,0.85)");
      sheet.addColorStop(1, "rgba(120,160,255,0.15)");
    } else if (band % 3 === 1) {
      sheet.addColorStop(0, "rgba(190,130,255,0.95)");
      sheet.addColorStop(0.4, glow);
      sheet.addColorStop(1, "rgba(80,100,200,0.12)");
    } else {
      sheet.addColorStop(0, "rgba(140,255,210,0.9)");
      sheet.addColorStop(0.5, accent);
      sheet.addColorStop(1, "rgba(160,120,255,0.18)");
    }
    ctx.globalAlpha = 0.16 + band * 0.028;
    ctx.fillStyle = sheet;
    ctx.fill();
    // Bright spine
    ctx.beginPath();
    for (let i = 0; i < left.length; i++) {
      const x = (left[i].x + right[i].x) * 0.5;
      if (i === 0) ctx.moveTo(x, left[i].y);
      else ctx.lineTo(x, left[i].y);
    }
    ctx.strokeStyle =
      band % 3 === 0 ? accent : band % 3 === 1 ? "rgba(180,120,255,0.95)" : glow;
    ctx.globalAlpha = 0.28 + band * 0.03;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";

  // Fine vertical filaments — still-readable at reduced motion
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = accent;
  for (let i = 0; i < 36; i++) {
    const x = ((i / 36 + time * 0.012) % 1) * w;
    const n = fbm(i * 0.3, time * 0.07, 2);
    ctx.globalAlpha = 0.14 + n * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.08);
    ctx.lineTo(x + (n - 0.5) * 28, h * (0.48 + n * 0.32));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (pointer.active) {
    softOrb(m, pointer.x, h * 0.28, 110, accent, 0.14);
  }
};

/* ─── candlelit-library: single amber pool + flicker — no shelves / candle art ─── */
const candlelit: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, pointer, reducedMotion } = m;
  const flicker = reducedMotion
    ? 1
    : 1 +
      Math.sin(t * 8) * 0.05 +
      Math.sin(t * 19) * 0.025 +
      Math.sin(t * 1.7) * 0.018;
  // Floor-weighted intimate pool (eases toward cursor, max ~60px)
  const c = mixPointer(w * 0.5, h * 0.58, pointer, reducedMotion ? 0 : 0.09);
  // Deep room vignette around the single source
  const vig = ctx.createRadialGradient(
    c.x,
    c.y,
    24,
    c.x,
    c.y,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(0.4, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.78)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  // One breathing warm radial — no multi-orb festival field
  const swayX = reducedMotion ? 0 : Math.sin(t * 0.22) * 10;
  softOrb(
    m,
    c.x + swayX,
    c.y,
    Math.max(w, h) * 0.5 * flicker,
    "rgba(255,186,96,0.38)",
    1
  );
  softOrb(m, c.x, c.y + 22, Math.max(w, h) * 0.28 * flicker, glow, 0.78);
  softOrb(m, c.x, c.y + 10, 48 * flicker, accent, 0.42);
  softOrb(m, c.x, c.y + 6, 18 * flicker, "rgba(255,236,200,0.95)", 0.35);
  // Sparse dust motes drifting through the cone (not lantern orbs)
  const moteN = reducedMotion ? 8 : 20;
  for (let i = 0; i < moteN; i++) {
    const a = hash2(i, 100) * Math.PI * 2;
    const r = hash2(i, 101) * Math.max(w, h) * 0.22;
    const drift = reducedMotion ? 0 : t * 0.09;
    const x = c.x + Math.cos(a + drift) * r;
    const y = c.y + Math.sin(a * 0.65 + drift * 0.8) * r * 0.55 - 8;
    ctx.fillStyle = "rgba(255,220,170,0.75)";
    ctx.globalAlpha = 0.12 + hash2(i, 102) * 0.14;
    ctx.fillRect(x, y, 1.3, 1.3);
  }
  ctx.globalAlpha = 1;
};

/* ─── brutalist: hard daylight on board-form concrete (PRESS SLAB contrast) ─── */
const brutalist: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, t, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Hard top-left daylight — architectural, not soft fog
  const day = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.6);
  day.addColorStop(0, "rgba(255,255,255,0.78)");
  day.addColorStop(0.22, "rgba(255,255,255,0.22)");
  day.addColorStop(0.55, "rgba(0,0,0,0)");
  day.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = day;
  ctx.fillRect(0, 0, w, h);
  // Board-form vertical ribs (concrete pour marks — abstract, not clip art)
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const x = w * (0.04 + i * 0.07) + Math.sin(t * 0.008 + i) * 2;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.07 + (i % 3 === 0 ? 0.05 : 0);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (i % 2 === 0 ? 3 : -2), h);
    ctx.stroke();
  }
  // Concrete grit / aggregate noise
  for (let i = 0; i < 240; i++) {
    const x = hash2(i, 110) * w;
    const y = hash2(i, 111) * h;
    const n = fbm(x * 0.045, y * 0.045, 3);
    if (n < 0.42) continue;
    ctx.fillStyle = n > 0.62 ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.14)";
    ctx.globalAlpha = 0.55 + (n - 0.42) * 0.4;
    ctx.fillRect(x, y, 1.4 + n, 1.4);
  }
  // Hard shadow slab — knife edge, slow crawl
  const edgeX = w * (0.5 + Math.sin(t * 0.012) * 0.04);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.moveTo(edgeX, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(edgeX - w * 0.08, h);
  ctx.closePath();
  ctx.fill();
  // Second massing block
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(w * 0.06, h * 0.32, w * 0.26, h * 0.4);
  // Plinth / horizon band
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = elevated;
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  // Single hard rule (structure, not decorative grid soup)
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.lineTo(w, h * 0.78);
  ctx.stroke();
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w * 0.04, h * 0.05, w * 0.92, h * 0.7);
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 85, "rgba(255,255,255,0.65)", 0.2);
  }
  ctx.globalAlpha = 1;
};

/* ─── fog-moor: quiet heather sheets — not a green recolour of forest ─── */
const fogMoor: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, glow, accent, pointer, reducedMotion, bg } = m;
  // Cool grey-sage air — desaturated vs canopy chlorophyll
  softOrb(m, w * 0.5, h * 0.2, w * 0.7, "rgba(170,180,175,0.35)", 0.22);
  softOrb(m, w * 0.5, h * 0.85, w * 0.6, "rgba(40,48,44,0.7)", 0.28);
  const speeds = [0.015, 0.028, 0.04, 0.055];
  const time = reducedMotion ? 0 : t;
  for (let i = 0; i < 4; i++) {
    const y =
      h * (0.12 + i * 0.18) +
      Math.sin(time * speeds[i] * 8 + i * 1.4) * (14 + i * 4);
    const g = ctx.createLinearGradient(0, y - 48, 0, y + 110);
    g.addColorStop(0, "rgba(200,208,200,0)");
    g.addColorStop(0.35, "rgba(186,196,188,0.55)");
    g.addColorStop(0.5, accent);
    g.addColorStop(0.65, glow);
    g.addColorStop(1, "rgba(200,208,200,0)");
    // Far layers paler/slower; near layers denser but still quiet
    ctx.globalAlpha = 0.14 + i * 0.05;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) {
      const n = fbm(x * 0.0035 + time * speeds[i], i * 1.1, 3);
      ctx.lineTo(x, y + (n - 0.5) * 28);
    }
    ctx.lineTo(w, y + 120);
    ctx.lineTo(0, y + 120);
    ctx.closePath();
    ctx.fill();
  }
  // Soft mid veil — quieter than prior swallow; titles stay legible
  ctx.globalAlpha = 0.22;
  const mid = ctx.createLinearGradient(0, h * 0.38, 0, h * 0.68);
  mid.addColorStop(0, "rgba(190,198,192,0)");
  mid.addColorStop(0.5, "rgba(198,206,198,0.45)");
  mid.addColorStop(1, "rgba(190,198,192,0)");
  ctx.fillStyle = mid;
  ctx.fillRect(0, h * 0.38, w, h * 0.3);
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 140, bg, 0.55);
  }
  ctx.globalAlpha = 1;
};

/* ─── volcanic: basalt magma cracks + bottom heat (≠ saffron dust swirl) ─── */
const volcanic: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Basalt mottling (turbulence — rock, not spice air)
  for (let i = 0; i < 48; i++) {
    const ux = hash2(i, 300);
    const uy = hash2(i, 301);
    const n = turbulence(ux * 4 + t * 0.02, uy * 4, 4);
    if (n < 0.35) continue;
    softOrb(
      m,
      ux * w,
      h * 0.35 + uy * h * 0.7,
      40 + n * 90,
      "rgba(40,16,12,0.95)",
      0.12 + n * 0.18
    );
  }
  const glowX = pointer.active ? w * 0.5 + (pointer.x / w - 0.5) * w * 0.2 : w * 0.5;
  softOrb(m, glowX, h * 0.98, h * 0.58, accent, 0.42);
  softOrb(m, glowX, h * 1.02, h * 0.32, "rgba(255,120,40,0.95)", 0.48);
  softOrb(m, glowX, h * 1.05, h * 0.18, "rgba(255,220,80,0.9)", 0.35);
  // Magma crack network (primary thumbnail read)
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 11; i++) {
    const x0 = w * (0.06 + hash2(i, 200) * 0.88);
    const y0 = h * (0.38 + hash2(i, 201) * 0.55);
    const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7));
    ctx.strokeStyle = glow;
    ctx.globalAlpha = 0.35 * pulse;
    ctx.lineWidth = 3.2 + hash2(i, 202) * 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    let x = x0;
    let y = y0;
    for (let s = 0; s < 10; s++) {
      x += (hash2(i, 210 + s) - 0.48) * 48;
      y += 14 + hash2(i, 220 + s) * 26;
      ctx.lineTo(x, Math.min(h * 0.99, y));
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,210,70,0.95)";
    ctx.globalAlpha = 0.4 * pulse;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  // Sparse rising sparks from crack mouths (not floating spice field)
  for (let i = 0; i < 42; i++) {
    let x = hash2(i, 1) * w + Math.sin(t * 0.5 + i) * 10;
    const speed = 0.06 + hash2(i, 2) * 0.09;
    const life = (t * speed + hash2(i, 3)) % 1;
    const y = h * 0.97 - life * h * 0.55;
    if (pointer.active) x += (pointer.x - x) * 0.04 * (1 - life);
    const hot = life < 0.2;
    ctx.fillStyle = hot ? "rgba(255,240,140,0.95)" : accent;
    ctx.globalAlpha = (1 - life) * (0.4 + hash2(i, 4) * 0.35);
    const s = 1.1 + hash2(i, 5) * 2.2 * (1 - life * 0.5);
    ctx.fillRect(x, y, s, s * 1.4);
  }
  // Mild heat distortion bands above magma
  ctx.strokeStyle = "rgba(255,100,50,0.5)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.55 + i * 0.06) + Math.sin(t * 1.3 + i) * 3;
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const yy = y + Math.sin(x * 0.05 + t * 1.8 + i) * 5;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* ─── arctic-ice: LIGHT cool ice shelf, crystalline diagonals — ≠ ink cream ─── */
const arcticIce: Painter = (m) => {
  const { ctx, w, h, bg, elevated, accent, glow, t, pointer, reducedMotion } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Cool high-key sky wash (blue-grey — never warm paper)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, "#eef6fb");
  sky.addColorStop(0.55, elevated);
  sky.addColorStop(1, bg);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.5, h * 0.12, w * 0.58, "rgba(255,255,255,0.9)", 0.72);
  softOrb(m, w * 0.48, h * 0.1, w * 0.26, glow, 0.28);
  // Ice shelf floor — cold specular plane
  const floorY = h * 0.66;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = elevated;
  ctx.fillRect(0, floorY, w, h - floorY);
  const floor = ctx.createLinearGradient(0, floorY, 0, h);
  floor.addColorStop(0, "rgba(255,255,255,0.5)");
  floor.addColorStop(0.45, "rgba(170,200,220,0.2)");
  floor.addColorStop(1, "rgba(70,110,140,0.18)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, w, h - floorY);
  // Primary crystalline diagonals (~62°)
  const lineCount = 11;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = accent;
  for (let i = 0; i < lineCount; i++) {
    const x0 = (w / (lineCount - 1)) * i - w * 0.12;
    const shimmer = reducedMotion
      ? 0.14
      : 0.1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.1 + i * 0.9));
    ctx.globalAlpha = shimmer;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + w * 0.28, floorY + 8);
    ctx.stroke();
  }
  // Secondary fracture web (thin white edges — no snowflake icons)
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const x0 = hash2(i, 125) * w;
    const y0 = hash2(i, 126) * floorY;
    const dx = (hash2(i, 127) - 0.35) * 140;
    const dy = 28 + hash2(i, 128) * 70;
    ctx.globalAlpha = 0.2 + hash2(i, 129) * 0.12;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx, y0 + dy);
    ctx.stroke();
  }
  // Frost sparkles — hash flashes only
  if (!reducedMotion) {
    for (let i = 0; i < 44; i++) {
      if (Math.sin(t * 2.1 + i * 3.05) < 0.72) continue;
      const x = hash2(i, 120) * w;
      const y = hash2(i, 121) * floorY;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.globalAlpha = 0.38;
      ctx.fillRect(x, y, 1.8, 1.8);
    }
  }
  // Shelf ridge noise along the ice plane
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    const y = floorY + i * h * 0.05;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 14) {
      const r = ridge(x * 0.009, i + (reducedMotion ? 0 : t * 0.018), 3);
      ctx.lineTo(x, y + (r - 0.5) * 10);
    }
    ctx.stroke();
  }
  if (pointer.active) {
    softOrb(m, pointer.x, pointer.y, 75, "rgba(255,255,255,0.88)", 0.22);
  }
  ctx.globalAlpha = 1;
};

/* ─── orchard-dusk: violet fruit-bloom haze + slow petal fall ─── */
const orchardDusk: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  const time = reducedMotion ? 0 : t;
  const breathe = 1 + Math.sin(time * 0.35) * 0.04;
  const swirl = mixPointer(w * 0.5, h * 0.4, pointer, 0.18);
  // Dual-tone dusk blooms (rose / violet) — distinct from green herbarium
  softOrb(m, swirl.x, swirl.y, w * 0.4 * breathe, glow, 0.36);
  softOrb(m, w * 0.26, h * 0.58, 170 * breathe, "rgba(190,90,150,0.85)", 0.24);
  softOrb(m, w * 0.74, h * 0.46, 150 * breathe, accent, 0.22);
  softOrb(m, w * 0.5, h * 0.78, 160, "rgba(120,60,110,0.8)", 0.2);
  softOrb(m, w * 0.5, h * 0.12, w * 0.45, "rgba(80,50,100,0.5)", 0.16);
  const flakes = reducedMotion ? 12 : 28;
  for (let i = 0; i < flakes; i++) {
    const fall = 0.008 + hash2(i, 130) * 0.012;
    let x =
      hash2(i, 131) * w +
      Math.sin(time * 0.28 + i) * 18 +
      (fbm(i * 0.3 + time * 0.05, 2.2, 2) - 0.5) * 20;
    const y = reducedMotion
      ? hash2(i, 132) * h
      : ((time * fall * h + hash2(i, 132) * h) % (h + 28)) - 14;
    x += (swirl.x - x) * 0.02 * Math.sin(time * 0.18 + i);
    ctx.fillStyle = i % 3 === 0 ? glow : accent;
    ctx.globalAlpha = 0.16 + hash2(i, 133) * 0.18;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      3 + hash2(i, 134) * 4,
      1.6 + hash2(i, 135) * 2,
      time * 0.12 + i,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── midnight-jazz: club shafts + smoke haze + amber floor orbs (≠ neon slabs) ─── */
const midnightJazz: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, reducedMotion, pointer } = m;
  const time = reducedMotion ? 0.8 : t;

  // Club indigo fill + warm floor rim (architecture of light, not signage)
  softOrb(m, w * 0.22, h * 0.88, 280, accent, 0.32);
  softOrb(m, w * 0.78, h * 0.82, 220, "rgba(40,50,110,0.9)", 0.28);
  const floor = ctx.createLinearGradient(0, h * 0.62, 0, h);
  floor.addColorStop(0, "rgba(0,0,0,0)");
  floor.addColorStop(0.55, "rgba(20,24,48,0.35)");
  floor.addColorStop(1, "rgba(8,10,22,0.65)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, w, h);

  // Vertical ceiling shafts — soft cones, organic edges (distinct from tokyo neon pillars)
  const shafts = [
    [0.22, 0.12],
    [0.48, 0.08],
    [0.72, 0.14],
  ] as const;
  const leanBias = pointer.active ? (pointer.x / w - 0.5) * 28 : 0;
  for (let i = 0; i < shafts.length; i++) {
    const [ux, top] = shafts[i];
    const x0 = w * ux + Math.sin(time * 0.08 + i) * 10 + leanBias * (0.4 + i * 0.15);
    const breath = reducedMotion
      ? 1
      : 1 + Math.sin(time * 0.9 + i * 1.4) * 0.06;
    const g = ctx.createLinearGradient(x0, h * top, x0 + leanBias * 0.3, h * 0.78);
    g.addColorStop(0, "rgba(200,220,255,0.55)");
    g.addColorStop(0.35, accent);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.18 * breath;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - 10, h * top);
    ctx.lineTo(x0 + 10, h * top);
    ctx.lineTo(x0 + 55 * breath + leanBias * 0.2, h * 0.78);
    ctx.lineTo(x0 - 55 * breath + leanBias * 0.2, h * 0.78);
    ctx.closePath();
    ctx.fill();
  }

  // Cigarette-smoke ribbons — curling columns, blue haze
  for (let p = 0; p < 6; p++) {
    ctx.beginPath();
    const x0 = w * (0.14 + p * 0.14);
    for (let s = 0; s < 48; s++) {
      const u = s / 48;
      const y = h * (0.92 - u * 0.78);
      const n = fbm(p * 0.55 + time * 0.26, u * 3.2 + time * 0.1, 4);
      const bias = pointer.active ? (pointer.x / w - 0.5) * 40 * u : 0;
      const x =
        x0 +
        (n - 0.5) * 60 +
        Math.sin(u * 4.2 + time * 0.42 + p) * 22 +
        bias;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = p % 2 === 0 ? accent : "rgba(130,150,210,0.9)";
    ctx.globalAlpha = 0.14 + (p % 3) * 0.025;
    ctx.lineWidth = 20 - p * 2.2;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Warm brass spotlight ellipses on the floor / stage plane
  const spots = [
    [0.28, 0.74, 95, 30],
    [0.52, 0.58, 72, 24],
    [0.76, 0.7, 105, 32],
  ] as const;
  const lx = pointer.active ? pointer.x : w * 0.5;
  for (let i = 0; i < spots.length; i++) {
    const [ux, uy, rx, ry] = spots[i];
    const x = w * ux + (i === 1 ? (lx / w - 0.5) * 48 : 0);
    const y = h * uy;
    const eg = ctx.createRadialGradient(x, y, 0, x, y, rx);
    eg.addColorStop(0, "rgba(255,205,110,0.9)");
    eg.addColorStop(0.32, glow);
    eg.addColorStop(1, "rgba(0,0,0,0)");
    const pulse = reducedMotion
      ? 0.42
      : 0.38 + 0.1 * Math.sin(time * 1.15 + i);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      rx,
      ry,
      Math.sin(time * 0.09 + i) * 0.18,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Rim brass mote near ceiling / follow soft cursor
  softOrb(m, lx, h * 0.26, 70, glow, 0.28);
  softOrb(m, w * 0.15, h * 0.2, 50, "rgba(255,190,100,0.5)", 0.12);
  ctx.globalAlpha = 1;
};

/* ─── coral-reef: warm dual-hue shallow caustics + biolume (≠ ocean) ─── */
const coralReef: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  const time = reducedMotion ? 0.4 : t;
  // Warm sandy shallows + turquoise surface (upper-weighted light)
  softOrb(m, w * 0.5, h * 0.08, w * 0.7, glow, 0.38);
  softOrb(m, w * 0.45, h * 0.95, w * 0.55, "rgba(255,140,90,0.55)", 0.32);
  softOrb(m, w * 0.7, h * 0.88, w * 0.35, accent, 0.22);
  const nudge = pointer.active ? (pointer.x / w - 0.5) * 0.025 : 0;
  const step = Math.max(9, Math.floor(w / 72));
  ctx.globalCompositeOperation = "lighter";
  // Dual caustic layers out of phase — coral then cyan (busier / warmer than ocean)
  for (let layer = 0; layer < 2; layer++) {
    const phase = time * (0.55 + layer * 0.08) + layer * 1.7;
    const freq = 1.35 + layer * 0.25;
    ctx.strokeStyle = layer === 0 ? accent : glow;
    ctx.lineWidth = layer === 0 ? 1.8 : 1.35;
    // Upper-third density bias
    for (let row = 0; row < 9; row++) {
      const yNorm = 0.06 + row * 0.075;
      if (yNorm > 0.72 && layer === 1) continue;
      ctx.globalAlpha = (0.14 + row * 0.012) * (1.15 - yNorm * 0.5);
      ctx.beginPath();
      const yBase = h * yNorm;
      for (let x = 0; x <= w; x += step) {
        const u = x / w + nudge;
        const y =
          yBase +
          Math.sin(u * 16 * freq + phase + row) * (8 + row * 1.4) +
          Math.sin(u * 7 * freq - phase * 0.7 + layer) * 14 +
          Math.cos(u * 3.2 + phase * 0.4) * 6 +
          fbm(u * 4 + layer, row * 0.5 + time * 0.12, 2) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = "source-over";
  // Warm coral fleck clusters (abstract — no fish / polyps)
  for (let c = 0; c < 6; c++) {
    const cx =
      w * (0.1 + c * 0.15) +
      (reducedMotion ? 0 : Math.sin(time * 0.08 + c) * 8);
    const cy = h * (0.58 + hash2(c, 300) * 0.32);
    for (let i = 0; i < 14; i++) {
      const a = hash2(c * 20 + i, 301) * Math.PI * 2;
      const r = hash2(c * 20 + i, 302) * 36;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.65;
      ctx.fillStyle = i % 3 === 0 ? glow : accent;
      ctx.globalAlpha = 0.28 + hash2(c * 20 + i, 303) * 0.28;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + hash2(c * 20 + i, 304) * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Biolume motes drifting up
  const moteCount = reducedMotion ? 10 : 28;
  for (let i = 0; i < moteCount; i++) {
    let x =
      hash2(i, 20) * w +
      (reducedMotion ? 0 : Math.sin(time * 0.5 + i) * 7);
    const y = reducedMotion
      ? hash2(i, 22) * h * 0.85 + h * 0.08
      : h -
        ((time * (0.02 + hash2(i, 21) * 0.03) * h + hash2(i, 22) * h) % h);
    if (pointer.active) x += (pointer.x - x) * 0.025;
    ctx.fillStyle = i % 2 === 0 ? accent : glow;
    ctx.globalAlpha = 0.26 + hash2(i, 23) * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + hash2(i, 24) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/* ─── wheatfield: light straw field + wind-driven grain texture (no stalk icons) ─── */
const wheatfield: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg, elevated } = m;
  // Pale late-summer sky (light heat pole — UI stays dark-on-straw)
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#f4ecd0");
  sky.addColorStop(0.35, bg);
  sky.addColorStop(0.62, elevated);
  sky.addColorStop(1, "#c4ae6a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.5, h * 0.12, w * 0.55, glow, 0.35);
  softOrb(m, w * 0.5, h * 0.92, w * 0.7, "rgba(180,140,40,0.55)", 0.22);
  const windAmp = pointer.active ? 14 : 9;
  // Dense short grain strokes — field texture, not illustrated wheat
  ctx.lineCap = "round";
  for (let i = 0; i < 180; i++) {
    const col = i % 45;
    const row = Math.floor(i / 45);
    const x = (col / 44) * w + (hash2(i, 140) - 0.5) * 10;
    const yBase = h * (0.42 + row * 0.13) + hash2(i, 141) * 10;
    const phase = x * 0.018 + t * 1.1 + row * 0.7;
    const bend = Math.sin(phase) * windAmp + fbm(x * 0.01, t * 0.18, 2) * 5;
    const len = 14 + hash2(i, 142) * 16;
    ctx.strokeStyle = i % 4 === 0 ? "rgba(120,90,28,0.85)" : accent;
    ctx.globalAlpha = 0.18 + (i % 6) * 0.035;
    ctx.lineWidth = 1 + hash2(i, 143) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, yBase + len * 0.35);
    ctx.lineTo(x + bend, yBase - len * 0.55);
    ctx.stroke();
  }
  // Wind wave bands through the field
  ctx.strokeStyle = "rgba(90,70,25,0.55)";
  ctx.lineWidth = 1.15;
  for (let i = 0; i < 8; i++) {
    const y = h * (0.4 + i * 0.07) + Math.sin(t * 0.9 + i) * 3;
    ctx.globalAlpha = 0.1 + (i % 2) * 0.04;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 9) {
      const yy =
        y +
        Math.sin(x * 0.025 + t * 1.25 + i) * (6 + windAmp * 0.25) +
        fbm(x * 0.008, i + t * 0.1, 2) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Soft paper grain over field (tactile, not clip-art)
  for (let i = 0; i < 60; i++) {
    const x = hash2(i, 150) * w;
    const y = h * 0.35 + hash2(i, 151) * h * 0.65;
    ctx.fillStyle = "rgba(60,45,15,0.35)";
    ctx.globalAlpha = 0.06;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;
};

/* ─── mercury: liquid metal anisotropic sheens (PRESS SLAB readable) ─── */
const mercury: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, bg, elevated, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Brushed-metal base grade
  const grade = ctx.createLinearGradient(0, 0, w, h);
  grade.addColorStop(0, elevated);
  grade.addColorStop(0.35, bg);
  grade.addColorStop(0.65, "#080a0c");
  grade.addColorStop(1, elevated);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, w, h);
  const c = mixPointer(w * 0.55, h * 0.42, pointer, 0.42);
  // Domain-warped metallic valleys (dark troughs between sheens)
  for (let i = 0; i < 48; i++) {
    const ux = hash2(i, 130);
    const uy = hash2(i, 131);
    const wx = fbm(ux * 3 + t * 0.08, uy * 3, 3);
    const x = ux * w + (wx - 0.5) * 40;
    const y = uy * h;
    const n = ridge(ux * 4 + t * 0.05, uy * 2.2, 3);
    if (n < 0.45) continue;
    ctx.fillStyle = n > 0.7 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.22)";
    ctx.globalAlpha = 0.35 + n * 0.25;
    ctx.fillRect(x, y, 2.2 + n * 3, 1.2);
  }
  // Sharp diagonal anisotropic highlight bands
  for (let i = 0; i < 8; i++) {
    const offset = ((t * 0.07 + i * 0.14) % 1.5) - 0.25;
    ctx.save();
    ctx.translate(w * offset, 0);
    ctx.transform(1, 0, 0.58, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 70, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.35, accent);
    g.addColorStop(0.5, "rgba(255,255,255,0.95)");
    g.addColorStop(0.62, glow);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.22 + (i % 3 === 0 ? 0.12 : 0);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 78, h);
    ctx.restore();
  }
  // Quicksilver ripples around specular locus
  for (let i = 0; i < 4; i++) {
    const life = (t * 0.14 + i * 0.25) % 1;
    const rx = 24 + life * 150;
    const ry = 8 + life * 40;
    ctx.globalAlpha = 0.32 * (1 - life);
    ctx.strokeStyle = i % 2 === 0 ? glow : "rgba(255,255,255,0.95)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, Math.sin(t * 0.09) * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Primary specular lobe (cursor-led)
  const sx = c.x + Math.sin(t * 0.2) * 40;
  const sy = c.y;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 200);
  sg.addColorStop(0, "rgba(255,255,255,0.7)");
  sg.addColorStop(0.2, glow);
  sg.addColorStop(0.5, accent);
  sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.48;
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 180, 52, Math.sin(t * 0.09) * 0.32, 0, Math.PI * 2);
  ctx.fill();
  // Edge burn for PRESS SLAB chrome readability
  const burn = ctx.createLinearGradient(0, 0, w, h);
  burn.addColorStop(0, "rgba(0,0,0,0.28)");
  burn.addColorStop(0.5, "rgba(0,0,0,0)");
  burn.addColorStop(1, "rgba(0,0,0,0.32)");
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = burn;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
};

/* ─── machinery: industrial timing grid + amber pulse (no gear drawings) ─── */
const machinery: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, bg, elevated, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const grade = ctx.createLinearGradient(0, 0, 0, h);
  grade.addColorStop(0, elevated);
  grade.addColorStop(0.5, bg);
  grade.addColorStop(1, "#08090b");
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, w, h);
  // Faint isometric hatch — texture only, not gears
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.07;
  for (let i = -h; i < w + h; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h * 0.45, h);
    ctx.stroke();
  }
  // Measured timing grid (48px industrial module)
  const step = 48;
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "rgba(232,236,238,0.9)";
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }
  // HUD tick marks along top — status language, not icons
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    const x = w * (0.05 + i * 0.04);
    const tall = i % 4 === 0;
    ctx.globalAlpha = tall ? 0.35 : 0.14;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.06);
    ctx.lineTo(x, h * 0.06 + (tall ? 14 : 7));
    ctx.stroke();
  }
  // Amber status blocks — rectangular pulses, never warning-glyph clip art
  for (let i = 0; i < 5; i++) {
    const bx = w * (0.12 + i * 0.18);
    const by = h * (0.22 + (i % 2) * 0.48);
    const phase = Math.sin(t * (1.2 + i * 0.3) + i * 1.1);
    const on = phase > 0.05;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.8 + i);
    ctx.globalAlpha = on ? 0.28 + pulse * 0.32 : 0.05;
    ctx.fillStyle = accent;
    ctx.fillRect(bx - 16, by - 7, 32, 14);
    if (on) softOrb(m, bx, by, 26, glow, 0.35 + pulse * 0.15);
  }
  // Oscilloscope scan rule (horizontal — calm industrial, not radar dish)
  const scanY = ((t * 42) % (h + 30)) - 15;
  const scanBias = pointer.active ? (pointer.y - scanY) * 0.08 : 0;
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = glow;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, scanY + scanBias);
  ctx.lineTo(w, scanY + scanBias);
  ctx.stroke();
  // Soft afterglow trail under scan
  const trail = ctx.createLinearGradient(0, scanY - 20, 0, scanY + 4);
  trail.addColorStop(0, "rgba(0,0,0,0)");
  trail.addColorStop(1, "rgba(255,180,0,0.12)");
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = trail;
  ctx.fillRect(0, scanY - 20, w, 24);
  ctx.globalAlpha = 1;
};

/* ─── paper-lantern: soft multilobed festival glows — no lantern geometry ─── */
const paperLantern: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer, reducedMotion } = m;
  // 4 floating warm lobes (festival field ≠ candlelit single pool)
  const orbs = [
    [0.26, 0.34, 140],
    [0.66, 0.36, 120],
    [0.46, 0.64, 155],
    [0.78, 0.58, 100],
  ] as const;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < orbs.length; i++) {
    const [ux, uy, r] = orbs[i];
    const bobX = reducedMotion ? 0 : Math.sin(t * 0.32 + i * 1.15) * 14;
    const bobY = reducedMotion ? 0 : Math.cos(t * 0.26 + i * 0.9) * 12;
    let x = w * ux + bobX;
    let y = h * uy + bobY;
    if (pointer.active && !reducedMotion) {
      const d = Math.hypot(pointer.x - x, pointer.y - y);
      if (d < 260) {
        x += (pointer.x - x) * 0.06;
        y += (pointer.y - y) * 0.06;
      }
    }
    softOrb(m, x, y, r, i % 2 === 0 ? glow : accent, 0.38 + (i % 3) * 0.07);
    // Soft inner bloom only — never hard lantern disks / outlines
    softOrb(m, x, y, r * 0.35, "rgba(255,210,150,0.85)", 0.28);
  }
  ctx.globalCompositeOperation = "source-over";
  // Paper grain speckles (not fibre shelf bands)
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 140) * w;
    const y = hash2(i, 141) * h;
    const n = fbm(x * 0.02, y * 0.02 + (reducedMotion ? 0 : t * 0.03), 2);
    if (n < 0.52) continue;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.06 + (n - 0.52) * 0.12;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;
};

/* ─── cinema-red: velvet darkroom + crafted projector shaft (no reel clip-art) ─── */
const cinemaRed: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, bg, elevated, pointer } = m;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Velvet field — deep booth, monochrome scarlet (≠ tokyo-neon dual-hue)
  const velvet = ctx.createLinearGradient(0, 0, w * 0.3, h);
  velvet.addColorStop(0, elevated);
  velvet.addColorStop(0.4, bg);
  velvet.addColorStop(1, "#080204");
  ctx.fillStyle = velvet;
  ctx.fillRect(0, 0, w, h);
  softOrb(m, w * 0.62, h * 0.55, w * 0.4, glow, 0.14);
  // Heavy velvet vignette
  const vig = ctx.createRadialGradient(
    w * 0.55,
    h * 0.48,
    Math.min(w, h) * 0.12,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(0.45, "rgba(30,0,8,0.12)");
  vig.addColorStop(1, "rgba(40,0,10,0.82)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  const aimX = pointer.active ? pointer.x : w * 0.74;
  const aimY = pointer.active ? pointer.y : h * 0.52;
  // Film-gate flicker — subtle exposure pulse, not strobe
  const flicker = 0.58 + Math.sin(t * 12.5) * 0.05 + Math.sin(t * 23) * 0.02;
  // Projector lamp (booth, top-left) — warm white core only
  softOrb(m, w * 0.015, h * 0.1, 100, "rgba(255,245,230,0.98)", 0.62);
  softOrb(m, w * 0.02, h * 0.12, 55, "rgba(255,255,255,0.9)", 0.45);
  // Volumetric beam cone — intentional craft, readable at thumbnail
  const lampX = w * 0.02;
  const lampY = h * 0.1;
  const g = ctx.createLinearGradient(lampX, lampY, aimX, aimY);
  g.addColorStop(0, "rgba(255,250,240,0.98)");
  g.addColorStop(0.12, "rgba(255,200,160,0.8)");
  g.addColorStop(0.35, accent);
  g.addColorStop(0.65, "rgba(255,40,70,0.32)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = flicker;
  ctx.fillStyle = g;
  ctx.beginPath();
  // Narrow gate aperture → widening cone toward screen
  ctx.moveTo(lampX - 6, lampY - 10);
  ctx.lineTo(lampX + 18, lampY + 22);
  ctx.lineTo(aimX + 130, aimY + 85);
  ctx.lineTo(aimX - 140, aimY + 95);
  ctx.closePath();
  ctx.fill();
  // Soft outer bloom of shaft (secondary pass, lower alpha)
  ctx.globalAlpha = flicker * 0.35;
  ctx.beginPath();
  ctx.moveTo(lampX - 14, lampY - 18);
  ctx.lineTo(lampX + 28, lampY + 32);
  ctx.lineTo(aimX + 160, aimY + 110);
  ctx.lineTo(aimX - 170, aimY + 120);
  ctx.closePath();
  ctx.fill();
  // Screen wash at beam terminus
  softOrb(m, aimX, aimY, 170, accent, 0.32);
  softOrb(m, aimX, aimY, 70, "rgba(255,220,210,0.85)", 0.22);
  // Dust motes drifting *along* the shaft only
  for (let i = 0; i < 70; i++) {
    const u = (hash2(i, 60) + t * 0.018) % 1;
    const spread = u * u; // widen with distance
    const x =
      lampX +
      u * (aimX - lampX) +
      (hash2(i, 61) - 0.5) * 28 * spread;
    const y =
      lampY +
      u * (aimY - lampY) +
      Math.sin(t * 0.55 + i) * 5 +
      (hash2(i, 62) - 0.5) * 22 * spread;
    ctx.fillStyle = "rgba(255,240,220,0.95)";
    ctx.globalAlpha = 0.18 + hash2(i, 63) * 0.28;
    const s = 1.2 + hash2(i, 64) * 1.4;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
};

/* ─── saffron-dust: upper-left spice cone + Brownian ochre (≠ volcanic cracks) ─── */
const saffronDust: Painter = (m) => {
  baseWash(m);
  const { ctx, w, h, t, accent, glow, pointer } = m;
  const c = mixPointer(w * 0.38, h * 0.32, pointer, 0.2);
  // Volumetric spice-light cone from upper-left (air, not magma floor)
  softOrb(m, c.x - w * 0.08, c.y - h * 0.12, w * 0.48, glow, 0.5);
  softOrb(m, c.x, c.y, w * 0.28, accent, 0.32);
  softOrb(m, c.x + w * 0.18, c.y + h * 0.14, w * 0.34, "rgba(255,170,50,0.85)", 0.22);
  const cone = ctx.createLinearGradient(
    c.x - w * 0.15,
    c.y - h * 0.2,
    c.x + w * 0.35,
    c.y + h * 0.55
  );
  cone.addColorStop(0, "rgba(255,200,80,0.22)");
  cone.addColorStop(0.45, "rgba(255,160,40,0.1)");
  cone.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(c.x - w * 0.12, c.y - h * 0.18);
  ctx.lineTo(c.x + w * 0.08, c.y - h * 0.12);
  ctx.lineTo(c.x + w * 0.42, c.y + h * 0.55);
  ctx.lineTo(c.x - w * 0.28, c.y + h * 0.5);
  ctx.closePath();
  ctx.fill();
  // Dense Brownian spice suspension (gold/ochre — never crack lines)
  for (let i = 0; i < 210; i++) {
    const seed = hash2(i, 50);
    const swirl = t * 0.11 + seed * Math.PI * 2;
    const rad = 0.05 + hash2(i, 51) * 0.48;
    const burst = 1 + 0.2 * Math.sin(t * 0.35 + seed * 6);
    const brownian =
      Math.sin(t * 0.55 + i * 1.3) * 10 + Math.cos(t * 0.4 + seed * 8) * 8;
    const x =
      c.x +
      Math.cos(swirl + t * 0.26 + seed) * rad * w * burst +
      brownian;
    const y =
      c.y +
      Math.sin(swirl * 0.9 + seed) * rad * h * 0.72 * burst +
      (hash2(i, 52) - 0.5) * 60 +
      Math.sin(t * 0.22 + i) * 6;
    ctx.fillStyle =
      i % 7 === 0
        ? "rgba(255,230,140,0.95)"
        : i % 3 === 0
          ? "rgba(255,140,40,0.9)"
          : accent;
    ctx.globalAlpha = 0.16 + hash2(i, 53) * 0.3;
    const s = 0.7 + hash2(i, 54) * 1.7;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
};

/* ─── deep-well: aperture + descending rings into abyss (≠ ocean) ─── */
const deepWell: Painter = (m) => {
  const { ctx, w, h, t, accent, glow, pointer, bg, reducedMotion } = m;
  const time = reducedMotion ? 0.2 : t;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Looking-down gradient: aperture light → ink abyss
  const depth = ctx.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, "rgba(160,200,240,0.28)");
  depth.addColorStop(0.12, "rgba(40,70,100,0.15)");
  depth.addColorStop(0.35, "rgba(0,0,0,0.45)");
  depth.addColorStop(0.7, "rgba(0,0,0,0.78)");
  depth.addColorStop(1, "rgba(0,0,0,0.94)");
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, w, h);
  const c = mixPointer(w * 0.5, h * 0.18, pointer, reducedMotion ? 0 : 0.12);
  // Bright well mouth (circular aperture — signature silhouette)
  softOrb(m, c.x, c.y, Math.min(w, h) * 0.28, glow, 0.5);
  softOrb(m, c.x, c.y, Math.min(w, h) * 0.12, "rgba(200,230,255,0.9)", 0.45);
  // Narrow vertical water column into the dark
  const col = ctx.createLinearGradient(c.x - 50, 0, c.x + 50, 0);
  col.addColorStop(0, "rgba(0,0,0,0)");
  col.addColorStop(0.5, "rgba(60,120,180,0.28)");
  col.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = col;
  ctx.fillRect(c.x - 80, c.y, 160, h - c.y);
  // Lip of the well
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(
    c.x,
    c.y,
    Math.min(w, h) * 0.2,
    Math.min(w, h) * 0.06,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  // Concentric rings descending (vertical descent — not open-sea horizontals)
  const ringCount = reducedMotion ? 1 : 7;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < ringCount; i++) {
    const descend = reducedMotion
      ? 0.35
      : (time * 0.022 + i * 0.13) % 1;
    const r = 18 + descend * Math.min(w, h) * 0.48;
    const y = c.y + descend * h * 0.72;
    ctx.globalAlpha = 0.32 * (1 - descend);
    ctx.strokeStyle = i % 2 === 0 ? accent : glow;
    ctx.beginPath();
    ctx.ellipse(c.x, y, r, r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Sparse bubbles rising in column (shy from cursor)
  const bubbleCount = reducedMotion ? 6 : 16;
  for (let i = 0; i < bubbleCount; i++) {
    let x = c.x + (hash2(i, 70) - 0.5) * 64;
    const y = reducedMotion
      ? c.y + hash2(i, 71) * h * 0.55
      : h - ((time * 0.03 + hash2(i, 71)) % 1) * h * 0.55;
    if (pointer.active) x += (x - pointer.x) * 0.04;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + hash2(i, 72) * 1.4, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  // Heavy edge vignette to sell the shaft
  const shaft = ctx.createRadialGradient(
    c.x,
    c.y,
    Math.min(w, h) * 0.08,
    c.x,
    h * 0.55,
    Math.max(w, h) * 0.7
  );
  shaft.addColorStop(0, "rgba(0,0,0,0)");
  shaft.addColorStop(0.55, "rgba(0,0,0,0.15)");
  shaft.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = shaft;
  ctx.fillRect(0, 0, w, h);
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
  machinery,
  "paper-lantern": paperLantern,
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
