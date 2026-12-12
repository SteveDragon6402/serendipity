import { getSqlite, closeDb, getDbPath } from "../src/lib/db/client";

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
  embedding TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS books_title_idx ON books(title);
CREATE INDEX IF NOT EXISTS books_indie_idx ON books(indie);
CREATE INDEX IF NOT EXISTS books_isbn_idx ON books(isbn13);

CREATE TABLE IF NOT EXISTS vibe_scores (
  book_id TEXT PRIMARY KEY REFERENCES books(id),
  melancholy REAL NOT NULL DEFAULT 0,
  wry REAL NOT NULL DEFAULT 0,
  lyrical REAL NOT NULL DEFAULT 0,
  propulsive REAL NOT NULL DEFAULT 0,
  strange REAL NOT NULL DEFAULT 0,
  cosy REAL NOT NULL DEFAULT 0,
  political REAL NOT NULL DEFAULT 0,
  intimate REAL NOT NULL DEFAULT 0,
  austere REAL NOT NULL DEFAULT 0,
  lush REAL NOT NULL DEFAULT 0,
  eerie REAL NOT NULL DEFAULT 0,
  playful REAL NOT NULL DEFAULT 0,
  meditative REAL NOT NULL DEFAULT 0,
  visceral REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vibe_edges (
  id TEXT PRIMARY KEY,
  from_book_id TEXT NOT NULL REFERENCES books(id),
  to_book_id TEXT NOT NULL REFERENCES books(id),
  weight REAL NOT NULL,
  shared_vibes TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS vibe_edges_from_idx ON vibe_edges(from_book_id);
CREATE INDEX IF NOT EXISTS vibe_edges_to_idx ON vibe_edges(to_book_id);
`;

function main() {
  const sqlite = getSqlite();
  sqlite.exec(ddl);
  console.log(`Migrated database at ${getDbPath()}`);
  closeDb();
}

main();
