/**
 * Each UI theme has a target vibe profile + preferred genres.
 * On every + expand we pick the best-fitting theme for the expanded book.
 */
import {
  VIBE_IDS,
  vibeDistance,
  type VibeId,
  type VibeVector,
  emptyVibeVector,
} from "@/lib/taxonomy/vibes";
import { THEME_IDS, type ThemeId } from "@/lib/themes/definitions";

export type ThemeProfile = {
  id: ThemeId;
  label: string;
  /** Target vibe centre (0–100) */
  vibes: VibeVector;
  /** Preferred genres (boost when matching) */
  genres: string[];
  /** Short description of the atmosphere */
  atmosphere: string;
};

function v(
  partial: Partial<Record<VibeId, number>>
): VibeVector {
  const base = emptyVibeVector(50);
  for (const id of VIBE_IDS) {
    if (partial[id] != null) base[id] = partial[id]!;
  }
  return base;
}

export const THEME_PROFILES: Record<ThemeId, ThemeProfile> = {
  celestial: {
    id: "celestial",
    label: "Celestial",
    atmosphere: "Night vault, nebula hush, contemplative wonder",
    genres: ["literary-fiction", "poetry", "essay"],
    vibes: v({
      warm_cold: 45,
      light_dark: 55,
      calm_charged: 35,
      languid_propulsive: 35,
      plain_ornate: 55,
      lucid_strange: 60,
      intimate_distant: 50,
      earnest_ironic: 40,
      airy_dense: 45,
      tender_severe: 45,
    }),
  },
  ocean: {
    id: "ocean",
    label: "Ocean",
    atmosphere: "Tidal, aqueous, coastal cool",
    genres: ["literary-fiction", "translated-fiction", "novella"],
    vibes: v({
      warm_cold: 58,
      light_dark: 48,
      calm_charged: 30,
      languid_propulsive: 28,
      plain_ornate: 42,
      lucid_strange: 45,
      intimate_distant: 55,
      earnest_ironic: 42,
      airy_dense: 40,
      tender_severe: 48,
    }),
  },
  forest: {
    id: "forest",
    label: "Forest",
    atmosphere: "Canopy light, ecology, organic green",
    genres: ["literary-fiction", "essay", "poetry"],
    vibes: v({
      warm_cold: 40,
      light_dark: 42,
      calm_charged: 32,
      languid_propulsive: 30,
      plain_ornate: 48,
      lucid_strange: 40,
      intimate_distant: 45,
      earnest_ironic: 35,
      airy_dense: 48,
      tender_severe: 38,
    }),
  },
  "desert-dusk": {
    id: "desert-dusk",
    label: "Desert Dusk",
    atmosphere: "Heat haze, arid severity, amber light",
    genres: ["literary-fiction", "translated-fiction", "crime"],
    vibes: v({
      warm_cold: 72,
      light_dark: 62,
      calm_charged: 55,
      languid_propulsive: 45,
      plain_ornate: 50,
      lucid_strange: 48,
      intimate_distant: 60,
      earnest_ironic: 50,
      airy_dense: 52,
      tender_severe: 68,
    }),
  },
  "rain-glass": {
    id: "rain-glass",
    label: "Rain on Glass",
    atmosphere: "Grey light, melancholy quiet, wet panes",
    genres: ["literary-fiction", "memoir", "novella"],
    vibes: v({
      warm_cold: 48,
      light_dark: 58,
      calm_charged: 28,
      languid_propulsive: 32,
      plain_ornate: 38,
      lucid_strange: 42,
      intimate_distant: 35,
      earnest_ironic: 38,
      airy_dense: 42,
      tender_severe: 48,
    }),
  },
  "tokyo-neon": {
    id: "tokyo-neon",
    label: "Tokyo Neon",
    atmosphere: "Urban charge, night colour, propulsive streets",
    genres: ["speculative", "crime", "translated-fiction"],
    vibes: v({
      warm_cold: 55,
      light_dark: 65,
      calm_charged: 78,
      languid_propulsive: 75,
      plain_ornate: 45,
      lucid_strange: 58,
      intimate_distant: 55,
      earnest_ironic: 62,
      airy_dense: 50,
      tender_severe: 55,
    }),
  },
  "ink-paper": {
    id: "ink-paper",
    label: "Ink & Paper",
    atmosphere: "Spare page, typographic clarity, austere",
    genres: ["essay", "poetry", "literary-fiction"],
    vibes: v({
      warm_cold: 55,
      light_dark: 48,
      calm_charged: 35,
      languid_propulsive: 40,
      plain_ornate: 18,
      lucid_strange: 35,
      intimate_distant: 48,
      earnest_ironic: 45,
      airy_dense: 35,
      tender_severe: 52,
    }),
  },
  botanical: {
    id: "botanical",
    label: "Botanical",
    atmosphere: "Lush growth, sensory green, floral density",
    genres: ["literary-fiction", "poetry", "translated-fiction"],
    vibes: v({
      warm_cold: 35,
      light_dark: 40,
      calm_charged: 40,
      languid_propulsive: 35,
      plain_ornate: 72,
      lucid_strange: 48,
      intimate_distant: 40,
      earnest_ironic: 38,
      airy_dense: 55,
      tender_severe: 35,
    }),
  },
  aurora: {
    id: "aurora",
    label: "Aurora",
    atmosphere: "Luminous bands, lyrical wonder, soft awe",
    genres: ["poetry", "literary-fiction", "speculative"],
    vibes: v({
      warm_cold: 42,
      light_dark: 45,
      calm_charged: 48,
      languid_propulsive: 38,
      plain_ornate: 68,
      lucid_strange: 62,
      intimate_distant: 42,
      earnest_ironic: 32,
      airy_dense: 48,
      tender_severe: 38,
    }),
  },
  "candlelit-library": {
    id: "candlelit-library",
    label: "Candlelit Library",
    atmosphere: "Warm interior, intimate reading, amber hush",
    genres: ["literary-fiction", "memoir", "historical"],
    vibes: v({
      warm_cold: 28,
      light_dark: 45,
      calm_charged: 30,
      languid_propulsive: 40,
      plain_ornate: 55,
      lucid_strange: 35,
      intimate_distant: 25,
      earnest_ironic: 38,
      airy_dense: 55,
      tender_severe: 40,
    }),
  },
  brutalist: {
    id: "brutalist",
    label: "Brutalist",
    atmosphere: "Concrete weight, political density, hard edges",
    genres: ["essay", "literary-fiction", "hybrid"],
    vibes: v({
      warm_cold: 65,
      light_dark: 60,
      calm_charged: 55,
      languid_propulsive: 48,
      plain_ornate: 30,
      lucid_strange: 40,
      intimate_distant: 65,
      earnest_ironic: 55,
      airy_dense: 78,
      tender_severe: 70,
    }),
  },
  "fog-moor": {
    id: "fog-moor",
    label: "Fog Moor",
    atmosphere: "Uncanny mist, folk strange, grey distance",
    genres: ["horror-weird", "speculative", "literary-fiction"],
    vibes: v({
      warm_cold: 62,
      light_dark: 68,
      calm_charged: 42,
      languid_propulsive: 35,
      plain_ornate: 48,
      lucid_strange: 82,
      intimate_distant: 58,
      earnest_ironic: 45,
      airy_dense: 50,
      tender_severe: 58,
    }),
  },
  volcanic: {
    id: "volcanic",
    label: "Volcanic",
    atmosphere: "Ember dark, severe heat, catastrophic pressure",
    genres: ["literary-fiction", "crime", "horror-weird"],
    vibes: v({
      warm_cold: 70,
      light_dark: 85,
      calm_charged: 75,
      languid_propulsive: 65,
      plain_ornate: 40,
      lucid_strange: 50,
      intimate_distant: 55,
      earnest_ironic: 48,
      airy_dense: 60,
      tender_severe: 85,
    }),
  },
  "arctic-ice": {
    id: "arctic-ice",
    label: "Arctic Ice",
    atmosphere: "Glacial clarity, pale light, cold reserve",
    genres: ["translated-fiction", "novella", "literary-fiction"],
    vibes: v({
      warm_cold: 85,
      light_dark: 45,
      calm_charged: 25,
      languid_propulsive: 30,
      plain_ornate: 28,
      lucid_strange: 40,
      intimate_distant: 70,
      earnest_ironic: 42,
      airy_dense: 38,
      tender_severe: 62,
    }),
  },
  "orchard-dusk": {
    id: "orchard-dusk",
    label: "Orchard Dusk",
    atmosphere: "Domestic twilight, fruit-dark intimacy",
    genres: ["literary-fiction", "memoir", "short-fiction"],
    vibes: v({
      warm_cold: 35,
      light_dark: 52,
      calm_charged: 38,
      languid_propulsive: 42,
      plain_ornate: 52,
      lucid_strange: 38,
      intimate_distant: 28,
      earnest_ironic: 40,
      airy_dense: 48,
      tender_severe: 42,
    }),
  },
  "midnight-jazz": {
    id: "midnight-jazz",
    label: "Midnight Jazz",
    atmosphere: "Smoky irony, night clubs, wry urban cool",
    genres: ["literary-fiction", "crime", "short-fiction"],
    vibes: v({
      warm_cold: 50,
      light_dark: 62,
      calm_charged: 58,
      languid_propulsive: 55,
      plain_ornate: 48,
      lucid_strange: 45,
      intimate_distant: 52,
      earnest_ironic: 78,
      airy_dense: 48,
      tender_severe: 50,
    }),
  },
  "coral-reef": {
    id: "coral-reef",
    label: "Coral Reef",
    atmosphere: "Saturated underwater colour, strange life",
    genres: ["speculative", "translated-fiction", "poetry"],
    vibes: v({
      warm_cold: 45,
      light_dark: 48,
      calm_charged: 50,
      languid_propulsive: 40,
      plain_ornate: 65,
      lucid_strange: 72,
      intimate_distant: 48,
      earnest_ironic: 45,
      airy_dense: 52,
      tender_severe: 42,
    }),
  },
  wheatfield: {
    id: "wheatfield",
    label: "Wheatfield",
    atmosphere: "Rural expanse, harvest light, earthbound",
    genres: ["literary-fiction", "memoir", "essay"],
    vibes: v({
      warm_cold: 40,
      light_dark: 40,
      calm_charged: 28,
      languid_propulsive: 32,
      plain_ornate: 45,
      lucid_strange: 30,
      intimate_distant: 50,
      earnest_ironic: 35,
      airy_dense: 42,
      tender_severe: 40,
    }),
  },
  mercury: {
    id: "mercury",
    label: "Mercury",
    atmosphere: "Metallic cool, quicksilver intellect",
    genres: ["essay", "hybrid", "literary-fiction"],
    vibes: v({
      warm_cold: 68,
      light_dark: 52,
      calm_charged: 55,
      languid_propulsive: 58,
      plain_ornate: 35,
      lucid_strange: 48,
      intimate_distant: 62,
      earnest_ironic: 60,
      airy_dense: 65,
      tender_severe: 55,
    }),
  },
  "ember-ash": {
    id: "ember-ash",
    label: "Ember Ash",
    atmosphere: "Aftermath heat, grey ruin, surviving fire",
    genres: ["literary-fiction", "memoir", "horror-weird"],
    vibes: v({
      warm_cold: 60,
      light_dark: 78,
      calm_charged: 48,
      languid_propulsive: 42,
      plain_ornate: 38,
      lucid_strange: 45,
      intimate_distant: 48,
      earnest_ironic: 42,
      airy_dense: 55,
      tender_severe: 75,
    }),
  },
  "lilac-storm": {
    id: "lilac-storm",
    label: "Lilac Storm",
    atmosphere: "Electric purple weather, charged lyric",
    genres: ["poetry", "literary-fiction", "speculative"],
    vibes: v({
      warm_cold: 42,
      light_dark: 58,
      calm_charged: 72,
      languid_propulsive: 50,
      plain_ornate: 70,
      lucid_strange: 65,
      intimate_distant: 40,
      earnest_ironic: 48,
      airy_dense: 55,
      tender_severe: 48,
    }),
  },
  machinery: {
    id: "machinery",
    label: "Machinery",
    atmosphere: "Industrial systems, procedural grind",
    genres: ["crime", "essay", "speculative"],
    vibes: v({
      warm_cold: 70,
      light_dark: 58,
      calm_charged: 60,
      languid_propulsive: 70,
      plain_ornate: 25,
      lucid_strange: 38,
      intimate_distant: 68,
      earnest_ironic: 55,
      airy_dense: 60,
      tender_severe: 62,
    }),
  },
  "paper-lantern": {
    id: "paper-lantern",
    label: "Paper Lantern",
    atmosphere: "Soft East-Asian glow, quiet festival light",
    genres: ["translated-fiction", "novella", "poetry"],
    vibes: v({
      warm_cold: 35,
      light_dark: 42,
      calm_charged: 32,
      languid_propulsive: 35,
      plain_ornate: 55,
      lucid_strange: 48,
      intimate_distant: 38,
      earnest_ironic: 40,
      airy_dense: 40,
      tender_severe: 38,
    }),
  },
  "glacier-split": {
    id: "glacier-split",
    label: "Glacier Split",
    atmosphere: "Fractured ice, pale rupture, cold beauty",
    genres: ["translated-fiction", "literary-fiction", "essay"],
    vibes: v({
      warm_cold: 80,
      light_dark: 50,
      calm_charged: 40,
      languid_propulsive: 35,
      plain_ornate: 42,
      lucid_strange: 55,
      intimate_distant: 65,
      earnest_ironic: 45,
      airy_dense: 50,
      tender_severe: 58,
    }),
  },
  "moss-stone": {
    id: "moss-stone",
    label: "Moss Stone",
    atmosphere: "Damp stone, slow green, grounded quiet",
    genres: ["literary-fiction", "essay", "poetry"],
    vibes: v({
      warm_cold: 42,
      light_dark: 48,
      calm_charged: 25,
      languid_propulsive: 22,
      plain_ornate: 45,
      lucid_strange: 38,
      intimate_distant: 48,
      earnest_ironic: 35,
      airy_dense: 45,
      tender_severe: 40,
    }),
  },
  "cinema-red": {
    id: "cinema-red",
    label: "Cinema Red",
    atmosphere: "Velvet darkroom, dramatic pulse, scarlet",
    genres: ["literary-fiction", "crime", "memoir"],
    vibes: v({
      warm_cold: 48,
      light_dark: 72,
      calm_charged: 68,
      languid_propulsive: 70,
      plain_ornate: 55,
      lucid_strange: 48,
      intimate_distant: 42,
      earnest_ironic: 52,
      airy_dense: 52,
      tender_severe: 60,
    }),
  },
  "saffron-dust": {
    id: "saffron-dust",
    label: "Saffron Dust",
    atmosphere: "Spice-light air, warm particulate glow",
    genres: ["translated-fiction", "literary-fiction", "memoir"],
    vibes: v({
      warm_cold: 32,
      light_dark: 45,
      calm_charged: 45,
      languid_propulsive: 48,
      plain_ornate: 62,
      lucid_strange: 50,
      intimate_distant: 45,
      earnest_ironic: 42,
      airy_dense: 52,
      tender_severe: 45,
    }),
  },
  "deep-well": {
    id: "deep-well",
    label: "Deep Well",
    atmosphere: "Vertical dark water, descent, depth pressure",
    genres: ["literary-fiction", "horror-weird", "novella"],
    vibes: v({
      warm_cold: 65,
      light_dark: 78,
      calm_charged: 40,
      languid_propulsive: 30,
      plain_ornate: 48,
      lucid_strange: 68,
      intimate_distant: 55,
      earnest_ironic: 40,
      airy_dense: 58,
      tender_severe: 65,
    }),
  },
};

/** Rank themes by fit to a book's vibes (+ optional genre boost). Lower distance = better. */
export function rankThemesForBook(
  vibes: VibeVector,
  genre?: string | null
): Array<{ id: ThemeId; distance: number; genreBoost: number; score: number }> {
  const ranked = THEME_IDS.map((id) => {
    const profile = THEME_PROFILES[id];
    const distance = vibeDistance(vibes, profile.vibes);
    const genreBoost =
      genre && profile.genres.includes(genre) ? 18 : 0;
    // Lower is better: distance minus genre boost
    const score = distance - genreBoost;
    return { id, distance, genreBoost, score };
  });
  ranked.sort((a, b) => a.score - b.score);
  return ranked;
}

/**
 * Pick theme to fit the book. If best equals `avoid` (current theme), use next-best.
 */
export function themeForBook(
  vibes: VibeVector,
  genre?: string | null,
  avoid?: string | null
): ThemeId {
  const ranked = rankThemesForBook(vibes, genre);
  if (!ranked.length) return "celestial";
  if (ranked[0].id !== avoid) return ranked[0].id;
  if (ranked[1]) return ranked[1].id;
  return ranked[0].id;
}

export const THEME_COUNT = THEME_IDS.length;
