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

export function vibeToArray(): number[] {
  return [];
}
export function buildEmbedding(): number[] {
  return [];
}
export function cosineSimilarity(): number {
  return 0;
}
export function genreOverlap(): number {
  return 0;
}
export function themeOverlap(): number {
  return 0;
}
export function topVibes(): string[] {
  return [];
}
export function explainMatch(): string {
  return "";
}
export function themeFromVibes(_vibes?: unknown): string {
  return "celestial";
}
