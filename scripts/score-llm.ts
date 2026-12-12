/**
 * Resumable LLM vibe/trait scorer.
 *
 * Skips books already `fully_scored=1` with `scoring_method=llm`.
 * Thin-text books are marked low-confidence without LLM (no invented scores).
 * Progress checkpoint: data/catalogues/score-llm-progress.json (safe to delete).
 *
 * Usage:
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts --status
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts --priority=indie --limit=50
 *   OLLAMA_MODEL=qwen2.5:3b npx tsx scripts/score-llm.ts --priority=indie
 *   OLLAMA_MODEL=qwen2.5:7b npx tsx scripts/score-llm.ts --priority=must
 *
 * Resume: re-run the same command; completed LLM rows are skipped automatically.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";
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

const PROGRESS_PATH = join(
  process.cwd(),
  "data/catalogues/score-llm-progress.json"
);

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

type Progress = {
  updatedAt: string;
  model: string;
  priority: string[];
  lastId: string | null;
  lastTitle: string | null;
  session: { ok: number; thin: number; fail: number; processed: number };
  totals: Record<string, number>;
};

function parseArgs() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const priorityArg = process.argv.find((a) => a.startsWith("--priority="));
  const statusOnly = process.argv.includes("--status");
  const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;
  const priority = (priorityArg?.split("=")[1] || "must,indie,mainstream").split(
    ","
  );
  return { limit, priority, statusOnly };
}

function subjectsFrom(row: Row): string[] {
  try {
    const g = JSON.parse(row.genres || "[]");
    return Array.isArray(g) ? g.map(String) : [];
  } catch {
    return [];
  }
}

function tally(sqlite: ReturnType<typeof getSqlite>) {
  const rows = sqlite
    .prepare(
      `SELECT
         CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
         scoring_method,
         COUNT(*) AS n
       FROM books
       GROUP BY cohort, scoring_method`
    )
    .all() as { cohort: string; scoring_method: string; n: number }[];

  const totals: Record<string, number> = {
    total: 0,
    indie_total: 0,
    mainstream_total: 0,
    indie_llm: 0,
    indie_rubric: 0,
    indie_other: 0,
    mainstream_llm: 0,
    mainstream_rubric: 0,
    pending_llm_all: 0,
    pending_llm_indie: 0,
  };

  for (const r of rows) {
    totals.total += r.n;
    if (r.cohort === "indie") {
      totals.indie_total += r.n;
      if (r.scoring_method === "llm") totals.indie_llm += r.n;
      else if (r.scoring_method === "rubric") totals.indie_rubric += r.n;
      else totals.indie_other += r.n;
    } else {
      totals.mainstream_total += r.n;
      if (r.scoring_method === "llm") totals.mainstream_llm += r.n;
      else if (r.scoring_method === "rubric") totals.mainstream_rubric += r.n;
    }
  }

  const pending = sqlite
    .prepare(
      `SELECT
         COUNT(*) AS all_pending,
         SUM(CASE WHEN indie=1 THEN 1 ELSE 0 END) AS indie_pending
       FROM books
       WHERE coalesce(scoring_method, 'unscored') IN ('rubric', 'unscored', 'hybrid', '')`
    )
    .get() as { all_pending: number; indie_pending: number };

  totals.pending_llm_all = pending.all_pending;
  totals.pending_llm_indie = pending.indie_pending;
  return totals;
}

function writeProgress(p: Progress) {
  mkdirSync(join(process.cwd(), "data/catalogues"), { recursive: true });
  writeFileSync(PROGRESS_PATH, JSON.stringify(p, null, 2));
}

function printStatus(sqlite: ReturnType<typeof getSqlite>) {
  const totals = tally(sqlite);
  console.log(JSON.stringify({ totals, progressFile: PROGRESS_PATH }, null, 2));
  if (existsSync(PROGRESS_PATH)) {
    console.log("Last checkpoint:", readFileSync(PROGRESS_PATH, "utf8"));
  }
}

async function main() {
  migrate();
  const { limit, priority, statusOnly } = parseArgs();
  const sqlite = getSqlite();

  if (statusOnly) {
    printStatus(sqlite);
    closeDb();
    return;
  }

  process.env.OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";

  // Resume-safe queue: only rows not yet LLM-attempted.
  // - llm = done
  // - rubric-thin = too little text (won’t LLM)
  // - rubric-text = LLM attempted, fell back to keywords (won’t loop)
  // - rubric / unscored / hybrid / null = still eligible
  const pending = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, publisher_id, publisher_url,
              isbn13, cover_url, year, indie, source, reception_summary, genres,
              scoring_method, fully_scored
       FROM books
       WHERE coalesce(scoring_method, 'unscored') IN ('rubric', 'unscored', 'hybrid', '')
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
    `Queue ${queue.length} (of ${filtered.length} matching / ${pending.length} unscored). model=${process.env.OLLAMA_MODEL} priority=${priority.join(",")}`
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

      writeProgress({
        updatedAt: new Date().toISOString(),
        model: process.env.OLLAMA_MODEL || "",
        priority,
        lastId: row.id,
        lastTitle: row.title,
        session: { ok, thin, fail, processed: i + 1 },
        totals: tally(sqlite),
      });

      if ((i + 1) % 5 === 0 || i === 0 || i === queue.length - 1) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
        console.log(
          `[${i + 1}/${queue.length}] ${scored.scoringMethod} conf=${scored.confidence.toFixed(2)} chars=${chars} — ${row.title.slice(0, 40)} (${elapsed}s)`
        );
      }
    } catch (e) {
      fail++;
      console.warn(`FAIL ${row.id} ${row.title}:`, e);
      writeProgress({
        updatedAt: new Date().toISOString(),
        model: process.env.OLLAMA_MODEL || "",
        priority,
        lastId: row.id,
        lastTitle: row.title,
        session: { ok, thin, fail, processed: i + 1 },
        totals: tally(sqlite),
      });
    }
  }

  invalidateIndieCache();
  const stats = tally(sqlite);
  console.log("Done.", { ok, thin, fail, stats });
  writeProgress({
    updatedAt: new Date().toISOString(),
    model: process.env.OLLAMA_MODEL || "",
    priority,
    lastId: null,
    lastTitle: null,
    session: { ok, thin, fail, processed: queue.length },
    totals: stats,
  });
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
