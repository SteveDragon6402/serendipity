/**
 * Orchestrator helper: collect remote shard JSONL, merge to DB, calibrate,
 * report what's still missing. Safe to re-run.
 *
 *   npx tsx scripts/merge-fleet-when-ready.ts
 */
import { execSync } from "child_process";
import { existsSync, readdirSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { SCORES_DIR, SHARD_COUNT, shardFile, calibFile } from "./score-shard-config";

function sh(cmd: string) {
  return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function main() {
  mkdirSync(SCORES_DIR, { recursive: true });
  try {
    sh("bash scripts/collect-remote-shards.sh");
  } catch (e) {
    console.warn("collect failed", e);
  }

  const present: number[] = [];
  const missing: number[] = [];
  for (let i = 0; i < SHARD_COUNT; i++) {
    if (existsSync(shardFile(i))) present.push(i);
    else missing.push(i);
  }

  const status = {
    at: new Date().toISOString(),
    shardsPresent: present.length,
    shardsMissing: missing,
    calibPresent: readdirSync(SCORES_DIR).filter((f) =>
      /^calib-shard-\d+\.jsonl$/.test(f)
    ).length,
  };
  writeFileSync(join(SCORES_DIR, "fleet-merge-status.json"), JSON.stringify(status, null, 2));
  console.log(JSON.stringify(status, null, 2));

  if (present.length === 0) {
    console.log("No shard files yet — not merging.");
    return;
  }

  console.log(sh("npx tsx scripts/merge-score-shards.ts"));
  if (status.calibPresent >= 2) {
    try {
      console.log(sh("npx tsx scripts/calibrate-shards.ts"));
    } catch (e) {
      console.warn("calibrate failed", e);
    }
  }
  console.log(sh("npx tsx scripts/scoring-pipeline-report.ts"));
}

main();
