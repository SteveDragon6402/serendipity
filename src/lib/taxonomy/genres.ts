/**
 * Serendipity genre → sub-genre taxonomy (approved Phase B, Dec 2026).
 * Every book is assigned exactly one genre and one sub-genre from this tree.
 *
 * Form rule: prefer commercial genre + trait `novella` (or short-story traits)
 * over filing genre fiction under form genres.
 *
 * TRANSLATED is NOT a genre. Use the boolean `translated` flag on the book
 * (and/or trait "translated").
 */
export const GENRE_TAXONOMY = {
  fantasy: {
    label: "Fantasy",
    subgenres: [
      "epic",
      "grimdark",
      "cosy",
      "literary-fantasy",
      "magical-realism",
      "folk",
      "mythic-retelling",
      "portal-secondary",
      "urban-fantasy",
    ],
  },
  "science-fiction": {
    label: "Science fiction",
    subgenres: [
      "hard-sf",
      "space-opera",
      "social-sf",
      "literary-sf",
      "near-future",
      "dystopian",
      "climate-fiction",
      "alternate-history",
      "cyberpunk-biopunk",
    ],
  },
  speculative: {
    label: "Speculative",
    subgenres: [
      "slipstream",
      "fabulist",
      "literary-dystopia",
      "weird-adjacent",
    ],
  },
  "horror-weird": {
    label: "Horror & weird",
    subgenres: [
      "folk-horror",
      "body-horror",
      "gothic",
      "cosmic-weird",
      "psychological-horror",
      "hauntology",
    ],
  },
  crime: {
    label: "Crime & mystery",
    subgenres: [
      "noir",
      "police-procedural",
      "psychological-thriller",
      "literary-crime",
      "eco-noir",
      "political-thriller",
      "cosy-mystery",
    ],
  },
  romance: {
    label: "Romance",
    subgenres: [
      "contemporary-romance",
      "historical-romance",
      "romantasy",
      "queer-romance",
      "literary-love-story",
    ],
  },
  "literary-fiction": {
    label: "Literary fiction",
    subgenres: [
      "autofiction",
      "domestic",
      "historical-literary",
      "lyrical-modernist",
      "political-literary",
      "queer-literary",
      "coming-of-age",
      "family-saga",
      "campus",
      "war-aftermath",
      "european-contemporary",
      "latin-american",
      "east-asian",
      "south-asian",
      "middle-eastern-north-african",
      "african",
      "scandinavian",
      "eastern-european",
      "classic-in-new-translation",
      "multilingual-hybrid",
    ],
  },
  "short-fiction": {
    label: "Short fiction",
    subgenres: [
      "linked-stories",
      "flash-micro",
      "classic-story-collection",
      "fabulist-stories",
      "realist-stories",
      "genre-stories",
    ],
  },
  novella: {
    label: "Novella",
    subgenres: [
      "european-novella",
      "psychological-novella",
      "political-novella",
      "lyric-novella",
      "uncanny-novella",
    ],
  },
  poetry: {
    label: "Poetry",
    subgenres: [
      "lyric",
      "narrative-poetry",
      "experimental-poetry",
      "translated-poetry",
      "prose-poetry",
      "political-poetry",
    ],
  },
  essay: {
    label: "Essay & nonfiction",
    subgenres: [
      "personal-essay",
      "critical-essay",
      "nature-writing",
      "political-essay",
      "art-criticism",
      "reportage",
      "hybrid-essay",
      "philosophy-essay",
      "history-narrative",
      "popular-science",
    ],
  },
  memoir: {
    label: "Memoir & life writing",
    subgenres: [
      "coming-of-age-memoir",
      "grief-memoir",
      "illness-memoir",
      "political-memoir",
      "artist-memoir",
      "collective-memoir",
    ],
  },
  hybrid: {
    label: "Hybrid & experimental",
    subgenres: [
      "genre-blend",
      "fragment-collage",
      "documentary-fiction",
      "erasure-constraint",
      "performance-text",
      "anthology-hybrid",
    ],
  },
  drama: {
    label: "Drama & performance",
    subgenres: ["playscript", "radio-theatre", "performance-score"],
  },
} as const;

