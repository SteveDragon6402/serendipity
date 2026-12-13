import { eq } from "drizzle-orm";
import { getDb, getSqlite } from "@/lib/db/client";
import { books, vibeScores } from "@/lib/db/schema";
import { vibesFromRow } from "@/lib/scoring/rubric";
import {
  buildDocFreq,
  pickBranches,
  titleKey,
  type BranchPick,
  type ScoredBookRef,
} from "@/lib/recommend/similarity";
import { isNonBookSku } from "@/lib/recommend/nonbook";
import { buyLinks } from "@/lib/books/buy";
import { type ThemeId } from "@/lib/themes/definitions";
import { themeForBook } from "@/lib/themes/profiles";

function parseTraits(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function loadScoredBook(id: string): ScoredBookRef | null {
  const db = getDb();
  const row = db.select().from(books).where(eq(books.id, id)).get();
  if (!row) return null;
  const vibes = db
    .select()
    .from(vibeScores)
    .where(eq(vibeScores.bookId, id))
    .get();
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    genre: row.genre,
    subgenre: row.subgenre,
    vibes: vibesFromRow(vibes as unknown as Record<string, unknown>),
    traits: parseTraits(row.traits),
    indie: !!row.indie,
    themeKey: row.themeKey,
    coverUrl: row.coverUrl,
    publisherName: row.publisherName,
    publisherUrl: row.publisherUrl,
    isbn13: row.isbn13,
    description: row.description,
  };
}

let cachedIndie: ScoredBookRef[] | null = null;
let cachedDf: ReturnType<typeof buildDocFreq> | null = null;
let cachedN = 0;

export function invalidateIndieCache() {
  cachedIndie = null;
  cachedDf = null;
  cachedN = 0;
}

export function loadIndieCandidates(force = false): {
  indie: ScoredBookRef[];
  df: ReturnType<typeof buildDocFreq>;
  nDocs: number;
} {
  if (!force && cachedIndie && cachedDf) {
    return { indie: cachedIndie, df: cachedDf, nDocs: cachedN };
  }
  const db = getDb();
  const rows = db
    .select({ book: books, vibes: vibeScores })
    .from(books)
    .leftJoin(vibeScores, eq(books.id, vibeScores.bookId))
    .where(eq(books.indie, true))
    .all();

  const indie: ScoredBookRef[] = rows
    .filter(({ book }) => !isNonBookSku(book.title, book.author))
    .map(({ book, vibes }) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      genre: book.genre,
      subgenre: book.subgenre,
      vibes: vibesFromRow(vibes as unknown as Record<string, unknown>),
      traits: parseTraits(book.traits),
      indie: true,
      themeKey: book.themeKey,
      coverUrl: book.coverUrl,
      publisherName: book.publisherName,
      publisherUrl: book.publisherUrl,
      isbn13: book.isbn13,
      description: book.description,
    }));

  const allTraitLists = db
    .select({ traits: books.traits })
    .from(books)
    .all()
    .map((r) => parseTraits(r.traits));
  const df = buildDocFreq(allTraitLists);
  cachedIndie = indie;
  cachedDf = df;
  cachedN = Math.max(1, allTraitLists.length);
  return { indie, df, nDocs: cachedN };
}

export type ExpandPayload = {
  source: ScoredBookRef;
  themeKey: ThemeId;
  relaxed: boolean;
  relaxationLog: string[];
  branches: Array<
    BranchPick & {
      buy: { bookshop: string; publisher: string | null };
    }
  >;
};

/** HARD: always exactly 3 distinct A/B/C branches */
export function expandTreeNode(
  bookId: string,
  excludeIds: string[]
): ExpandPayload {
  const source = loadScoredBook(bookId);
  if (!source) throw new Error("Book not found");
  const { indie, df, nDocs } = loadIndieCandidates();
  const exclude = new Set(excludeIds);
  exclude.add(bookId);

  // Also block catalogue title-dupes of anything already on the tree
  // (e.g. "The Study Circle" vs "The Study Circle (ePub)")
  const knownTitles = new Set<string>([titleKey(source.title)]);
  for (const id of exclude) {
    const row = loadScoredBook(id);
    if (row) knownTitles.add(titleKey(row.title));
  }
  const filteredIndie = indie.filter((c) => {
    if (exclude.has(c.id)) return false;
    const tk = titleKey(c.title);
    return !tk || !knownTitles.has(tk) || c.id === source.id;
  });

  const { picks, relaxed, relaxationLog } = pickBranches(
    source,
    filteredIndie,
    exclude,
    df,
    nDocs
  );

  if (picks.length !== 3) {
    throw new Error(`expandTreeNode invariant failed: got ${picks.length}`);
  }
  const ids = picks.map((p) => p.book.id);
  if (new Set(ids).size !== 3) {
    throw new Error("expandTreeNode invariant failed: duplicate ids");
  }

  // Theme fits the expanded book's vibes/genre; next-best if same as current
  const themeKey = themeForBook(
    source.vibes,
    source.genre,
    source.themeKey
  );

  return {
    source,
    themeKey,
    relaxed,
    relaxationLog,
    branches: picks.map((p) => ({
      ...p,
      buy: buyLinks({
        title: p.book.title,
        author: p.book.author,
        isbn13: p.book.isbn13,
        publisherUrl: p.book.publisherUrl,
      }),
    })),
  };
}

export function findByTitleAuthor(query: string) {
  const sqlite = getSqlite();
  const q = query.trim();
  const pattern = `%${q.replace(/%/g, "")}%`;
  return sqlite
    .prepare(
      `SELECT id, title, author, indie, genre, subgenre, cover_url as coverUrl, theme_key as themeKey
       FROM books
       WHERE title LIKE ? OR author LIKE ?
       ORDER BY CASE WHEN lower(title)=lower(?) THEN 0 WHEN title LIKE ? THEN 1 ELSE 2 END,
                indie ASC
       LIMIT 12`
    )
    .all(pattern, pattern, q, `${q}%`) as Array<{
    id: string;
    title: string;
    author: string;
    indie: number;
    genre: string;
    subgenre: string;
    coverUrl: string | null;
    themeKey: string | null;
  }>;
}
