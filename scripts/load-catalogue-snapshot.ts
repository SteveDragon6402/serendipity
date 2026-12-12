/**
 * Load data/catalogues/serendipity-snapshot.jsonl into a fresh local DB.
 * One-command rebuild for a laptop clone (no scraping).
 *
 *   npm run db:migrate && npm run db:load-snapshot
 */
import fs from "fs";
import path from "path";
import readline from "readline";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { migrate } from "./migrate";
import { VIBE_IDS } from "../src/lib/taxonomy/vibes";

const SRC = path.join(
  process.cwd(),
  "data/catalogues/serendipity-snapshot.jsonl"
);

async function main() {
  if (!fs.existsSync(SRC)) {
    throw new Error(`Missing snapshot: ${SRC}. Run export-catalogue-snapshot first.`);
  }
  migrate();
  const sqlite = getSqlite();
  sqlite.pragma("foreign_keys = OFF");
  sqlite.exec("DELETE FROM vibe_scores; DELETE FROM books; DELETE FROM publishers;");

  const insertPub = sqlite.prepare(`
    INSERT OR REPLACE INTO publishers (id,name,slug,country,city,website,blurb,indie)
    VALUES (@id,@name,@slug,@country,@city,@website,@blurb,@indie)
  `);

  const insertBook = sqlite.prepare(`
    INSERT OR REPLACE INTO books (
      id,title,author,isbn13,isbn10,description,genre,subgenre,traits,genres,themes,
      cover_url,publisher_id,publisher_name,publisher_url,open_library_id,google_books_id,
      wikidata_id,year,language,indie,translated,source,reception_summary,theme_key,scoring_method,
      fully_scored,score_confidence,score_evidence,created_at,updated_at
    ) VALUES (
      @id,@title,@author,@isbn13,@isbn10,@description,@genre,@subgenre,@traits,@genres,@themes,
      @cover_url,@publisher_id,@publisher_name,@publisher_url,@open_library_id,@google_books_id,
      @wikidata_id,@year,@language,@indie,@translated,@source,@reception_summary,@theme_key,@scoring_method,
      @fully_scored,@score_confidence,@score_evidence,@created_at,@updated_at
    )
  `);

  const vibeCols = VIBE_IDS.join(",");
  const vibePlaceholders = VIBE_IDS.map((k) => `@${k}`).join(",");
  const insertVibe = sqlite.prepare(
    `INSERT OR REPLACE INTO vibe_scores (book_id, ${vibeCols}) VALUES (@book_id, ${vibePlaceholders})`
  );

  const rl = readline.createInterface({
    input: fs.createReadStream(SRC),
    crlfDelay: Infinity,
  });

  let pubs = 0;
  let books = 0;
  const tx = sqlite.transaction((rows: Array<Record<string, unknown>>) => {
    for (const row of rows) {
      if (row.type === "publisher") {
        insertPub.run({
          id: row.id,
          name: row.name,
          slug: row.slug,
          country: row.country,
          city: row.city ?? null,
          website: row.website ?? null,
          blurb: row.blurb ?? null,
          indie: row.indie ?? 1,
        });
        pubs++;
      } else if (row.type === "book") {
        const now = Date.now();
        insertBook.run({
          id: row.id,
          title: row.title,
          author: row.author,
          isbn13: row.isbn13 ?? null,
          isbn10: row.isbn10 ?? null,
          description: row.description ?? null,
          genre: row.genre ?? "literary-fiction",
          subgenre: row.subgenre ?? "domestic",
          traits: row.traits ?? "[]",
          genres: row.genres ?? "[]",
          themes: row.themes ?? "[]",
          cover_url: row.cover_url ?? null,
          publisher_id: row.publisher_id ?? null,
          publisher_name: row.publisher_name ?? null,
          publisher_url: row.publisher_url ?? null,
          open_library_id: row.open_library_id ?? null,
          google_books_id: row.google_books_id ?? null,
          wikidata_id: row.wikidata_id ?? null,
          year: row.year ?? null,
          language: row.language ?? "en",
          indie: row.indie ?? 0,
          translated: row.translated ?? 0,
          source: row.source ?? "snapshot",
          reception_summary: row.reception_summary ?? null,
          theme_key: row.theme_key ?? null,
          scoring_method: row.scoring_method ?? "unscored",
          fully_scored: row.fully_scored ?? 0,
          score_confidence: row.score_confidence ?? 0,
          score_evidence: row.score_evidence ?? null,
          created_at: row.created_at ?? now,
          updated_at: row.updated_at ?? now,
        });
        const vibeRow: Record<string, unknown> = { book_id: row.id };
        for (const k of VIBE_IDS) vibeRow[k] = row[k] ?? 50;
        insertVibe.run(vibeRow);
        books++;
      }
    }
  });

  let batch: Array<Record<string, unknown>> = [];
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as Record<string, unknown>;
    if (row.type === "meta") {
      console.log("Snapshot meta:", row);
      continue;
    }
    batch.push(row);
    if (batch.length >= 200) {
      tx(batch);
      batch = [];
    }
  }
  if (batch.length) tx(batch);

  sqlite.pragma("foreign_keys = ON");
  console.log(`Loaded ${pubs} publishers, ${books} books into local DB`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