export type GenreId = keyof typeof GENRE_TAXONOMY;
export type SubgenreId = string;

/** Legacy genre id kept only for migration of old rows. */
export const LEGACY_TRANSLATED_GENRE = "translated-fiction";

/** Adjacent genre families for ranking soft-fallback / branch C. */
export const GENRE_FAMILIES: Record<string, readonly GenreId[]> = {
  speculative: ["fantasy", "science-fiction", "speculative", "horror-weird"],
  crime: ["crime"],
  literary: ["literary-fiction", "short-fiction", "novella", "hybrid"],
  nonfiction: ["essay", "memoir"],
  poetry: ["poetry", "drama"],
  romance: ["romance"],
};

export function genreFamilyOf(genre: string): string | null {
  for (const [family, members] of Object.entries(GENRE_FAMILIES)) {
    if ((members as readonly string[]).includes(genre)) return family;
  }
  return null;
}

export function sameGenreFamily(genreA: string, genreB: string): boolean {
  if (!genreA || !genreB) return false;
  if (genreA === genreB) return true;
  const fa = genreFamilyOf(genreA);
  const fb = genreFamilyOf(genreB);
  return !!fa && fa === fb;
}

export function isGenreId(value: string): value is GenreId {
  return value in GENRE_TAXONOMY;
}

export function isValidGenrePair(genre: string, subgenre: string): boolean {
  if (!isGenreId(genre)) return false;
  return (GENRE_TAXONOMY[genre].subgenres as readonly string[]).includes(
    subgenre
  );
}

/** Map legacy translated-fiction / old speculative pairs onto current taxonomy. */
export function migrateLegacyGenre(
  genre: string,
  subgenre: string
): { genre: GenreId; subgenre: string; translated: boolean } {
  if (genre === LEGACY_TRANSLATED_GENRE) {
    const lit = GENRE_TAXONOMY["literary-fiction"].subgenres as readonly string[];
    const sub = lit.includes(subgenre) ? subgenre : "european-contemporary";
    return { genre: "literary-fiction", subgenre: sub, translated: true };
  }

  // Old speculative bucket → fantasy / SF / speculative
  if (genre === "speculative") {
    const map: Record<string, { genre: GenreId; subgenre: string }> = {
      "literary-fantasy": { genre: "fantasy", subgenre: "literary-fantasy" },
      "mythic-retelling": { genre: "fantasy", subgenre: "mythic-retelling" },
      dystopian: { genre: "science-fiction", subgenre: "dystopian" },
      "climate-fiction": { genre: "science-fiction", subgenre: "climate-fiction" },
      "near-future": { genre: "science-fiction", subgenre: "near-future" },
      "alternate-history": {
        genre: "science-fiction",
        subgenre: "alternate-history",
      },
      slipstream: { genre: "speculative", subgenre: "slipstream" },
    };
    if (map[subgenre]) {
      return { ...map[subgenre], translated: false };
    }
    return { genre: "speculative", subgenre: "slipstream", translated: false };
  }

  if (genre === "crime" && subgenre === "procedural") {
    return { genre: "crime", subgenre: "police-procedural", translated: false };
  }
  if (genre === "crime" && subgenre === "political-thriller") {
    return { genre: "crime", subgenre: "political-thriller", translated: false };
  }
  // Drop old short-fiction translated-stories → realist + translated flag elsewhere
  if (genre === "short-fiction" && subgenre === "translated-stories") {
    return { genre: "short-fiction", subgenre: "realist-stories", translated: true };
  }

  if (!isGenreId(genre)) {
    return { genre: "literary-fiction", subgenre: "domestic", translated: false };
  }
  if (!isValidGenrePair(genre, subgenre)) {
    return {
      genre,
      subgenre: GENRE_TAXONOMY[genre].subgenres[0],
      translated: false,
    };
  }
  return { genre, subgenre, translated: false };
}

export const ALL_GENRE_IDS = Object.keys(GENRE_TAXONOMY) as GenreId[];
