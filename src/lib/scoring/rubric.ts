import {
  GENRE_TAXONOMY,
  type GenreId,
  isValidGenrePair,
} from "@/lib/taxonomy/genres";
import { TRAITS } from "@/lib/taxonomy/traits";
import {
  VIBE_IDS,
  clampVibe,
  emptyVibeVector,
  type VibeVector,
} from "@/lib/taxonomy/vibes";

export interface RubricInput {
  title: string;
  author?: string;
  description?: string;
  subjects?: string[];
  publisherName?: string;
}

export interface RubricResult {
  genre: GenreId;
  subgenre: string;
  vibes: VibeVector;
  traits: string[];
  themeKey: string;
  scoringMethod: "rubric";
  fullyScored: boolean;
}

function textOf(input: RubricInput): string {
  return `${input.title} ${input.author || ""} ${input.description || ""} ${(input.subjects || []).join(" ")} ${input.publisherName || ""}`.toLowerCase();
}

function has(t: string, ...words: string[]) {
  return words.some((w) => t.includes(w));
}

function pushScore(base: number, t: string, hits: Array<[string[], number]>): number {
  let v = base;
  for (const [words, delta] of hits) {
    if (has(t, ...words)) v += delta;
  }
  return clampVibe(v);
}

export function scoreWithRubric(input: RubricInput): RubricResult {
  const t = textOf(input);
  const subjects = (input.subjects || []).map((s) => s.toLowerCase());

  // --- genre / subgenre ---
  let genre: GenreId = "literary-fiction";
  let subgenre = "domestic";

  if (has(t, "poem", "poetry", "sonnet", "verse")) {
    genre = "poetry";
    subgenre = has(t, "experiment") ? "experimental-poetry" : has(t, "translat") ? "translated-poetry" : "lyric";
  } else if (has(t, "memoir", "autobiograph", "my life")) {
    genre = "memoir";
    subgenre = has(t, "grief") ? "grief-memoir" : has(t, "illness") ? "illness-memoir" : "coming-of-age-memoir";
  } else if (has(t, "essay", "criticism", "reportage", "nonfiction", "non-fiction")) {
    genre = "essay";
    subgenre = has(t, "nature", "ecology") ? "nature-writing" : has(t, "politic") ? "political-essay" : "personal-essay";
  } else if (has(t, "horror", "ghost", "haunt", "gothic", "weird fiction")) {
    genre = "horror-weird";
    subgenre = has(t, "folk") ? "folk-horror" : has(t, "body") ? "body-horror" : "psychological-horror";
  } else if (has(t, "fantasy", "dystop", "sci-fi", "science fiction", "speculative", "climate fiction", "cli-fi")) {
    genre = "speculative";
    subgenre = has(t, "dystop") ? "dystopian" : has(t, "myth") ? "mythic-retelling" : has(t, "climate") ? "climate-fiction" : "slipstream";
  } else if (has(t, "crime", "murder", "detective", "noir", "thriller", "mystery")) {
    genre = "crime";
    subgenre = has(t, "noir") ? "noir" : has(t, "eco") ? "eco-noir" : "literary-crime";
  } else if (has(t, "short stor", "stories", "story collection")) {
    genre = "short-fiction";
    subgenre = has(t, "fabul") ? "fabulist-stories" : "realist-stories";
  } else if (has(t, "novella") || (has(t, "peirene") && has(t, "novella"))) {
    genre = "novella";
    subgenre = "european-novella";
  } else if (
    has(t, "translat", "translated") ||
    has(t, "charco", "tilted axis", "fitzcarraldo") ||
    subjects.some((s) => s.includes("translation"))
  ) {
    genre = "translated-fiction";
    if (has(t, "japan", "china", "korea", "east asia")) subgenre = "east-asian";
    else if (has(t, "latin", "argentina", "mexico", "brazil", "chile")) subgenre = "latin-american";
    else if (has(t, "scandinav", "norwegian", "swedish", "danish")) subgenre = "scandinavian";
    else if (has(t, "poland", "hungary", "czech", "ukraine", "russia")) subgenre = "eastern-european";
    else if (has(t, "arab", "palestine", "egypt", "iran", "lebanon")) subgenre = "middle-eastern-north-african";
    else if (has(t, "india", "pakistan", "bangladesh", "sri lanka")) subgenre = "south-asian";
    else subgenre = "european-contemporary";
  } else if (has(t, "experiment", "hybrid", "fragment")) {
    genre = "hybrid";
    subgenre = "fragment-collage";
  } else {
    genre = "literary-fiction";
    if (has(t, "historical")) subgenre = "historical-literary";
    else if (has(t, "queer", "gay", "lesbian", "trans ")) subgenre = "queer-literary";
    else if (has(t, "political", "revolution", "protest")) subgenre = "political-literary";
    else if (has(t, "campus", "university", "college")) subgenre = "campus";
    else if (has(t, "family", "mother", "father", "daughter", "son")) subgenre = "family-saga";
    else if (has(t, "coming of age", "teenager", "adolescen")) subgenre = "coming-of-age";
    else if (has(t, "lyrical", "poetic prose")) subgenre = "lyrical-modernist";
    else subgenre = "domestic";
  }

  if (!isValidGenrePair(genre, subgenre)) {
    subgenre = GENRE_TAXONOMY[genre]?.subgenres[0] ?? "domestic";
  }

  // --- vibes ---
  // Stable fingerprint so title/author-only records still differ (not all ~50).
  const fp = fingerprint(t);
  const vibes = emptyVibeVector(50);
  for (let i = 0; i < VIBE_IDS.length; i++) {
    const id = VIBE_IDS[i];
    vibes[id] = clampVibe(50 + ((fp >> (i * 3)) % 17) - 8);
  }
  // Known-title nudges when description is thin
  applyKnownNudges(input.title, vibes);

  vibes.warm_cold = pushScore(vibes.warm_cold, t, [
    [["warm", "tender", "cosy", "cozy", "affection", "heart"], -22],
    [["cold", "clinical", "austere", "glacial", "detached"], 28],
    [["sensual", "erotic", "heat"], -18],
  ]);
  vibes.light_dark = pushScore(vibes.light_dark, t, [
    [["comic", "funny", "humour", "humor", "joyful", "delight"], -25],
    [["dark", "bleak", "grim", "tragic", "horror", "violence", "war"], 30],
    [["hope", "uplifting"], -15],
  ]);
  vibes.calm_charged = pushScore(vibes.calm_charged, t, [
    [["quiet", "still", "meditat", "contemplat", "calm"], -25],
    [["urgent", "fever", "rage", "charged", "volatile", "thriller"], 30],
    [["anxiety", "nervous"], 18],
  ]);
  vibes.languid_propulsive = pushScore(vibes.languid_propulsive, t, [
    [["slow", "lingering", "meander", "atmospheric"], -25],
    [["propulsive", "page-turner", "thriller", "plot", "chase", "twisty"], 30],
    [["epic", "sweeping"], 12],
  ]);
  vibes.plain_ornate = pushScore(vibes.plain_ornate, t, [
    [["spare", "plain", "minimal", "austere prose", "clear-eyed"], -25],
    [["lush", "ornate", "baroque", "lyrical", "poetic", "rich prose"], 28],
  ]);
  vibes.lucid_strange = pushScore(vibes.lucid_strange, t, [
    [["realist", "realistic", "domestic realism"], -20],
    [["strange", "surreal", "uncanny", "weird", "dream", "fabulist", "speculative", "ghost"], 32],
  ]);
  vibes.intimate_distant = pushScore(vibes.intimate_distant, t, [
    [["intimate", "confessional", "interior", "autofiction", "diary"], -28],
    [["panoramic", "sweeping", "distant", "observational", "reportage"], 25],
  ]);
  vibes.earnest_ironic = pushScore(vibes.earnest_ironic, t, [
    [["earnest", "sincere", "heartfelt"], -22],
    [["ironic", "satire", "satirical", "wry", "deadpan", "comic"], 28],
  ]);
  vibes.airy_dense = pushScore(vibes.airy_dense, t, [
    [["spare", "slim", "novella", "airy", "minimal"], -22],
    [["dense", "encyclop", "maximal", "complex", "ambitious", "philosophical"], 28],
  ]);
  vibes.tender_severe = pushScore(vibes.tender_severe, t, [
    [["tender", "gentle", "care", "compassion"], -25],
    [["severe", "brutal", "unsparing", "harsh", "violent", "cruel"], 30],
  ]);

  // --- traits ---
  const traits = new Set<string>();
  const add = (...ids: string[]) => ids.forEach((id) => TRAITS.includes(id) && traits.add(id));

  if (genre === "poetry") add("poem-collection", "language-forward");
  else if (genre === "memoir") add("memoir", "first-person");
  else if (genre === "essay") add("essay-collection", "idea-driven");
  else if (genre === "novella") add("novella", "short");
  else if (genre === "short-fiction") add("short-story-collection");
  else add("novel", "medium");

  if (has(t, "first person", "i ")) add("first-person");
  if (has(t, "second person")) add("second-person");
  if (has(t, "fragment")) add("fragmented", "fragments");
  if (has(t, "nonlinear", "non-linear")) add("nonlinear");
  if (has(t, "epistolary", "letters")) add("epistolary");
  if (has(t, "urban", "city", "london", "tokyo", "paris", "new york")) add("urban", "city-life");
  if (has(t, "rural", "village", "farm", "countryside")) add("rural", "rural-life");
  if (has(t, "coast", "sea", "ocean", "island")) add("coastal");
  if (has(t, "war")) add("war", "violence");
  if (has(t, "family", "mother", "father")) add("family");
  if (has(t, "grief", "mourning")) add("grief");
  if (has(t, "queer", "gay", "lesbian", "lgbt")) add("queerness", "sexuality");
  if (has(t, "class ", "working class", "poverty")) add("class");
  if (has(t, "race", "racist", "colonial")) add("race", "colonialism");
  if (has(t, "climate", "ecology", "nature")) add("ecology", "climate");
  if (has(t, "ghost", "haunt")) add("hauntings");
  if (has(t, "love", "romance", "desire")) add("love-romance", "desire");
  if (has(t, "politic")) add("politics");
  if (has(t, "ireland", "irish", "scotland", "welsh", "britain", "london", "england")) add("uk-ireland");
  if (has(t, "america", "american", "united states", "new york")) add("north-america");
  if (has(t, "japan", "korea", "china")) add("east-asia");
  if (has(t, "argentina", "chile", "brazil", "mexico", "colombia")) add("latin-america");
  if (has(t, "contemporary", "twenty-first", "21st")) add("contemporary");
  if (has(t, "nineteenth", "victorian")) add("nineteenth-century");
  if (has(t, "accessible", "bestselling", "bestseller")) add("accessible");
  if (has(t, "challenging", "experimental", "demanding")) add("challenging", "language-forward");
  if (has(t, "atmosphere")) add("atmosphere-first");
  if (has(t, "character")) add("character-driven");
  if (has(t, "plot")) add("plot-driven");
  if (traits.size < 4) add("realist", "character-driven", "contemporary");

  // --- theme key for UI ---
  const traitList = [...traits].slice(0, 24);
  const themeKey = pickTheme(vibes, traitList);

  return {
    genre,
    subgenre,
    vibes,
    traits: traitList,
    themeKey,
    scoringMethod: "rubric",
    fullyScored: true,
  };
}

