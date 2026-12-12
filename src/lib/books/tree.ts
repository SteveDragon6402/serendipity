import { eq } from "drizzle-orm";
import { getDb, getSqlite } from "@/lib/db/client";
import { books, vibeScores } from "@/lib/db/schema";
import { vibesFromRow } from "@/lib/scoring/rubric";
import {
  buildDocFreq,
  pickBranches,
  type BranchPick,
  type ScoredBookRef,
} from "@/lib/recommend/similarity";
import { buyLinks } from "@/lib/books/buy";
import { isThemeId, THEME_IDS, type ThemeId } from "@/lib/themes/definitions";

function themeForExpansion(bookId: string, avoid?: string | null): ThemeId {
  let h = 0;
  for (let i = 0; i < bookId.length; i++) {
    h = (h * 31 + bookId.charCodeAt(i)) >>> 0;
  }
  let theme = THEME_IDS[h % THEME_IDS.length];
  // Always change atmosphere on + — skip celestial default and current theme
  if (theme === "celestial" || theme === avoid) {
    theme = THEME_IDS[(h + 11) % THEME_IDS.length];
  }
  if (theme === avoid) {
    theme = THEME_IDS[(h + 23) % THEME_IDS.length];
  }
  return theme;
}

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

  const indie: ScoredBookRef[] = rows.map(({ book, vibes }) => ({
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

  const { picks, relaxed, relaxationLog } = pickBranches(
    source,
    indie,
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

  // Rotate theme on every + expand (delightful but restrained crossfade)
  const themeKey = themeForExpansion(bookId, source.themeKey);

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
