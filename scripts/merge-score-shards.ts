/**
 * Merge data/scores/shard-*.jsonl into SQLite (and optional re-score overlays).
 *
 *   npx tsx scripts/merge-score-shards.ts
 *   npx tsx scripts/merge-score-shards.ts --include-failed
 */
import { createReadStream, existsSync, readdirSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { invalidateIndieCache } from "../src/lib/books/tree";
import { SCORES_DIR, SHARD_COUNT, shardFile } from "./score-shard-config";
import type { VibeVector } from "../src/lib/taxonomy/vibes";
import { emptyVibeVector, clampVibe, VIBE_IDS } from "../src/lib/taxonomy/vibes";

type Line = {
  id: string;
  title: string;
  author: string;
  indie: boolean;
  kind?: string;
  scoringMethod: string;
  fullyScored: boolean;
  confidence: number;
  evidence: string;
  genre: string;
  subgenre: string;
  traits: string[];
  vibes: Record<string, number>;
  themeKey: string;
};

async function readJsonl(path: string): Promise<Line[]> {
  if (!existsSync(path)) return [];
  const out: Line[] = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as Line);
    } catch {
      /* skip */
    }
  }
  return out;
}

function toVibes(raw: Record<string, number> | undefined): VibeVector {
  const v = emptyVibeVector(50);
  if (!raw) return v;
  for (const id of VIBE_IDS) {
    if (typeof raw[id] === "number") v[id] = clampVibe(raw[id]);
  }
  return v;
}

async function main() {
  const includeFailed = process.argv.includes("--include-failed");
  migrate();
  const sqlite = getSqlite();

  const files = readdirSync(SCORES_DIR)
    .filter((f) => /^shard-\d{2}\.jsonl$/.test(f))
    .sort();

  let merged = 0;
  let skipped = 0;
  const byMethod: Record<string, number> = {};

  for (const f of files) {
    const rows = await readJsonl(join(SCORES_DIR, f));
    for (const row of rows) {
      if (row.kind === "calib") continue;
      if (row.scoringMethod === "failed" && !includeFailed) {
        skipped++;
        continue;
      }
      const meta = sqlite
        .prepare(
          `SELECT description, publisher_id, publisher_name, publisher_url, isbn13, cover_url, year, source, reception_summary
           FROM books WHERE id = ?`
        )
        .get(row.id) as
        | {
            description: string | null;
            publisher_id: string | null;
            publisher_name: string | null;
            publisher_url: string | null;
            isbn13: string | null;
            cover_url: string | null;
            year: number | null;
            source: string;
            reception_summary: string | null;
          }
        | undefined;
      if (!meta) {
        skipped++;
        continue;
      }

      upsertScoredBook({
        id: row.id,
        title: row.title,
        author: row.author,
        description: meta.description,
        isbn13: meta.isbn13,
        coverUrl: meta.cover_url,
        publisherId: meta.publisher_id,
        publisherName: meta.publisher_name,
        publisherUrl: meta.publisher_url,
        year: meta.year,
        indie: row.indie,
        source: meta.source,
        genre: row.genre,
        subgenre: row.subgenre,
        traits: row.traits || [],
        vibes: toVibes(row.vibes),
        themeKey: row.themeKey,
        scoringMethod: row.scoringMethod,
        fullyScored: row.fullyScored,
        scoreConfidence: row.confidence,
        scoreEvidence: row.evidence,
        receptionSummary: meta.reception_summary,
      });
      merged++;
      byMethod[row.scoringMethod] = (byMethod[row.scoringMethod] || 0) + 1;
    }
  }

  invalidateIndieCache();

  const tallies = sqlite
    .prepare(
      `SELECT
         CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
         scoring_method,
         COUNT(*) AS n
       FROM books
       GROUP BY cohort, scoring_method`
    )
    .all();

  console.log(
    JSON.stringify(
      {
        shardsExpected: SHARD_COUNT,
        filesMerged: files,
        merged,
        skipped,
        byMethod,
        tallies,
      },
      null,
      2
    )
  );
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
