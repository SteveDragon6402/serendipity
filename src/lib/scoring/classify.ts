/**
 * Phase B genre/subgenre classifier — title overrides + evidence heuristics.
 * Prefer commercial genre; form (novella) is a trait, not a dump genre for SFF.
 */
import {
  GENRE_TAXONOMY,
  isValidGenrePair,
  migrateLegacyGenre,
  type GenreId,
} from "@/lib/taxonomy/genres";

export type ClassifyInput = {
  title: string;
  author?: string;
  description?: string | null;
  subjects?: string[];
  /** Existing legacy genres JSON array or free tags */
  legacyTags?: string[];
  currentGenre?: string;
  currentSubgenre?: string;
};

export type ClassifyResult = {
  genre: GenreId;
  subgenre: string;
  translated: boolean;
  /** Extra traits to merge (e.g. novella) */
  addTraits: string[];
  confidence: number;
  evidence: string;
  method: "override" | "subjects" | "heuristic" | "migrate" | "default";
};

function normTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/^tr\.\s*[^,]+,\s*/i, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** High-confidence title overrides (mainstream seeds + famous works). */
const TITLE_OVERRIDES: Record<
  string,
  { genre: GenreId; subgenre: string; traits?: string[]; conf?: number }
> = {
  "the way of kings": { genre: "fantasy", subgenre: "epic", traits: ["epic-scope"] },
  "words of radiance": { genre: "fantasy", subgenre: "epic", traits: ["epic-scope"] },
  "oathbringer": { genre: "fantasy", subgenre: "epic" },
  "rhythm of war": { genre: "fantasy", subgenre: "epic" },
  "mistborn": { genre: "fantasy", subgenre: "epic" },
  "the final empire": { genre: "fantasy", subgenre: "epic" },
  "the name of the wind": { genre: "fantasy", subgenre: "epic" },
  "the wise man s fear": { genre: "fantasy", subgenre: "epic" },
  "a game of thrones": { genre: "fantasy", subgenre: "epic" },
  "the blade itself": { genre: "fantasy", subgenre: "grimdark" },
  "legends lattes": { genre: "fantasy", subgenre: "cosy" },
  "the house in the cerulean sea": { genre: "fantasy", subgenre: "cosy" },
  piranesi: { genre: "fantasy", subgenre: "literary-fantasy" },
  circe: { genre: "fantasy", subgenre: "mythic-retelling" },
  "the song of achilles": { genre: "fantasy", subgenre: "mythic-retelling" },
  neverwhere: { genre: "fantasy", subgenre: "urban-fantasy" },
  "one hundred years of solitude": {
    genre: "fantasy",
    subgenre: "magical-realism",
  },
  dune: { genre: "science-fiction", subgenre: "space-opera" },
  "dune messiah": { genre: "science-fiction", subgenre: "space-opera" },
  "project hail mary": { genre: "science-fiction", subgenre: "hard-sf" },
  "the martian": { genre: "science-fiction", subgenre: "hard-sf" },
  "the left hand of darkness": { genre: "science-fiction", subgenre: "social-sf" },
  "the dispossessed": { genre: "science-fiction", subgenre: "social-sf" },
  "klara and the sun": { genre: "science-fiction", subgenre: "literary-sf" },
  "never let me go": { genre: "science-fiction", subgenre: "literary-sf" },
  "the road": { genre: "science-fiction", subgenre: "dystopian" },
  "the handmaid s tale": { genre: "science-fiction", subgenre: "dystopian" },
  neuromancer: { genre: "science-fiction", subgenre: "cyberpunk-biopunk" },
  "gone girl": { genre: "crime", subgenre: "psychological-thriller" },
  "the girl on the train": { genre: "crime", subgenre: "psychological-thriller" },
  "the big sleep": { genre: "crime", subgenre: "noir" },
  "drive your plow over the bones of the dead": {
    genre: "crime",
    subgenre: "eco-noir",
  },
  "the secret history": { genre: "literary-fiction", subgenre: "campus" },
  "normal people": { genre: "literary-fiction", subgenre: "domestic" },
  "pride and prejudice": { genre: "romance", subgenre: "historical-romance" },
  beloved: { genre: "literary-fiction", subgenre: "historical-literary" },
  "the shining": { genre: "horror-weird", subgenre: "psychological-horror" },
  frankenstein: { genre: "horror-weird", subgenre: "gothic" },
  dracula: { genre: "horror-weird", subgenre: "gothic" },
  rebecca: { genre: "horror-weird", subgenre: "gothic" },
  educated: { genre: "memoir", subgenre: "coming-of-age-memoir" },
  "milk and honey": { genre: "poetry", subgenre: "lyric" },
  "fourth wing": { genre: "romance", subgenre: "romantasy" },
  "a court of thorns and roses": { genre: "romance", subgenre: "romantasy" },
  annihilation: { genre: "horror-weird", subgenre: "cosmic-weird" },
  "mexican gothic": { genre: "horror-weird", subgenre: "gothic" },
  steelheart: { genre: "science-fiction", subgenre: "near-future" },
};

