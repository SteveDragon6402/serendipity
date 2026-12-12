/**
 * Export publishers + books + vibe_scores to a portable snapshot for fresh clones.
 * Output: data/catalogues/serendipity-snapshot.jsonl (one JSON object per line)
 * First line: {type:"meta",...}
 * Then publishers, then books (with vibes inline).
 */
import fs from "fs";
import path from "path";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { migrate } from "./migrate";

const OUT = path.join(
  process.cwd(),
  "data/catalogues/serendipity-snapshot.jsonl"
);

function main() {
  migrate();
  const sqlite = getSqlite();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const out = fs.createWriteStream(OUT);

  const pubs = sqlite.prepare(`SELECT * FROM publishers`).all();
  const books = sqlite
    .prepare(
      `SELECT b.*, v.warm_cold, v.light_dark, v.calm_charged, v.languid_propulsive,
              v.plain_ornate, v.lucid_strange, v.intimate_distant, v.earnest_ironic,
              v.airy_dense, v.tender_severe
       FROM books b
       LEFT JOIN vibe_scores v ON v.book_id = b.id`
    )
    .all();

  out.write(
    JSON.stringify({
      type: "meta",
      version: 2,
      exportedAt: new Date().toISOString(),
      publishers: pubs.length,
      books: books.length,
    }) + "\n"
  );

  for (const p of pubs) {
    out.write(JSON.stringify({ type: "publisher", ...(p as object) }) + "\n");
  }
  for (const b of books) {
    out.write(JSON.stringify({ type: "book", ...(b as object) }) + "\n");
  }
  out.end(() => {
    const mb = (fs.statSync(OUT).size / 1024 / 1024).toFixed(1);
    console.log(
      `Wrote ${OUT} (${mb} MB) — ${pubs.length} pubs, ${books.length} books`
    );
    closeDb();
  });
}

main();
