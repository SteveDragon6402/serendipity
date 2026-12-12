/**
 * Resumable LLM vibe/trait scorer.
 *
 * Usage:
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts --limit=200
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts --priority=must,indie
 *
 * Skips books already fully_scored with scoring_method=llm.
 * Thin-text books are marked low-confidence without LLM (no invented scores).
 */
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { scoreBookWithLlm } from "../src/lib/scoring/llmScore";
import { invalidateIndieCache } from "../src/lib/books/tree";
import { MIN_TEXT_CHARS } from "../src/lib/scoring/rubric";

const MUST = [
  "Normal People",
  "The Secret History",
  "A Little Life",
  "Project Hail Mary",
  "Pride and Prejudice",
  "The Great Gatsby",
  "The Road",
  "Conversations with Friends",
];

type Row = {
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
  scoring_method: string | null;
  fully_scored: number;
};

function parseArgs() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const priorityArg = process.argv.find((a) => a.startsWith("--priority="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;
  const priority = (priorityArg?.split("=")[1] || "must,indie,mainstream").split(
    ","
  );
  return { limit, priority };
}

function subjectsFrom(row: Row): string[] {
  try {
    const g = JSON.parse(row.genres || "[]");
    return Array.isArray(g) ? g.map(String) : [];
  } catch {
    return [];
  }
}

async function main() {
  migrate();
  const { limit, priority } = parseArgs();
  const sqlite = getSqlite();

  process.env.OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";

  const pending = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, publisher_id, publisher_url,
              isbn13, cover_url, year, indie, source, reception_summary, genres,
              scoring_method, fully_scored
       FROM books
       WHERE NOT (fully_scored = 1 AND scoring_method = 'llm')
       ORDER BY
         CASE
           WHEN lower(title) IN (${MUST.map(() => "lower(?)").join(",")}) THEN 0
           WHEN indie = 1 THEN 1
           ELSE 2
         END,
         CASE WHEN description IS NOT NULL AND length(description) >= ? THEN 0 ELSE 1 END,
         length(coalesce(description,'')) DESC`
    )
    .all(...MUST.map((t) => t.toLowerCase()), MIN_TEXT_CHARS) as Row[];

  const filtered = pending.filter((r) => {
    if (r.indie === 1 && priority.includes("indie")) return true;
    if (r.indie === 0 && priority.includes("mainstream")) return true;
    if (
      priority.includes("must") &&
      MUST.some((t) => t.toLowerCase() === r.title.toLowerCase())
    )
      return true;
    return false;
  });

  const queue = filtered.slice(0, Number.isFinite(limit) ? limit : undefined);
  console.log(
    `Queue ${queue.length} (of ${pending.length} unscored). model=${process.env.OLLAMA_MODEL} priority=${priority.join(",")}`
  );

  let ok = 0;
  let thin = 0;
  let fail = 0;
  const t0 = Date.now();

  for (let i = 0; i < queue.length; i++) {
    const row = queue[i];
    const chars = (row.description || "").length;
    try {
      const scored = await scoreBookWithLlm({
        title: row.title,
        author: row.author,
        description: row.description || undefined,
        publisherName: row.publisher_name || undefined,
        receptionSummary: row.reception_summary || undefined,
        subjects: subjectsFrom(row),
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
        scoringMethod: scored.scoringMethod,
        fullyScored: scored.fullyScored,
        scoreConfidence: scored.confidence,
        scoreEvidence: scored.evidence,
        receptionSummary: row.reception_summary,
      });

      if (scored.scoringMethod === "llm") ok++;
      else thin++;

      if ((i + 1) % 5 === 0 || i === 0) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
        console.log(
          `[${i + 1}/${queue.length}] ${scored.scoringMethod} conf=${scored.confidence.toFixed(2)} chars=${chars} — ${row.title.slice(0, 40)} (${elapsed}s)`
        );
      }
    } catch (e) {
      fail++;
      console.warn(`FAIL ${row.id} ${row.title}:`, e);
    }
  }

  invalidateIndieCache();
  const stats = sqlite
    .prepare(
      `SELECT
         SUM(CASE WHEN scoring_method='llm' AND fully_scored=1 THEN 1 ELSE 0 END) AS llm,
         SUM(CASE WHEN score_confidence >= 0.5 THEN 1 ELSE 0 END) AS high_conf,
         SUM(CASE WHEN score_confidence > 0 AND score_confidence < 0.5 THEN 1 ELSE 0 END) AS low_conf,
         SUM(CASE WHEN coalesce(score_confidence,0)=0 THEN 1 ELSE 0 END) AS unscored_conf,
         COUNT(*) AS total
       FROM books`
    )
    .get();
  console.log("Done.", { ok, thin, fail, stats });
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
