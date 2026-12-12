/**
 * Fast pass: mark books with too little descriptive text as rubric-thin
 * so the LLM queue can skip them. Resumable / idempotent.
 *
 *   npx tsx scripts/mark-thin-scores.ts
 *   npx tsx scripts/mark-thin-scores.ts --indie-only
 */
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { scoreWithRubric, MIN_TEXT_CHARS } from "../src/lib/scoring/rubric";

const indieOnly = process.argv.includes("--indie-only");

function main() {
  migrate();
  const sqlite = getSqlite();
  const rows = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, publisher_id, publisher_url,
              isbn13, cover_url, year, indie, source, reception_summary, genres
       FROM books
       WHERE coalesce(scoring_method, 'unscored') IN ('rubric', 'unscored', 'hybrid', '')
         ${indieOnly ? "AND indie = 1" : ""}
         AND length(coalesce(description,'') || ' ' || coalesce(reception_summary,'')) < ?`
    )
    .all(MIN_TEXT_CHARS) as Array<{
    id: string;
    title: string;
    author: string;
    description: string | null;
    publisher_name: string | null;
    publisher_id: string | null;
    publisher_url: string | null;
    isbn13: string | null;
    cover_url: string | null;
    year: number | null;
    indie: number;
    source: string;
    reception_summary: string | null;
    genres: string | null;
  }>;

  let n = 0;
  for (const row of rows) {
    let subjects: string[] = [];
    try {
      const g = JSON.parse(row.genres || "[]");
      subjects = Array.isArray(g) ? g.map(String) : [];
    } catch {
      subjects = [];
    }
    const scored = scoreWithRubric({
      title: row.title,
      author: row.author,
      description: row.description || undefined,
      publisherName: row.publisher_name || undefined,
      receptionSummary: row.reception_summary || undefined,
      subjects,
    });
    upsertScoredBook({
      id: row.id,
      title: row.title,
      author: row.author,
      description: row.description,
      isbn13: row.isbn13,
      coverUrl: row.cover_url,
      publisherId: row.publisher_id,
      publisherName: row.publisher_name,
      publisherUrl: row.publisher_url,
      year: row.year,
      indie: !!row.indie,
      source: row.source,
      genre: scored.genre,
      subgenre: scored.subgenre,
      traits: scored.traits,
      vibes: scored.vibes,
      themeKey: scored.themeKey,
      scoringMethod: "rubric-thin",
      fullyScored: false,
      scoreConfidence: Math.min(scored.confidence, 0.15),
      scoreEvidence: `LOW CONFIDENCE: thin text (${scored.textChars} chars) — not LLM-scored.`,
      receptionSummary: row.reception_summary,
    });
    n++;
  }
  console.log(`Marked ${n} books as rubric-thin (MIN_TEXT_CHARS=${MIN_TEXT_CHARS}).`);
  closeDb();
}

main();
