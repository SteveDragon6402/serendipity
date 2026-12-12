import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { getDb } from "@/lib/db/client";
import { books, vibeScores, vibeEdges, VIBE_KEYS, type Book } from "@/lib/db/schema";
import { buildEmbedding, cosineSimilarity, topVibes, vibeToArray, type VibeVector } from "@/lib/recommend/scoring";
import type { BookEnrichment } from "@/lib/llm";

export function upsertBookWithVibes(input: {
  id?: string;
  title: string;
  author: string;
  isbn13?: string | null;
  isbn10?: string | null;
  description?: string | null;
  genres?: string[];
  themes?: string[];
  coverUrl?: string | null;
  publisherId?: string | null;
  publisherName?: string | null;
  publisherUrl?: string | null;
  openLibraryId?: string | null;
  googleBooksId?: string | null;
  year?: number | null;
  indie?: boolean;
  source?: string;
  receptionSummary?: string | null;
  themeKey?: string | null;
  vibes: VibeVector;
}): Book {
  const db = getDb();
  const id = input.id || randomUUID();
  const now = new Date();
  const genres = input.genres || [];
  const embedding = JSON.stringify(buildEmbedding(input.vibes, genres));

  const row = {
    id,
    title: input.title,
    author: input.author,
    isbn13: input.isbn13 || null,
    isbn10: input.isbn10 || null,
    description: input.description || null,
    genres: JSON.stringify(genres),
    themes: JSON.stringify(input.themes || []),
    coverUrl: input.coverUrl || null,
    publisherId: input.publisherId || null,
    publisherName: input.publisherName || null,
    publisherUrl: input.publisherUrl || null,
    openLibraryId: input.openLibraryId || null,
    googleBooksId: input.googleBooksId || null,
    wikidataId: null,
    year: input.year ?? null,
    language: "en",
    indie: !!input.indie,
    source: input.source || "manual",
    receptionSummary: input.receptionSummary || null,
    themeKey: input.themeKey || null,
    embedding,
    createdAt: now,
    updatedAt: now,
  };

  db.insert(books).values(row).onConflictDoUpdate({
    target: books.id,
    set: {
      title: row.title,
      author: row.author,
      isbn13: row.isbn13,
      isbn10: row.isbn10,
      description: row.description,
      genres: row.genres,
      themes: row.themes,
      coverUrl: row.coverUrl,
      publisherId: row.publisherId,
      publisherName: row.publisherName,
      publisherUrl: row.publisherUrl,
      openLibraryId: row.openLibraryId,
      googleBooksId: row.googleBooksId,
      year: row.year,
      indie: row.indie,
      source: row.source,
      receptionSummary: row.receptionSummary,
      themeKey: row.themeKey,
      embedding: row.embedding,
      updatedAt: now,
    },
  }).run();

  const vibeRow = {
    bookId: id,
    ...Object.fromEntries(
      VIBE_KEYS.map((k) => [k, input.vibes[k] ?? 0])
    ),
  } as typeof vibeScores.$inferInsert;

  db.insert(vibeScores).values(vibeRow).onConflictDoUpdate({
    target: vibeScores.bookId,
    set: vibeRow,
  }).run();

  const saved = db.select().from(books).where(eq(books.id, id)).get();
  if (!saved) throw new Error("Failed to persist book");
  return saved;
}

export function persistEnrichment(
  enrichment: BookEnrichment,
  meta: {
    id?: string;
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
  return upsertBookWithVibes({
    id: meta.id,
    title: enrichment.title,
    author: enrichment.author,
    description: enrichment.description,
    genres: enrichment.genres,
    themes: enrichment.themes,
    year: enrichment.year,
    receptionSummary: enrichment.receptionSummary,
    themeKey: enrichment.themeKey,
    vibes: enrichment.vibes as VibeVector,
    isbn13: meta.isbn13,
    isbn10: meta.isbn10,
    coverUrl: meta.coverUrl,
    openLibraryId: meta.openLibraryId,
    googleBooksId: meta.googleBooksId,
    publisherName: meta.publisherName,
    indie: meta.indie ?? false,
    source: meta.source || "llm-lookup",
  });
}

/** Rebuild sparse vibe graph among indie books (top-k neighbours). */
export function rebuildVibeGraph(topK = 8) {
  const db = getDb();
  const rows = db
    .select({
      book: books,
      vibes: vibeScores,
    })
    .from(books)
    .innerJoin(vibeScores, eq(books.id, vibeScores.bookId))
    .where(eq(books.indie, true))
    .all();

  db.delete(vibeEdges).run();

  const vectors = rows.map(({ book, vibes }) => ({
    id: book.id,
    vec: vibeToArray({
      melancholy: vibes.melancholy,
      wry: vibes.wry,
      lyrical: vibes.lyrical,
      propulsive: vibes.propulsive,
      strange: vibes.strange,
      cosy: vibes.cosy,
      political: vibes.political,
      intimate: vibes.intimate,
      austere: vibes.austere,
      lush: vibes.lush,
      eerie: vibes.eerie,
      playful: vibes.playful,
      meditative: vibes.meditative,
      visceral: vibes.visceral,
    }),
    vibes,
  }));

  const insert = db.insert(vibeEdges);
  for (const a of vectors) {
    const scored = vectors
      .filter((b) => b.id !== a.id)
      .map((b) => ({
        id: b.id,
        weight: cosineSimilarity(a.vec, b.vec),
        shared: topVibes(
          {
            melancholy: Math.min(a.vibes.melancholy, b.vibes.melancholy),
            wry: Math.min(a.vibes.wry, b.vibes.wry),
            lyrical: Math.min(a.vibes.lyrical, b.vibes.lyrical),
            propulsive: Math.min(a.vibes.propulsive, b.vibes.propulsive),
            strange: Math.min(a.vibes.strange, b.vibes.strange),
            cosy: Math.min(a.vibes.cosy, b.vibes.cosy),
            political: Math.min(a.vibes.political, b.vibes.political),
            intimate: Math.min(a.vibes.intimate, b.vibes.intimate),
            austere: Math.min(a.vibes.austere, b.vibes.austere),
            lush: Math.min(a.vibes.lush, b.vibes.lush),
            eerie: Math.min(a.vibes.eerie, b.vibes.eerie),
            playful: Math.min(a.vibes.playful, b.vibes.playful),
            meditative: Math.min(a.vibes.meditative, b.vibes.meditative),
            visceral: Math.min(a.vibes.visceral, b.vibes.visceral),
          },
          3
        ),
      }))
      .sort((x, y) => y.weight - x.weight)
      .slice(0, topK);

    for (const s of scored) {
      insert
        .values({
          id: randomUUID(),
          fromBookId: a.id,
          toBookId: s.id,
          weight: s.weight,
          sharedVibes: JSON.stringify(s.shared),
        })
        .run();
    }
  }
}
