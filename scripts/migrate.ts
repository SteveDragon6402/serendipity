import { getSqlite, closeDb, getDbPath } from "../src/lib/db/client";

const ddl = `
PRAGMA foreign_keys = OFF;
DROP TABLE IF EXISTS vibe_edges;
DROP TABLE IF EXISTS vibe_scores;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS publishers;
PRAGMA foreign_keys = ON;

CREATE TABLE publishers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL,
  city TEXT,
  website TEXT,
  blurb TEXT,
  indie INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE books (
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

CREATE INDEX books_title_idx ON books(title);
CREATE INDEX books_indie_idx ON books(indie);
CREATE INDEX books_isbn_idx ON books(isbn13);
CREATE INDEX books_genre_idx ON books(genre);
CREATE INDEX books_author_idx ON books(author);

CREATE TABLE vibe_scores (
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

function main() {
  const sqlite = getSqlite();
  sqlite.exec(ddl);
  console.log(`Migrated v2 schema at ${getDbPath()}`);
  closeDb();
}

main();
