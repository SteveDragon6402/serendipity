import { and, eq, like, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { books, vibeScores, type Book } from "@/lib/db/schema";
import {
  buildEmbedding,
  cosineSimilarity,
  explainMatch,
  genreOverlap,
  parseJsonArray,
  themeFromVibes,
  themeOverlap,
  topVibes,
  vibeFromRow,
  vibeToArray,
  type VibeVector,
} from "./scoring";
import { resolveThemeId, type ThemeId } from "@/lib/themes/definitions";

export interface Recommendation {
  book: Book;
  score: number;
  reason: string;
  sharedVibes: string[];
  sharedGenres: string[];
  themeKey: ThemeId;
  vibes: VibeVector;
}

export interface RecommendResult {
  source: Book;
  sourceVibes: VibeVector;
  themeKey: ThemeId;
  recommendations: Recommendation[];
}

function bookTheme(book: Book, vibes: VibeVector): ThemeId {
  return (
    resolveThemeId(book.themeKey) ??
    resolveThemeId(themeFromVibes(vibes)) ??
    "celestial"
  );
}

export async function findBooksByQuery(query: string, limit = 8): Promise<Book[]> {
  const db = getDb();
  const q = query.trim();
  if (!q) return [];

  const pattern = `%${q.replace(/%/g, "")}%`;
  return db
    .select()
    .from(books)
    .where(
      or(
        like(books.title, pattern),
        like(books.author, pattern),
        like(books.isbn13, pattern)
      )
    )
    .orderBy(sql`CASE WHEN lower(${books.title}) = lower(${q}) THEN 0 ELSE 1 END`)
    .limit(limit);
}

export async function getBookById(id: string): Promise<Book | null> {
  const db = getDb();
  const rows = await db.select().from(books).where(eq(books.id, id)).limit(1);
  return rows[0] || null;
}

export async function getVibesForBook(bookId: string): Promise<VibeVector> {
  const db = getDb();
  const rows = await db
    .select()
    .from(vibeScores)
    .where(eq(vibeScores.bookId, bookId))
    .limit(1);
  return vibeFromRow(rows[0]);
}

export async function recommendIndieForBook(
  source: Book,
  count = 3
): Promise<RecommendResult> {
  const db = getDb();
  const sourceVibes = await getVibesForBook(source.id);
  const sourceGenres = parseJsonArray(source.genres);
  const sourceThemes = parseJsonArray(source.themes);
  const sourceEmbRaw = (source as Book & { embedding?: string | null }).embedding;
  const sourceEmb = sourceEmbRaw
    ? (JSON.parse(sourceEmbRaw) as number[])
    : buildEmbedding(sourceVibes, sourceGenres);

  const indieRows = await db
    .select({ book: books, vibes: vibeScores })
    .from(books)
    .leftJoin(vibeScores, eq(books.id, vibeScores.bookId))
    .where(and(eq(books.indie, true), sql`${books.id} != ${source.id}`));

  const scored: Recommendation[] = indieRows
    .map(({ book, vibes }) => {
      const v = vibeFromRow(vibes);
      const genres = parseJsonArray(book.genres);
      const themes = parseJsonArray(book.themes);
      const embRaw = (book as Book & { embedding?: string | null }).embedding;
      const emb = embRaw
        ? (JSON.parse(embRaw) as number[])
        : buildEmbedding(v, genres);

      const vibeSim = cosineSimilarity(vibeToArray(sourceVibes), vibeToArray(v));
      const embSim = cosineSimilarity(sourceEmb, emb);
      const gOverlap = genreOverlap(sourceGenres, genres);
      const tOverlap = themeOverlap(sourceThemes, themes);

      // Prefer affinity without cloning the same title/author
      let score = embSim * 0.45 + vibeSim * 0.35 + gOverlap * 0.12 + tOverlap * 0.08;
      if (book.author.toLowerCase() === source.author.toLowerCase()) score *= 0.55;
      if (book.title.toLowerCase() === source.title.toLowerCase()) score = 0;

      const sharedVibeKeys = topVibes(sourceVibes, 5).filter((k) => {
        const vk = v as Record<string, number>;
        const sk = sourceVibes as Record<string, number>;
        return (vk[k] ?? 0) > 0.35 && (sk[k] ?? 0) > 0.35;
      });
      const sharedGenres = sourceGenres.filter((g) =>
        genres.some((x) => x.toLowerCase() === g.toLowerCase())
      );
      const sharedThemes = sourceThemes.filter((t) =>
        themes.some((x) => x.toLowerCase() === t.toLowerCase())
      );

      return {
        book,
        score,
        reason: explainMatch({
          sourceTitle: source.title,
          candidateTitle: book.title,
          sharedGenres,
          sharedThemes,
          sharedVibes: sharedVibeKeys,
          vibeScore: vibeSim,
        }),
        sharedVibes: sharedVibeKeys,
        sharedGenres,
        themeKey: bookTheme(book, v),
        vibes: v,
      };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  // Diversity: avoid three books from the same publisher when possible
  const picked: Recommendation[] = [];
  const usedPublishers = new Set<string>();
  for (const rec of scored) {
    const pub = rec.book.publisherId || rec.book.publisherName || rec.book.id;
    if (picked.length >= count) break;
    if (usedPublishers.has(pub) && picked.length + (scored.length - scored.indexOf(rec)) > count) {
      continue;
    }
    picked.push(rec);
    usedPublishers.add(pub);
  }
  // Fill if diversity filter left gaps
  for (const rec of scored) {
    if (picked.length >= count) break;
    if (!picked.find((p) => p.book.id === rec.book.id)) picked.push(rec);
  }

  return {
    source,
    sourceVibes,
    themeKey: bookTheme(source, sourceVibes),
    recommendations: picked.slice(0, count),
  };
}

export function buyLinks(book: Book) {
  const isbn = book.isbn13 || book.isbn10 || "";
  const bookshop = isbn
    ? `https://uk.bookshop.org/book/${isbn}`
    : `https://uk.bookshop.org/search?keywords=${encodeURIComponent(`${book.title} ${book.author}`)}`;
  return {
    bookshop,
    publisher: book.publisherUrl || null,
  };
}