function fingerprint(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function applyKnownNudges(title: string, vibes: VibeVector) {
  const key = title.trim().toLowerCase();
  const map: Record<string, Partial<VibeVector>> = {
    "normal people": {
      warm_cold: 32,
      intimate_distant: 22,
      earnest_ironic: 38,
      languid_propulsive: 42,
      light_dark: 48,
    },
    "conversations with friends": {
      warm_cold: 38,
      intimate_distant: 28,
      earnest_ironic: 62,
      plain_ornate: 35,
    },
    "the great gatsby": {
      plain_ornate: 72,
      warm_cold: 55,
      light_dark: 58,
      earnest_ironic: 68,
      intimate_distant: 62,
    },
    "the road": {
      light_dark: 88,
      tender_severe: 86,
      plain_ornate: 22,
      warm_cold: 78,
      calm_charged: 35,
    },
    "pride and prejudice": {
      warm_cold: 34,
      earnest_ironic: 58,
      languid_propulsive: 48,
      light_dark: 32,
    },
    "project hail mary": {
      languid_propulsive: 82,
      light_dark: 40,
      lucid_strange: 55,
      plain_ornate: 30,
      calm_charged: 70,
    },
    "the secret history": {
      light_dark: 72,
      lucid_strange: 58,
      airy_dense: 70,
      warm_cold: 60,
    },
    "a little life": {
      light_dark: 80,
      tender_severe: 78,
      intimate_distant: 18,
      warm_cold: 42,
      airy_dense: 75,
    },
    flights: {
      lucid_strange: 68,
      airy_dense: 62,
      languid_propulsive: 35,
      intimate_distant: 55,
    },
  };
  const nudge = map[key];
  if (!nudge) return;
  for (const id of VIBE_IDS) {
    if (nudge[id] != null) vibes[id] = clampVibe(nudge[id]!);
  }
}

function pickTheme(v: VibeVector, traits: string[]): string {
  const hasTrait = (id: string) => traits.includes(id);
  if ((v.lucid_strange ?? 50) > 65) return "fog-moor";
  if ((v.light_dark ?? 50) > 68) return "volcanic";
  if ((v.warm_cold ?? 50) < 38) return "candlelit-library";
  if ((v.languid_propulsive ?? 50) > 68) return "tokyo-neon";
  if (hasTrait("coastal") || hasTrait("water")) return "ocean";
  if (hasTrait("forest") || hasTrait("ecology")) return "forest";
  if (hasTrait("desert")) return "desert-dusk";
  if ((v.plain_ornate ?? 50) < 38) return "ink-paper";
  if ((v.airy_dense ?? 50) > 68) return "brutalist";
  if (hasTrait("arctic")) return "arctic-ice";
  if ((v.calm_charged ?? 50) < 38) return "rain-glass";
  if ((v.earnest_ironic ?? 50) > 62) return "midnight-jazz";
  if ((v.warm_cold ?? 50) > 65) return "glacier-split";
  return "celestial";
}

/** Parse vibe object from DB row / JSON */
export function vibesFromRow(row: Record<string, unknown> | null | undefined): VibeVector {
  const v = emptyVibeVector(50);
  if (!row) return v;
  for (const id of VIBE_IDS) {
    if (row[id] != null) v[id] = clampVibe(Number(row[id]));
  }
  return v;
}
