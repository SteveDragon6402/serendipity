/**
 * Merge agent self-scores (and optional pilot JSONL) into SQLite.
 *
 *   npx tsx scripts/merge-agent-scores.ts
 */
import { createReadStream, existsSync, readdirSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { invalidateIndieCache } from "../src/lib/books/tree";
import { emptyVibeVector, clampVibe, VIBE_IDS } from "../src/lib/taxonomy/vibes";
import { migrateLegacyGenre } from "../src/lib/taxonomy/genres";
import { themeForBook } from "../src/lib/themes/profiles";
import { AGENT_SCORES_DIR } from "./agent-score-config";
import type { VibeVector } from "../src/lib/taxonomy/vibes";

type Line = {
  id: string;
  title: string;
  author: string;
  indie?: boolean;
  kind?: string;
  genre: string;
  subgenre: string;
  translated?: boolean;
  traits?: string[];
  vibes?: Record<string, number>;
  confidence?: number;
  evidence?: string;
  scoringMethod?: string;
  fullyScored?: boolean;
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

function toVibes(raw?: Record<string, number>): VibeVector {
  const v = emptyVibeVector(50);
  if (!raw) return v;
  for (const id of VIBE_IDS) {
    if (typeof raw[id] === "number") v[id] = clampVibe(raw[id]);
  }
  return v;
}

async function main() {
  migrate();
  const sqlite = getSqlite();
  const files = [
    ...readdirSync(AGENT_SCORES_DIR)
      .filter((f) => /^agent-shard-\d+\.jsonl$/.test(f) || /^agent-calib-\d+\.jsonl$/.test(f))
      .map((f) => join(AGENT_SCORES_DIR, f)),
    "data/scores/pilot-agent-scores.jsonl",
  ].filter((p) => existsSync(p));

  let merged = 0;
  let skipped = 0;
  for (const f of files) {
    const rows = await readJsonl(f);
    for (const row of rows) {
      if (row.kind === "calib" && !f.includes("shard")) {
        // calib files still merge as scores for calib books if desired — skip calib-only into main tallies
      }
      const meta = sqlite
        .prepare(
          `SELECT description, publisher_id, publisher_name, publisher_url, isbn13, cover_url, year, source, reception_summary, indie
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
            indie: number;
          }
        | undefined;
      if (!meta) {
        skipped++;
        continue;
      }
      const migrated = migrateLegacyGenre(row.genre || "literary-fiction", row.subgenre || "domestic");
      const vibes = toVibes(row.vibes);
      const translated = !!(row.translated || migrated.translated);
      const conf = row.confidence ?? 0.5;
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
        indie: row.indie ?? !!meta.indie,
        translated,
        source: meta.source,
        genre: migrated.genre,
        subgenre: migrated.subgenre,
        traits: row.traits || [],
        vibes,
        themeKey: themeForBook(vibes, migrated.genre),
        scoringMethod: row.scoringMethod || "agent-model",
        fullyScored: row.fullyScored ?? conf >= 0.55,
        scoreConfidence: conf,
        scoreEvidence: row.evidence || null,
        receptionSummary: meta.reception_summary,
      });
      merged++;
    }
  }

  invalidateIndieCache();
  const tallies = sqlite
    .prepare(
      `SELECT CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
              scoring_method, COUNT(*) AS n,
              SUM(CASE WHEN fully_scored=1 THEN 1 ELSE 0 END) AS fully,
              SUM(CASE WHEN coalesce(score_confidence,1) < 0.55 THEN 1 ELSE 0 END) AS low_conf
       FROM books GROUP BY cohort, scoring_method`
    )
    .all();
  console.log(JSON.stringify({ files, merged, skipped, tallies }, null, 2));
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
