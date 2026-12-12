/**
 * Text-evidence keyword rubric — used only when description/subjects exist.
 * NEVER invents differentiation from title/author hashes or hand overrides.
 * Low text ⇒ low confidence; vibes stay near-neutral (50) and fullyScored=false.
 */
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
import { themeForBook } from "@/lib/themes/profiles";

export interface RubricInput {
  title: string;
  author?: string;
  description?: string;
  subjects?: string[];
  publisherName?: string;
  receptionSummary?: string;
}

export interface RubricResult {
  genre: GenreId;
  subgenre: string;
  vibes: VibeVector;
  traits: string[];
  themeKey: string;
  scoringMethod: "rubric-text" | "rubric-thin";
  fullyScored: boolean;
  /** 0–1: how much real text evidence supported the scores */
  confidence: number;
  evidence: string;
  textChars: number;
}

function textOf(input: RubricInput): string {
  return `${input.description || ""} ${input.receptionSummary || ""} ${(input.subjects || []).join(" ")}`.trim();
}

function has(t: string, ...words: string[]) {
  return words.some((w) => t.includes(w));
}

function pushScore(
  base: number,
  t: string,
  hits: Array<[string[], number]>
): number {
  let v = base;
  let hit = false;
  for (const [words, delta] of hits) {
    if (has(t, ...words)) {
      v += delta;
      hit = true;
    }
  }
  return hit ? clampVibe(v) : base;
}

/** Minimum characters of real descriptive text before we claim any confidence. */
export const MIN_TEXT_CHARS = 80;
export const GOOD_TEXT_CHARS = 280;

export function evidenceChars(input: RubricInput): number {
  return textOf(input).length;
}

