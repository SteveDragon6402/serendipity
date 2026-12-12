/**
 * Final scoring pipeline report: scorer/checker counts, per-shard agreement,
 * re-scored shards, indie/mainstream tallies.
 *
 *   npx tsx scripts/scoring-pipeline-report.ts
 */
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { createInterface } from "readline";
import { createReadStream } from "fs";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import {
  SCORES_DIR,
  SHARD_COUNT,
  SPOT_CHECK_AGENTS,
  shardFile,
  calibFile,
  spotFile,
} from "./score-shard-config";

async function countLines(path: string): Promise<number> {
  if (!existsSync(path)) return 0;
  let n = 0;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.trim()) n++;
  }
  return n;
}

function readJson(path: string): unknown {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8"));
}

async function main() {
  migrate();
  mkdirSync(SCORES_DIR, { recursive: true });
  const sqlite = getSqlite();

  const scorersWithOutput = (
    await Promise.all(
      Array.from({ length: SHARD_COUNT }, async (_, i) => ({
        shard: i,
        main: await countLines(shardFile(i)),
        calib: await countLines(calibFile(i)),
      }))
    )
  ).filter((s) => s.main > 0 || s.calib > 0);

  const checkersWithOutput = (
    await Promise.all(
      Array.from({ length: SPOT_CHECK_AGENTS }, async (_, i) => ({
        checker: i,
        lines: await countLines(spotFile(i)),
      }))
    )
  ).filter((c) => c.lines > 0);

  const calib = readJson(join(SCORES_DIR, "calibration-report.json")) as {
    flaggedShards?: Array<{ shard: number; maxDelta: number }>;
    pass?: boolean;
    meanOfBookMeans?: number;
  } | null;

  const spot = readJson(join(SCORES_DIR, "spot-check-report.json")) as {
    perShard?: Array<{
      shard: number;
      checked: number;
      flagged: number;
      meanDelta: number;
    }>;
    rescoreShards?: number[];
  } | null;

  const launcher = readJson(join(SCORES_DIR, "launcher-meta.json")) as {
    concurrency?: number;
    note?: string;
  } | null;

  const rescoreLog = existsSync(join(SCORES_DIR, "rescored-shards.json"))
    ? (JSON.parse(readFileSync(join(SCORES_DIR, "rescored-shards.json"), "utf8")) as {
        shards: number[];
      })
    : { shards: spot?.rescoreShards || [] };

  const tallies = sqlite
    .prepare(
      `SELECT
         CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
         CASE
           WHEN scoring_method = 'llm' AND fully_scored = 1 THEN 'fully_scored'
           WHEN scoring_method IN ('llm','hybrid') AND coalesce(score_confidence,0) < 0.55 THEN 'low_confidence'
           WHEN scoring_method IN ('failed','rubric-thin') OR fully_scored = 0 AND scoring_method = 'llm' THEN 'failed_or_thin'
           ELSE scoring_method
         END AS bucket,
         COUNT(*) AS n
       FROM books
       GROUP BY cohort, bucket`
    )
    .all() as Array<{ cohort: string; bucket: string; n: number }>;

  const detail = sqlite
    .prepare(
      `SELECT
         CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
         scoring_method,
         SUM(CASE WHEN fully_scored=1 THEN 1 ELSE 0 END) AS fully_scored,
         SUM(CASE WHEN scoring_method='llm' AND coalesce(score_confidence,1) < 0.55 THEN 1 ELSE 0 END) AS low_confidence,
         SUM(CASE WHEN scoring_method='failed' THEN 1 ELSE 0 END) AS failed,
         COUNT(*) AS total
       FROM books
       GROUP BY cohort, scoring_method`
    )
    .all();

  const cohortSummary = sqlite
    .prepare(
      `SELECT
         CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END AS cohort,
         SUM(CASE WHEN scoring_method='llm' AND fully_scored=1 THEN 1 ELSE 0 END) AS fully_scored,
         SUM(CASE WHEN scoring_method='llm' AND coalesce(score_confidence,1) < 0.55 THEN 1 ELSE 0 END) AS low_confidence,
         SUM(CASE WHEN scoring_method='failed' OR scoring_method='rubric-thin' THEN 1 ELSE 0 END) AS failed,
         SUM(CASE WHEN scoring_method='llm' THEN 1 ELSE 0 END) AS llm_total,
         COUNT(*) AS total
       FROM books
       GROUP BY cohort`
    )
    .all();

  const report = {
    generatedAt: new Date().toISOString(),
    architecture: {
      scorersPlanned: SHARD_COUNT,
      checkersPlanned: SPOT_CHECK_AGENTS,
      effectiveLauncherConcurrency: launcher?.concurrency ?? null,
      launcherNote: launcher?.note ?? null,
      scorersWithOutput: scorersWithOutput.length,
      checkersWithOutput: checkersWithOutput.length,
    },
    calibration: calib,
    spotCheck: {
      perShardAgreement: spot?.perShard || [],
      rescoreShardsFlagged: spot?.rescoreShards || [],
      shardsActuallyRescored: rescoreLog.shards,
    },
    cohortSummary,
    detailByMethod: detail,
    tallies,
    shardOutputs: scorersWithOutput,
  };

  writeFileSync(join(SCORES_DIR, "pipeline-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
