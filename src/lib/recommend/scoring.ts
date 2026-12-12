import { VIBE_KEYS, type VibeKey, type VibeScore } from "@/lib/db/schema";
import type { ThemeId } from "@/lib/themes/definitions";

export type VibeVector = Record<VibeKey, number>;

export function vibeFromRow(row: VibeScore | null | undefined): VibeVector {
  const base = Object.fromEntries(VIBE_KEYS.map((k) => [k, 0])) as VibeVector;
  if (!row) return base;
  for (const k of VIBE_KEYS) base[k] = Number(row[k] ?? 0);
  return base;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function vibeToArray(v: VibeVector): number[] {
  return VIBE_KEYS.map((k) => v[k] ?? 0);
}

export function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function genreOverlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const sa = new Set(a.map((x) => x.toLowerCase()));
  const sb = new Set(b.map((x) => x.toLowerCase()));
  let inter = 0;
  for (const g of sa) if (sb.has(g)) inter++;
  return inter / Math.max(sa.size, sb.size);
}

export function themeOverlap(a: string[], b: string[]): number {
  return genreOverlap(a, b);
}

export function topVibes(v: VibeVector, n = 3): VibeKey[] {
  return [...VIBE_KEYS]
    .sort((a, b) => (v[b] ?? 0) - (v[a] ?? 0))
    .slice(0, n)
    .filter((k) => (v[k] ?? 0) > 0.15);
}

export function explainMatch(opts: {
  sourceTitle: string;
  candidateTitle: string;
  sharedGenres: string[];
  sharedThemes: string[];
  sharedVibes: VibeKey[];
  vibeScore: number;
}): string {
  const bits: string[] = [];
  if (opts.sharedVibes.length) {
    bits.push(
      `a shared ${opts.sharedVibes.slice(0, 2).join(" / ")} mood`
    );
  }
  if (opts.sharedGenres.length) {
    bits.push(`overlap in ${opts.sharedGenres.slice(0, 2).join(" & ")}`);
  }
  if (opts.sharedThemes.length) {
    bits.push(`themes of ${opts.sharedThemes.slice(0, 2).join(" and ")}`);
  }
  if (!bits.length) {
    return `Nearby in Serendipity’s vibe space to “${opts.sourceTitle}” — a quiet affinity rather than a twin.`;
  }
  return `Chosen for ${bits.join(", ")} — close to “${opts.sourceTitle}” without mirroring it.`;
}

const VIBE_TO_THEME: Record<VibeKey, ThemeId> = {
  melancholy: "rain-glass",
  wry: "tokyo-neon",
  lyrical: "aurora",
  propulsive: "volcanic",
  strange: "fog-moor",
  cosy: "candlelit-library",
  political: "brutalist",
  intimate: "orchard-dusk",
  austere: "ink-paper",
  lush: "botanical",
  eerie: "fog-moor",
  playful: "tokyo-neon",
  meditative: "ocean",
  visceral: "desert-dusk",
};

export function themeFromVibes(v: VibeVector, fallback: ThemeId = "celestial"): ThemeId {
  const top = topVibes(v, 1)[0];
  if (!top) return fallback;
  return VIBE_TO_THEME[top] || fallback;
}

export function buildEmbedding(v: VibeVector, genres: string[]): number[] {
  // Fixed genre slots keep vectors comparable without a trained model
  const genreSlots = [
    "literary fiction",
    "translation",
    "poetry",
    "essay",
    "crime",
    "horror",
    "speculative",
    "memoir",
    "short stories",
    "historical",
    "romance",
    "politics",
  ];
  const g = genres.map((x) => x.toLowerCase());
  const genreVec = genreSlots.map((slot) =>
    g.some((x) => x.includes(slot) || slot.includes(x)) ? 1 : 0
  );
  return [...vibeToArray(v), ...genreVec];
}
