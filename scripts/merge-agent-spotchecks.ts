/**
 * Aggregate agent spot-check JSONL vs originals.
 *   npx tsx scripts/merge-agent-spotchecks.ts
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import { VIBE_IDS } from "../src/lib/taxonomy/vibes";
import {
  AGENT_SCORES_DIR,
  SPOT_CHECK_AGENTS,
  SPOT_VIBE_TOLERANCE,
  agentSpotFile,
  shardOfId,
} from "./agent-score-config";

type Spot = {
  id: string;
  title?: string;
  checker?: number;
  originalShard?: number;
  vibes?: Record<string, number>;
  original?: {
    vibes?: Record<string, number>;
    genre?: string;
    subgenre?: string;
  };
  genre?: string;
  subgenre?: string;
  confidence?: number;
  scoringMethod?: string;
};

function meanAbs(a: Record<string, number>, b: Record<string, number>): number {
  let s = 0;
  for (const id of VIBE_IDS) s += Math.abs((a[id] ?? 50) - (b[id] ?? 50));
  return s / VIBE_IDS.length;
}

async function readJsonl(path: string): Promise<Spot[]> {
  if (!existsSync(path)) return [];
  const out: Spot[] = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as Spot);
    } catch {
      /* skip */
    }
  }
  return out;
}

async function main() {
  mkdirSync(AGENT_SCORES_DIR, { recursive: true });
  const byShard = new Map<
    number,
    { n: number; sum: number; over: number; genreMismatch: number }
  >();
  const overTolerance: Array<{
    id: string;
    title?: string;
    checker: number;
    originalShard: number;
    delta: number;
  }> = [];
  let total = 0;
  let sum = 0;
  let genreMismatch = 0;

  for (let c = 0; c < SPOT_CHECK_AGENTS; c++) {
    const rows = await readJsonl(agentSpotFile(c));
    for (const r of rows) {
      const origV = r.original?.vibes || {};
      const newV = r.vibes || {};
      const d = meanAbs(origV, newV);
      const sh = r.originalShard ?? shardOfId(r.id);
      const bucket = byShard.get(sh) || { n: 0, sum: 0, over: 0, genreMismatch: 0 };
      bucket.n++;
      bucket.sum += d;
      if (d > SPOT_VIBE_TOLERANCE) {
        bucket.over++;
        overTolerance.push({
          id: r.id,
          title: r.title,
          checker: c,
          originalShard: sh,
          delta: d,
        });
      }
      const og = r.original?.genre;
      if (og && r.genre && og !== r.genre) {
        bucket.genreMismatch++;
        genreMismatch++;
      }
      byShard.set(sh, bucket);
      total++;
      sum += d;
    }
  }

  const perShard = [...byShard.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([shard, s]) => ({
      shard,
      n: s.n,
      meanDelta: s.n ? s.sum / s.n : 0,
      overTolerance: s.over,
      genreMismatch: s.genreMismatch,
      needsRescore: s.n > 0 && s.over / s.n > 0.25,
    }));

  const report = {
    tolerance: SPOT_VIBE_TOLERANCE,
    totalChecked: total,
    meanDelta: total ? sum / total : 0,
    genreMismatch,
    overToleranceCount: overTolerance.length,
    overTolerance: overTolerance.sort((a, b) => b.delta - a.delta).slice(0, 100),
    perShard,
    shardsNeedingRescore: perShard.filter((p) => p.needsRescore).map((p) => p.shard),
    pass: perShard.every((p) => !p.needsRescore),
  };
  writeFileSync(join(AGENT_SCORES_DIR, "spot-check-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
