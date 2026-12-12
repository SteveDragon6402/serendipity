/**
 * Fast path: score + insert seed indie titles so the tree UI works
 * while full catalogue ingest is still scraping.
 */
import fs from "fs";
import path from "path";
import { upsertScoredBook } from "../src/lib/books/persist";
import { scoreWithRubric } from "../src/lib/scoring/rubric";
import { closeDb, getSqlite } from "../src/lib/db/client";
import { invalidateIndieCache } from "../src/lib/books/tree";

const seedPath = path.join(process.cwd(), "data/seed/indie_books.json");
const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as Array<{
  title: string;
  author: string;
  isbn13?: string;
  year?: number;
  publisherId?: string;
  publisherName?: string;
  publisherUrl?: string;
  description?: string;
  coverUrl?: string;
}>;

const pubIds = new Set(
  getSqlite()
    .prepare("SELECT id FROM publishers")
    .all()
    .map((r) => (r as { id: string }).id)
);

let n = 0;
for (const s of seed) {
  const scored = scoreWithRubric({
    title: s.title,
    author: s.author,
    description: s.description,
    publisherName: s.publisherName,
  });
  const publisherId =
    s.publisherId && pubIds.has(s.publisherId) ? s.publisherId : null;
  upsertScoredBook({
    title: s.title,
    author: s.author,
    isbn13: s.isbn13,
    year: s.year,
    description: s.description,
    coverUrl: s.coverUrl,
    publisherId,
    publisherName: s.publisherName,
    publisherUrl: s.publisherUrl,
    indie: true,
    source: "indie-seed",
    genre: scored.genre,
    subgenre: scored.subgenre,
    traits: scored.traits,
    vibes: scored.vibes,
    themeKey: scored.themeKey,
    scoringMethod: "rubric",
    fullyScored: true,
  });
  n++;
}
invalidateIndieCache();
console.log(`Seeded ${n} indie books`);
closeDb();
