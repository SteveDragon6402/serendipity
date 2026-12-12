import { eq } from "drizzle-orm";
import { createHash } from "crypto";
import { getDb } from "@/lib/db/client";
import { books, vibeScores, type Book } from "@/lib/db/schema";
import {
  VIBE_IDS,
  clampVibe,
  emptyVibeVector,
  type VibeVector,
} from "@/lib/taxonomy/vibes";
import type { GenreId } from "@/lib/taxonomy/genres";
import { scoreWithRubric } from "@/lib/scoring/rubric";

export function bookIdFrom(title: string, author: string, isbn?: string | null): string {
  if (isbn) return `isbn-${isbn}`;
  const h = createHash("sha1")
    .update(`${title.trim().toLowerCase()}::${author.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 16);
  return `b-${h}`;
}

export function upsertScoredBook(input: {
  id?: string;
  title: string;
  author: string;
  isbn13?: string | null;
  isbn10?: string | null;
  description?: string | null;
  genre: GenreId | string;
  subgenre: string;
  traits: string[];
  vibes: VibeVector;
  coverUrl?: string | null;
  publisherId?: string | null;
  publisherName?: string | null;
  publisherUrl?: string | null;
  openLibraryId?: string | null;
  googleBooksId?: string | null;
  year?: number | null;
  indie?: boolean;
  translated?: boolean;
  source?: string;
  receptionSummary?: string | null;
  themeKey?: string | null;
  scoringMethod?: string;
  fullyScored?: boolean;
  scoreConfidence?: number;
  scoreEvidence?: string | null;
}): Book {
  const db = getDb();
  const id =
    input.id || bookIdFrom(input.title, input.author, input.isbn13 || input.isbn10);
  const now = new Date();

  const row = {
    id,
    title: input.title,
    author: input.author,
    isbn13: input.isbn13 || null,
    isbn10: input.isbn10 || null,
    description: input.description || null,
    genre: input.genre === "translated-fiction" ? "literary-fiction" : input.genre,
    subgenre: input.subgenre,
    traits: JSON.stringify(input.traits || []),
    genres: JSON.stringify([
      input.genre === "translated-fiction" ? "literary-fiction" : input.genre,
      input.subgenre,
    ]),
    themes: JSON.stringify([]),
    coverUrl: input.coverUrl || null,
    publisherId: input.publisherId || null,
    publisherName: input.publisherName || null,
    publisherUrl: input.publisherUrl || null,
    openLibraryId: input.openLibraryId || null,
    googleBooksId: input.googleBooksId || null,
    wikidataId: null as string | null,
    year: input.year ?? null,
    language: "en",
    indie: !!input.indie,
    translated:
      typeof input.translated === "boolean"
        ? input.translated
        : input.genre === "translated-fiction" ||
          (input.traits || []).includes("translated"),
    source: input.source || "seed",
    receptionSummary: input.receptionSummary || null,
    themeKey: input.themeKey || null,
    scoringMethod: input.scoringMethod || "unscored",
    fullyScored: !!input.fullyScored,
    scoreConfidence: input.scoreConfidence ?? 0,
    scoreEvidence: input.scoreEvidence || null,
    createdAt: now,
    updatedAt: now,
  };

  db.insert(books)
    .values(row)
    .onConflictDoUpdate({
      target: books.id,
      set: {
        title: row.title,
        author: row.author,
        isbn13: row.isbn13,
        description: row.description,
        genre: row.genre,
        subgenre: row.subgenre,
        traits: row.traits,
        genres: row.genres,
        coverUrl: row.coverUrl,
        publisherId: row.publisherId,
        publisherName: row.publisherName,
        publisherUrl: row.publisherUrl,
        openLibraryId: row.openLibraryId,
        googleBooksId: row.googleBooksId,
        year: row.year,
        indie: row.indie,
        translated: row.translated,
        source: row.source,
        receptionSummary: row.receptionSummary,
        themeKey: row.themeKey,
        scoringMethod: row.scoringMethod,
        fullyScored: row.fullyScored,
        scoreConfidence: row.scoreConfidence,
        scoreEvidence: row.scoreEvidence,
        updatedAt: now,
      },
    })
    .run();

  const vibeRow: Record<string, unknown> = { bookId: id };
  for (const k of VIBE_IDS) vibeRow[k] = input.vibes[k] ?? 50;

  db.insert(vibeScores)
    .values(vibeRow as typeof vibeScores.$inferInsert)
    .onConflictDoUpdate({
      target: vibeScores.bookId,
      set: vibeRow as Partial<typeof vibeScores.$inferInsert>,
    })
    .run();

  const saved = db.select().from(books).where(eq(books.id, id)).get();
  if (!saved) throw new Error("persist failed");
  return saved;
}

/** Legacy v1 entry-point used by lookup.ts — maps enrichment into v2 scoring. */
export function persistEnrichment(
  enrichment: {
    title: string;
    author: string;
    description?: string;
    genres?: string[];
    year?: number | null;
    receptionSummary?: string;
    vibes?: Record<string, number>;
    themeKey?: string;
  },
  meta: {
    isbn13?: string | null;
    isbn10?: string | null;
    coverUrl?: string | null;
    openLibraryId?: string | null;
    googleBooksId?: string | null;
    publisherName?: string | null;
    indie?: boolean;
    source?: string;
  } = {}
): Book {
  const rubric = scoreWithRubric({
    title: enrichment.title,
    author: enrichment.author,
    description: enrichment.description,
    subjects: enrichment.genres,
  });
  const vibes = emptyVibeVector(50);
  for (const id of VIBE_IDS) {
    const raw = enrichment.vibes?.[id];
    vibes[id] =
      typeof raw === "number"
        ? clampVibe(raw > 1 ? raw : raw * 100)
        : rubric.vibes[id];
  }
  return upsertScoredBook({
    title: enrichment.title,
    author: enrichment.author,
    description: enrichment.description,
    year: enrichment.year,
    isbn13: meta.isbn13,
    isbn10: meta.isbn10,
    coverUrl: meta.coverUrl,
    openLibraryId: meta.openLibraryId,
    googleBooksId: meta.googleBooksId,
    publisherName: meta.publisherName,
    indie: !!meta.indie,
    source: meta.source || "llm-lookup",
    genre: rubric.genre,
    subgenre: rubric.subgenre,
    traits: rubric.traits,
    vibes,
    themeKey: enrichment.themeKey || rubric.themeKey,
    scoringMethod: "hybrid",
    fullyScored: true,
    receptionSummary: enrichment.receptionSummary,
  });
}

export function rebuildVibeGraph(): void {
  // no-op in v2 — recommendations are computed on the fly
}
