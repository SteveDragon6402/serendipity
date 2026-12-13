/** Compatibility shim — v2 scoring lives in taxonomy/ + similarity.ts */
export {
  vibeDistance as cosineDistance,
  vibeSimilarity,
  vibeDistance,
  vibeCosine,
  type VibeVector,
  VIBE_IDS,
  emptyVibeVector,
} from "@/lib/taxonomy/vibes";
export { vibesFromRow as vibeFromRow } from "@/lib/scoring/rubric";

export function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function vibeToArray(
  _vibes?: Record<string, number> | null
): number[] {
  return [];
}
export function buildEmbedding(
  _vibes?: unknown,
  _genres?: string[]
): number[] {
  return [];
}
export function cosineSimilarity(_a?: number[], _b?: number[]): number {
  return 0;
}
export function genreOverlap(_a?: string[], _b?: string[]): number {
  return 0;
}
export function themeOverlap(_a?: string[], _b?: string[]): number {
  return 0;
}
export function topVibes(
  vibes?: Record<string, number> | null,
  n = 4
): string[] {
  if (!vibes) return [];
  return Object.entries(vibes)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, n)
    .map(([k]) => k);
}
export function explainMatch(_args?: unknown): string {
  return "";
}
export function themeFromVibes(_vibes?: unknown): string {
  return "celestial";
}
