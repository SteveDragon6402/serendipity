/**
 * Ten bipolar vibe dimensions. Every book scores 0–100 on each:
 * 0 = fully at the LEFT pole, 100 = fully at the RIGHT pole, 50 = balanced/mixed.
 *
 * These measure the *felt experience of reading*, not plot facts (those are traits).
 */
export const VIBE_DIMENSIONS = [
  {
    id: "warm_cold",
    left: "warm",
    right: "cold",
    label: "Warm ↔ Cold",
    meaning:
      "Emotional temperature: inviting, humane heat versus glacial distance or clinical reserve.",
  },
  {
    id: "light_dark",
    left: "light",
    right: "dark",
    label: "Light ↔ Dark",
    meaning:
      "Moral/emotional weather: hope, humour, and airiness versus dread, bleakness, or heaviness.",
  },
  {
    id: "calm_charged",
    left: "calm",
    right: "charged",
    label: "Calm ↔ Charged",
    meaning:
      "Nervous system of the prose: still contemplative waters versus voltage, urgency, agitation.",
  },
  {
    id: "languid_propulsive",
    left: "languid",
    right: "propulsive",
    label: "Languid ↔ Propulsive",
    meaning:
      "Pace: lingering, circular, or suspended time versus forward drive and page-turn pressure.",
  },
  {
    id: "plain_ornate",
    left: "plain",
    right: "ornate",
    label: "Plain ↔ Ornate",
    meaning:
      "Surface of language: spare, transparent diction versus lush, baroque, or densely figurative prose.",
  },
  {
    id: "lucid_strange",
    left: "lucid",
    right: "strange",
    label: "Lucid ↔ Strange",
    meaning:
      "Ontological clarity: realistic recognisable world versus uncanny, surreal, or dream-logic experience.",
  },
  {
    id: "intimate_distant",
    left: "intimate",
    right: "distant",
    label: "Intimate ↔ Distant",
    meaning:
      "Proximity to interior life: close psychological contact versus observational remove or cool panorama.",
  },
  {
    id: "earnest_ironic",
    left: "earnest",
    right: "ironic",
    label: "Earnest ↔ Ironic",
    meaning:
      "Attitude: sincere, straight-facing feeling versus wry, satirical, or self-aware detachment.",
  },
  {
    id: "airy_dense",
    left: "airy",
    right: "dense",
    label: "Airy ↔ Dense",
    meaning:
      "Cognitive weight: breathable, open texture versus packed argument, allusion, or informational thickness.",
  },
  {
    id: "tender_severe",
    left: "tender",
    right: "severe",
    label: "Tender ↔ Severe",
    meaning:
      "Affective ethics: gentleness and care versus austere, unsparing, or punitive emotional stance.",
  },
] as const;

export type VibeId = (typeof VIBE_DIMENSIONS)[number]["id"];
export const VIBE_IDS = VIBE_DIMENSIONS.map((d) => d.id) as VibeId[];

export type VibeVector = Record<VibeId, number>; // 0–100

export function emptyVibeVector(fill = 50): VibeVector {
  return Object.fromEntries(VIBE_IDS.map((id) => [id, fill])) as VibeVector;
}

export function clampVibe(n: number): number {
  if (Number.isNaN(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Euclidean distance on 10-D vectors scaled to 0–100 each. Max theoretical = 100*sqrt(10)≈316.2 */
export function vibeDistance(a: VibeVector, b: VibeVector): number {
  let sum = 0;
  for (const id of VIBE_IDS) {
    const d = (a[id] ?? 50) - (b[id] ?? 50);
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/** Cosine similarity of vibe vectors treated as points in R^10 (higher = closer). */
export function vibeCosine(a: VibeVector, b: VibeVector): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const id of VIBE_IDS) {
    const x = (a[id] ?? 50) / 100;
    const y = (b[id] ?? 50) / 100;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/**
 * Primary vibe closeness used in branching: convert Euclidean distance to [0,1] similarity.
 * sim = 1 - (dist / DIST_MAX), floored at 0.
 */
export const VIBE_DIST_MAX = 100 * Math.sqrt(10);

export function vibeSimilarity(a: VibeVector, b: VibeVector): number {
  const d = vibeDistance(a, b);
  return Math.max(0, 1 - d / VIBE_DIST_MAX);
}

/** Rubric anchors for LLM / human scoring consistency. */
export const VIBE_RUBRIC = `
Score EACH dimension 0–100. 0 = fully LEFT pole, 100 = fully RIGHT pole, 50 = evenly mixed or undecidable.
Use the book's dominant reading experience, not a single scene.

Anchors (examples):
- warm_cold: Convenience Store Woman ~35 (deadpan but humanly warm system-love); Minor Detail ~82 (austere cold); Bear ~28 (sensuous heat).
- light_dark: The Liar's Dictionary ~30 (playful light); Beloved ~88 (historical dark); Pond ~48 (bittersweet mid).
- calm_charged: The Twin ~22 (rural stillness); Feebleminded ~90 (fever charge); Flights ~55.
- languid_propulsive: River/Kinsky ~20 (languid looking); Headshot ~85 (bout-to-bout drive); Normal People ~60.
- plain_ornate: Assembly ~18 (razor plain); Circe ~75 (mythic lush); The Years ~40.
- lucid_strange: Pride and Prejudice ~12 (lucid social world); Strange Beasts of China ~86; Drive Your Plow ~58.
- intimate_distant: The Possession/Ernaux ~15 (extreme intimacy); Perfection ~70 (cool couple-distance); 1984 ~65.
- earnest_ironic: Soviet Milk ~25 (earnest ache); Holiday Heart ~78 (acerbic irony); Ducks, Newburyport ~55.
- airy_dense: Winter in Sokcho ~30 (airy sparse); Ducks, Newburyport ~92 (maximal density); Essayism ~70.
- tender_severe: Boulder ~35 (elemental tenderness); Brickmakers ~80 (severe heat/violence); The Years ~55.

Never leave a dimension blank. Prefer decisive scores over clustering everything at 50.
`.trim();