function has(t: string, ...words: string[]) {
  return words.some((w) => t.includes(w));
}

function subjectBlob(input: ClassifyInput): string {
  return [
    input.title,
    input.author || "",
    input.description || "",
    ...(input.subjects || []),
    ...(input.legacyTags || []),
  ]
    .join(" ")
    .toLowerCase();
}

function fromSubjects(blob: string): ClassifyResult | null {
  // Ordered: more specific commercial shelves first
  if (has(blob, "epic fantasy", "high fantasy", "stormlight", "cosmere")) {
    return out("fantasy", "epic", "subjects", 0.75, "epic fantasy markers");
  }
  if (has(blob, "grimdark")) {
    return out("fantasy", "grimdark", "subjects", 0.7, "grimdark");
  }
  if (has(blob, "cozy fantasy", "cosy fantasy", "cottagecore fantasy")) {
    return out("fantasy", "cosy", "subjects", 0.7, "cosy fantasy");
  }
  if (has(blob, "magical realism", "magic realism")) {
    return out("fantasy", "magical-realism", "subjects", 0.7, "magical realism");
  }
  if (has(blob, "urban fantasy")) {
    return out("fantasy", "urban-fantasy", "subjects", 0.7, "urban fantasy");
  }
  if (has(blob, "mythic", "mythology retelling", "greek mythology") && has(blob, "fiction", "novel", "fantasy", "retelling")) {
    return out("fantasy", "mythic-retelling", "subjects", 0.65, "mythic");
  }
  if (has(blob, "fantasy fiction", "fantasy.", " fantasy", "sword and sorcery")) {
    return out("fantasy", "literary-fantasy", "subjects", 0.65, "fantasy subject");
  }
  if (has(blob, "space opera")) {
    return out("science-fiction", "space-opera", "subjects", 0.75, "space opera");
  }
  if (has(blob, "hard science fiction", "hard sf")) {
    return out("science-fiction", "hard-sf", "subjects", 0.75, "hard sf");
  }
  if (has(blob, "cyberpunk", "biopunk")) {
    return out("science-fiction", "cyberpunk-biopunk", "subjects", 0.7, "cyberpunk");
  }
  if (has(blob, "climate fiction", "cli-fi", "cli fi")) {
    return out("science-fiction", "climate-fiction", "subjects", 0.7, "cli-fi");
  }
  if (has(blob, "dystopia", "dystopian", "post-apocalyptic", "postapocalyptic")) {
    return out("science-fiction", "dystopian", "subjects", 0.7, "dystopia");
  }
  if (
    has(
      blob,
      "science fiction",
      "sci-fi",
      "scifi",
      "speculative fiction",
      "near future"
    )
  ) {
    if (has(blob, "literary")) {
      return out("science-fiction", "literary-sf", "subjects", 0.65, "literary sf");
    }
    return out("science-fiction", "near-future", "subjects", 0.6, "sf subject");
  }
  if (has(blob, "horror", "ghost story", "gothic fiction", "weird fiction")) {
    if (has(blob, "folk horror"))
      return out("horror-weird", "folk-horror", "subjects", 0.7, "folk horror");
    if (has(blob, "gothic"))
      return out("horror-weird", "gothic", "subjects", 0.7, "gothic");
    if (has(blob, "body horror"))
      return out("horror-weird", "body-horror", "subjects", 0.7, "body horror");
    return out(
      "horror-weird",
      "psychological-horror",
      "subjects",
      0.65,
      "horror subject"
    );
  }
  if (has(blob, "psychological thriller", "domestic thriller")) {
    return out(
      "crime",
      "psychological-thriller",
      "subjects",
      0.7,
      "psych thriller"
    );
  }
  if (has(blob, "police procedural", "detective", "mystery fiction", "crime fiction", "noir")) {
    if (has(blob, "noir")) return out("crime", "noir", "subjects", 0.7, "noir");
    if (has(blob, "procedural"))
      return out("crime", "police-procedural", "subjects", 0.7, "procedural");
    return out("crime", "literary-crime", "subjects", 0.6, "crime subject");
  }
  if (has(blob, "romance fiction", "love stories", "historical romance", "romantasy")) {
    if (has(blob, "romantasy", "fantasy romance"))
      return out("romance", "romantasy", "subjects", 0.7, "romantasy");
    if (has(blob, "historical"))
      return out("romance", "historical-romance", "subjects", 0.65, "hist romance");
    return out(
      "romance",
      "contemporary-romance",
      "subjects",
      0.6,
      "romance subject"
    );
  }
  if (has(blob, "poetry", "poems", "verse")) {
    return out("poetry", "lyric", "subjects", 0.75, "poetry");
  }
  if (has(blob, "memoir", "autobiography", "autobiographical")) {
    return out("memoir", "coming-of-age-memoir", "subjects", 0.7, "memoir");
  }
  if (has(blob, "essays", "essay", "nonfiction", "non-fiction", "reportage")) {
    return out("essay", "personal-essay", "subjects", 0.65, "essay/nf");
  }
  if (has(blob, "short stories", "short story", "story collection")) {
    return out("short-fiction", "realist-stories", "subjects", 0.65, "stories");
  }
  return null;
}