export function scoreWithRubric(input: RubricInput): RubricResult {
  const body = textOf(input).toLowerCase();
  const meta =
    `${input.title} ${input.author || ""} ${input.publisherName || ""}`.toLowerCase();
  // Genre may use title/publisher (factual), vibes only use body text
  const t = `${body} ${meta}`;
  const subjects = (input.subjects || []).map((s) => s.toLowerCase());
  const chars = body.length;

  let genre: GenreId = "literary-fiction";
  let subgenre = "domestic";

  if (has(t, "poem", "poetry", "sonnet", "verse")) {
    genre = "poetry";
    subgenre = has(t, "experiment")
      ? "experimental-poetry"
      : has(t, "translat")
        ? "translated-poetry"
        : "lyric";
  } else if (has(t, "memoir", "autobiograph", "my life")) {
    genre = "memoir";
    subgenre = has(t, "grief")
      ? "grief-memoir"
      : has(t, "illness")
        ? "illness-memoir"
        : "coming-of-age-memoir";
  } else if (
    has(t, "essay", "criticism", "reportage", "nonfiction", "non-fiction")
  ) {
    genre = "essay";
    subgenre = has(t, "nature", "ecology")
      ? "nature-writing"
      : has(t, "politic")
        ? "political-essay"
        : "personal-essay";
  } else if (has(t, "horror", "ghost", "haunt", "gothic", "weird fiction")) {
    genre = "horror-weird";
    subgenre = has(t, "folk")
      ? "folk-horror"
      : has(t, "body")
        ? "body-horror"
        : "psychological-horror";
  } else if (
    has(
      t,
      "fantasy",
      "dystop",
      "sci-fi",
      "science fiction",
      "speculative",
      "climate fiction",
      "cli-fi"
    )
  ) {
    genre = "speculative";
    subgenre = has(t, "dystop")
      ? "dystopian"
      : has(t, "myth")
        ? "mythic-retelling"
        : has(t, "climate")
          ? "climate-fiction"
          : "slipstream";
  } else if (has(t, "crime", "murder", "detective", "noir", "thriller", "mystery")) {
    genre = "crime";
    subgenre = has(t, "noir")
      ? "noir"
      : has(t, "eco")
        ? "eco-noir"
        : "literary-crime";
  } else if (has(t, "short stor", "stories", "story collection")) {
    genre = "short-fiction";
    subgenre = has(t, "fabul") ? "fabulist-stories" : "realist-stories";
  } else if (has(t, "novella")) {
    genre = "novella";
    subgenre = "european-novella";
  } else if (
    has(t, "translat", "translated") ||
    has(t, "charco", "tilted axis", "fitzcarraldo") ||
    subjects.some((s) => s.includes("translation"))
  ) {
    genre = "translated-fiction";
    if (has(t, "japan", "china", "korea", "east asia")) subgenre = "east-asian";
    else if (has(t, "latin", "argentina", "mexico", "brazil", "chile"))
      subgenre = "latin-american";
    else if (has(t, "scandinav", "norwegian", "swedish", "danish"))
      subgenre = "scandinavian";
    else if (has(t, "poland", "hungary", "czech", "ukraine", "russia"))
      subgenre = "eastern-european";
    else if (has(t, "arab", "palestine", "egypt", "iran", "lebanon"))
      subgenre = "middle-eastern-north-african";
    else if (has(t, "india", "pakistan", "bangladesh", "sri lanka"))
      subgenre = "south-asian";
    else subgenre = "european-contemporary";
  } else if (has(t, "experiment", "hybrid", "fragment")) {
    genre = "hybrid";
    subgenre = "fragment-collage";
  } else {
    genre = "literary-fiction";
    if (has(t, "historical")) subgenre = "historical-literary";
    else if (has(t, "queer", "gay", "lesbian", "trans "))
      subgenre = "queer-literary";
    else if (has(t, "political", "revolution", "protest"))
      subgenre = "political-literary";
    else if (has(t, "campus", "university", "college")) subgenre = "campus";
    else if (has(t, "family", "mother", "father", "daughter", "son"))
      subgenre = "family-saga";
    else if (has(t, "coming of age", "teenager", "adolescen"))
      subgenre = "coming-of-age";
    else if (has(t, "lyrical", "poetic prose")) subgenre = "lyrical-modernist";
    else subgenre = "domestic";
  }

  if (!isValidGenrePair(genre, subgenre)) {
    subgenre = GENRE_TAXONOMY[genre]?.subgenres[0] ?? "domestic";
  }

  // Vibes: only move off 50 when BODY text contains evidence. No fingerprint.
  const vibes = emptyVibeVector(50);
  let vibeHits = 0;
  const before = { ...vibes };

  if (chars >= MIN_TEXT_CHARS) {
    vibes.warm_cold = pushScore(50, body, [
      [["warm", "tender", "cosy", "cozy", "affection", "heart", "intimate heat"], -22],
      [["cold", "clinical", "austere", "glacial", "detached", "icy"], 28],
      [["sensual", "erotic", "heat"], -18],
    ]);
    vibes.light_dark = pushScore(50, body, [
      [["comic", "funny", "humour", "humor", "joyful", "delight", "witty"], -25],
      [["dark", "bleak", "grim", "tragic", "horror", "violence", "war", "brutal"], 30],
      [["hope", "uplifting"], -15],
    ]);
    vibes.calm_charged = pushScore(50, body, [
      [["quiet", "still", "meditat", "contemplat", "calm", "peaceful"], -25],
      [["urgent", "fever", "rage", "charged", "volatile", "thriller", "frantic"], 30],
      [["anxiety", "nervous", "restless"], 18],
    ]);
    vibes.languid_propulsive = pushScore(50, body, [
      [["slow", "lingering", "meander", "atmospheric", "drifting"], -25],
      [["propulsive", "page-turner", "thriller", "plot", "chase", "twisty", "pace"], 30],
      [["epic", "sweeping"], 12],
    ]);
    vibes.plain_ornate = pushScore(50, body, [
      [["spare", "plain", "minimal", "austere", "clear-eyed", "direct prose"], -25],
      [["lush", "ornate", "baroque", "lyrical", "poetic", "rich prose", "sensuous"], 28],
    ]);
    vibes.lucid_strange = pushScore(50, body, [
      [["realist", "realistic", "domestic realism", "everyday"], -20],
      [["strange", "surreal", "uncanny", "weird", "dream", "fabulist", "speculative", "ghost", "magical"], 32],
    ]);
    vibes.intimate_distant = pushScore(50, body, [
      [["intimate", "confessional", "interior", "autofiction", "diary", "personal"], -28],
      [["panoramic", "sweeping", "distant", "observational", "reportage", "detachment"], 25],
    ]);
    vibes.earnest_ironic = pushScore(50, body, [
      [["earnest", "sincere", "heartfelt", "honest"], -22],
      [["ironic", "satire", "satirical", "wry", "deadpan", "comic", "acerbic"], 28],
    ]);
    vibes.airy_dense = pushScore(50, body, [
      [["spare", "slim", "novella", "airy", "minimal", "brief"], -22],
      [["dense", "encyclop", "maximal", "complex", "ambitious", "philosophical", "packed"], 28],
    ]);
    vibes.tender_severe = pushScore(50, body, [
      [["tender", "gentle", "care", "compassion", "kindness"], -25],
      [["severe", "brutal", "unsparing", "harsh", "violent", "cruel", "punishing"], 30],
    ]);

    for (const id of VIBE_IDS) {
      if (vibes[id] !== before[id]) vibeHits++;
    }
  }

  const traits = new Set<string>();
  const add = (...ids: string[]) =>
    ids.forEach((id) => TRAITS.includes(id) && traits.add(id));

  if (genre === "poetry") add("poem-collection", "language-forward");
  else if (genre === "memoir") add("memoir", "first-person");
  else if (genre === "essay") add("essay-collection", "idea-driven");
  else if (genre === "novella") add("novella", "short");
  else if (genre === "short-fiction") add("short-story-collection");
  else add("novel", "medium");

  if (chars >= MIN_TEXT_CHARS) {
    if (has(body, "first person")) add("first-person");
    if (has(body, "second person")) add("second-person");
    if (has(body, "fragment")) add("fragmented", "fragments");
    if (has(body, "nonlinear", "non-linear")) add("nonlinear");
    if (has(body, "epistolary", "letters")) add("epistolary");
    if (has(body, "urban", "city", "london", "tokyo", "paris", "new york"))
      add("urban", "city-life");
    if (has(body, "rural", "village", "farm", "countryside"))
      add("rural", "rural-life");
    if (has(body, "coast", "sea", "ocean", "island")) add("coastal");
    if (has(body, "war")) add("war", "violence");
    if (has(body, "family", "mother", "father")) add("family");
    if (has(body, "grief", "mourning")) add("grief");
    if (has(body, "queer", "gay", "lesbian", "lgbt"))
      add("queerness", "sexuality");
    if (has(body, "class ", "working class", "poverty")) add("class");
    if (has(body, "race", "racist", "colonial")) add("race", "colonialism");
    if (has(body, "climate", "ecology", "nature")) add("ecology", "climate");
    if (has(body, "ghost", "haunt")) add("hauntings");
    if (has(body, "love", "romance", "desire")) add("love-romance", "desire");
    if (has(body, "politic")) add("politics");
    if (has(body, "atmosphere")) add("atmosphere-first");
    if (has(body, "character-driven", "psychological")) add("character-driven");
    if (has(body, "plot-driven", "page-turner")) add("plot-driven");
  }

  const traitList = [...traits].slice(0, 24);
  const themeKey = themeForBook(vibes, genre);

  // Confidence from text length + how many vibe dims actually moved
  let confidence = 0;
  if (chars >= GOOD_TEXT_CHARS) confidence = 0.45 + Math.min(0.25, vibeHits * 0.04);
  else if (chars >= MIN_TEXT_CHARS)
    confidence = 0.25 + Math.min(0.2, vibeHits * 0.03);
  else confidence = 0.05;

  const thin = chars < MIN_TEXT_CHARS;
  const evidence = thin
    ? `Insufficient descriptive text (${chars} chars). Vibes left neutral; genre from title/meta only.`
    : `Keyword evidence from ${chars} chars of description/subjects; ${vibeHits}/10 vibe dims moved.`;

  return {
    genre,
    subgenre,
    vibes,
    traits: traitList,
    themeKey,
    scoringMethod: thin ? "rubric-thin" : "rubric-text",
    fullyScored: false, // only LLM path marks fullyScored
    confidence,
    evidence,
    textChars: chars,
  };
}

/** Parse vibe object from DB row / JSON */
export function vibesFromRow(
  row: Record<string, unknown> | null | undefined
): VibeVector {
  const v = emptyVibeVector(50);
  if (!row) return v;
  for (const id of VIBE_IDS) {
    if (row[id] != null) v[id] = clampVibe(Number(row[id]));
  }
  return v;
}
