import { getSqlite, closeDb, getDbPath } from "../src/lib/db/client";

/** Additive schema migrate — never drops existing catalogue data. */
const ddl = `
CREATE TABLE IF NOT EXISTS publishers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL,
  city TEXT,
  website TEXT,
  blurb TEXT,
  indie INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  isbn13 TEXT,
  isbn10 TEXT,
  description TEXT,
  genre TEXT NOT NULL DEFAULT 'literary-fiction',
  subgenre TEXT NOT NULL DEFAULT 'domestic',
  traits TEXT NOT NULL DEFAULT '[]',
  genres TEXT NOT NULL DEFAULT '[]',
  themes TEXT NOT NULL DEFAULT '[]',
  cover_url TEXT,
  publisher_id TEXT REFERENCES publishers(id),
  publisher_name TEXT,
  publisher_url TEXT,
  open_library_id TEXT,
  google_books_id TEXT,
  wikidata_id TEXT,
  year INTEGER,
  language TEXT DEFAULT 'en',
  indie INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'seed',
  reception_summary TEXT,
  theme_key TEXT,
  scoring_method TEXT DEFAULT 'rubric',
  fully_scored INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS books_title_idx ON books(title);
CREATE INDEX IF NOT EXISTS books_indie_idx ON books(indie);
CREATE INDEX IF NOT EXISTS books_isbn_idx ON books(isbn13);
CREATE INDEX IF NOT EXISTS books_genre_idx ON books(genre);
CREATE INDEX IF NOT EXISTS books_author_idx ON books(author);

CREATE TABLE IF NOT EXISTS vibe_scores (
  book_id TEXT PRIMARY KEY REFERENCES books(id),
  warm_cold REAL NOT NULL DEFAULT 50,
  light_dark REAL NOT NULL DEFAULT 50,
  calm_charged REAL NOT NULL DEFAULT 50,
  languid_propulsive REAL NOT NULL DEFAULT 50,
  plain_ornate REAL NOT NULL DEFAULT 50,
  lucid_strange REAL NOT NULL DEFAULT 50,
  intimate_distant REAL NOT NULL DEFAULT 50,
  earnest_ironic REAL NOT NULL DEFAULT 50,
  airy_dense REAL NOT NULL DEFAULT 50,
  tender_severe REAL NOT NULL DEFAULT 50
);
`;

export function migrate() {
  const sqlite = getSqlite();
  sqlite.exec(ddl);
  // Additive columns for confidence / evidence (safe on existing DBs)
  const cols = sqlite.prepare(`PRAGMA table_info(books)`).all() as Array<{
    name: string;
  }>;
  const names = new Set(cols.map((c) => c.name));
  if (!names.has("score_confidence")) {
    sqlite.exec(
      `ALTER TABLE books ADD COLUMN score_confidence REAL NOT NULL DEFAULT 0`
    );
  }
  if (!names.has("score_evidence")) {
    sqlite.exec(`ALTER TABLE books ADD COLUMN score_evidence TEXT`);
  }
  if (!names.has("translated")) {
    sqlite.exec(
      `ALTER TABLE books ADD COLUMN translated INTEGER NOT NULL DEFAULT 0`
    );
  }
  // Migrate legacy genre translated-fiction → literary-fiction + translated=1
  sqlite.exec(`
    UPDATE books
    SET translated = 1,
        genre = 'literary-fiction',
        subgenre = CASE
          WHEN subgenre IN (
            'european-contemporary','latin-american','east-asian','south-asian',
            'middle-eastern-north-african','african','scandinavian','eastern-european',
            'classic-in-new-translation','multilingual-hybrid'
          ) THEN subgenre
          ELSE 'european-contemporary'
        END
    WHERE genre = 'translated-fiction'
  `);
  sqlite.exec(
    `CREATE INDEX IF NOT EXISTS books_fully_scored_idx ON books(fully_scored)`
  );
  sqlite.exec(
    `CREATE INDEX IF NOT EXISTS books_translated_idx ON books(translated)`
  );
  console.log(`Migrated v2 schema at ${getDbPath()}`);
}

function main() {
  migrate();
  closeDb();
}

const isDirect =
  typeof process !== "undefined" &&
  process.argv[1] &&
  /migrate\.(ts|js|mjs|cjs)$/.test(process.argv[1]);
if (isDirect) {
  main();
}