function fromHeuristic(blob: string, title: string): ClassifyResult | null {
  const t = `${blob} ${title.toLowerCase()}`;
  if (has(t, "fantasy", "wizard", "dragon", "sorcer", "enchant", "magic kingdom")) {
    return out("fantasy", "literary-fantasy", "heuristic", 0.45, "fantasy keywords");
  }
  if (has(t, "spaceship", "interstellar", "android", "robot", "mars ", "colony ship")) {
    return out("science-fiction", "space-opera", "heuristic", 0.45, "sf keywords");
  }
  if (has(t, "murder", "detective", "serial killer", "investigation")) {
    return out("crime", "literary-crime", "heuristic", 0.4, "crime keywords");
  }
  if (has(t, "vampire", "haunted", "ghost", "horror")) {
    return out(
      "horror-weird",
      "psychological-horror",
      "heuristic",
      0.4,
      "horror keywords"
    );
  }
  return null;
}

function out(
  genre: GenreId,
  subgenre: string,
  method: ClassifyResult["method"],
  confidence: number,
  evidence: string,
  addTraits: string[] = []
): ClassifyResult {
  const sub = isValidGenrePair(genre, subgenre)
    ? subgenre
    : GENRE_TAXONOMY[genre].subgenres[0];
  return {
    genre,
    subgenre: sub,
    translated: false,
    addTraits,
    confidence,
    evidence,
    method,
  };
}

