/**
 * Serendipity genre → sub-genre taxonomy.
 * Every book is assigned exactly one genre and one sub-genre from this tree.
 */
export const GENRE_TAXONOMY = {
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
    ],
  },
  "translated-fiction": {
    label: "Translated fiction",
    subgenres: [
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
      "translated-stories",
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
  speculative: {
    label: "Speculative",
    subgenres: [
      "literary-fantasy",
      "near-future",
      "dystopian",
      "alternate-history",
      "slipstream",
      "climate-fiction",
      "mythic-retelling",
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
      "literary-crime",
      "noir",
      "procedural",
      "eco-noir",
      "political-thriller",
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

export function isGenreId(value: string): value is GenreId {
  return value in GENRE_TAXONOMY;
}

export function isValidGenrePair(genre: string, subgenre: string): boolean {
  if (!isGenreId(genre)) return false;
  return (GENRE_TAXONOMY[genre].subgenres as readonly string[]).includes(subgenre);
}

export const ALL_GENRE_IDS = Object.keys(GENRE_TAXONOMY) as GenreId[];
