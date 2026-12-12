/** Deterministic value noise + fBm for theme atmospheres. */

export function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Value noise in [0,1] */
export function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  const ux = a + (b - a) * fx;
  const vx = c + (d - c) * fx;
  return ux + (vx - ux) * fy;
}

/** Fractal Brownian motion */
export function fbm(
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.05,
  gain = 0.5
): number {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Absolute-value turbulence — moss mottling, heat. */
export function turbulence(
  x: number,
  y: number,
  octaves = 5,
  lacunarity = 2.1,
  gain = 0.5
): number {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise(x * freq, y * freq);
    sum += amp * Math.abs(n * 2 - 1);
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Ridge noise — ice scars, sharp creases. */
export function ridge(
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.2,
  gain = 0.5
): number {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise(x * freq, y * freq) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return norm > 0 ? sum / norm : 0;
}

export type Pointer = { x: number; y: number; active: boolean };

export type AtmosphereContext = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  accent: string;
  glow: string;
  bg: string;
  elevated: string;
  fg: string;
  reducedMotion: boolean;
  pointer: Pointer;
};

export function mixPointer(
  baseX: number,
  baseY: number,
  pointer: Pointer,
  amount: number
): { x: number; y: number } {
  if (!pointer.active) return { x: baseX, y: baseY };
  return {
    x: baseX + (pointer.x - baseX) * amount,
    y: baseY + (pointer.y - baseY) * amount,
  };
}