export function classifyBook(input: ClassifyInput): ClassifyResult {
  const key = normTitle(input.title);
  const override = TITLE_OVERRIDES[key];
  if (override) {
    return {
      genre: override.genre,
      subgenre: override.subgenre,
      translated: false,
      addTraits: override.traits || [],
      confidence: override.conf ?? 0.95,
      evidence: `title override: ${input.title}`,
      method: "override",
    };
  }

  const blob = subjectBlob(input);
  const translated =
    has(blob, "translated", "translation of", "translator") ||
    /^tr\.\s/i.test(input.title);

  const fromSub = fromSubjects(blob);
  if (fromSub) {
    return { ...fromSub, translated: translated || fromSub.translated };
  }

  const heur = fromHeuristic(blob, input.title);
  if (heur) {
    return { ...heur, translated: translated || heur.translated };
  }

  // Migrate legacy pair if present and not the literary dump default
  if (input.currentGenre && input.currentSubgenre) {
    const migrated = migrateLegacyGenre(input.currentGenre, input.currentSubgenre);
    const isDump =
      migrated.genre === "literary-fiction" &&
      (migrated.subgenre === "domestic" || migrated.subgenre === "family-saga") &&
      !(input.description && input.description.length > 80);
    if (!isDump || input.currentGenre !== "literary-fiction") {
      // Keep non-literary existing classifications (poetry, crime, etc.) after migrate
      if (
        input.currentGenre !== "literary-fiction" ||
        (input.description && input.description.length > 80)
      ) {
        return {
          genre: migrated.genre,
          subgenre: migrated.subgenre,
          translated: translated || migrated.translated,
          addTraits: [],
          confidence: input.description && input.description.length > 80 ? 0.7 : 0.5,
          evidence: `migrated from ${input.currentGenre}/${input.currentSubgenre}`,
          method: "migrate",
        };
      }
    }
  }

  // Literary with regional hints
  let sub = "domestic";
  if (has(blob, "campus", "university", "college")) sub = "campus";
  else if (has(blob, "family saga", "generations", "intergenerational"))
    sub = "family-saga";
  else if (has(blob, "historical")) sub = "historical-literary";
  else if (has(blob, "autofiction")) sub = "autofiction";
  else if (has(blob, "coming of age", "adolescen")) sub = "coming-of-age";

  return {
    genre: "literary-fiction",
    subgenre: sub,
    translated,
    addTraits: [],
    confidence: input.description && input.description.length > 80 ? 0.55 : 0.25,
    evidence: "default literary (insufficient genre evidence)",
    method: "default",
  };
}

/** Genre-aware vibe nudges for thin/low-confidence rows (keep agent vibes when strong). */
export function vibeNudgeForGenre(
  genre: GenreId,
  subgenre: string
): Partial<Record<string, number>> {
  if (genre === "fantasy" && subgenre === "epic") {
    return {
      languid_propulsive: 72,
      airy_dense: 68,
      lucid_strange: 70,
      light_dark: 55,
      calm_charged: 58,
    };
  }
  if (genre === "fantasy") {
    return { lucid_strange: 68, languid_propulsive: 55 };
  }
  if (genre === "science-fiction") {
    return { lucid_strange: 62, airy_dense: 60, languid_propulsive: 65 };
  }
  if (genre === "horror-weird") {
    return { light_dark: 78, lucid_strange: 72, tender_severe: 70 };
  }
  if (genre === "crime") {
    return { languid_propulsive: 70, calm_charged: 65, light_dark: 62 };
  }
  if (genre === "romance") {
    return { warm_cold: 32, tender_severe: 35, intimate_distant: 30 };
  }
  if (genre === "poetry") {
    return { plain_ornate: 60, airy_dense: 45, intimate_distant: 35 };
  }
  if (genre === "memoir") {
    return { intimate_distant: 28, earnest_ironic: 35 };
  }
  return {};
}
