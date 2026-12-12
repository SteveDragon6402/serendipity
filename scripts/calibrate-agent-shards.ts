/**
 * Anchor calibration across agent-calib-*.jsonl
 *   npx tsx scripts/calibrate-agent-shards.ts
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync, readdirSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import { VIBE_IDS } from "../src/lib/taxonomy/vibes";
import {
  AGENT_SCORES_DIR,
  AGENT_SCORER_COUNT,
  CALIB_VIBE_TOLERANCE,
  agentCalibFile,
} from "./agent-score-config";

type Calib = {
  id: string;
  title: string;
  shard: number;
  vibes: Record<string, number>;
  genre: string;
  scoringMethod?: string;
};

async function readCalib(path: string, shard: number): Promise<Calib[]> {
  if (!existsSync(path)) return [];
  const out: Calib[] = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const o = JSON.parse(line) as Calib;
      out.push({ ...o, shard });
    } catch {
      /* skip */
    }
  }
  return out;
}

function meanAbs(a: Record<string, number>, b: Record<string, number>): number {
  let s = 0;
  for (const id of VIBE_IDS) {
    s += Math.abs((a[id] ?? 50) - (b[id] ?? 50));
  }
  return s / VIBE_IDS.length;
}

async function main() {
  mkdirSync(AGENT_SCORES_DIR, { recursive: true });
  const byBook = new Map<string, Calib[]>();
  for (let s = 0; s < AGENT_SCORER_COUNT; s++) {
    for (const r of await readCalib(agentCalibFile(s), s)) {
      const list = byBook.get(r.id) || [];
      list.push(r);
      byBook.set(r.id, list);
    }
  }

  const perBook: Array<{
    id: string;
    title: string;
    shards: number;
    maxPairDelta: number;
    meanPairDelta: number;
  }> = [];
  const shardMax = Array.from({ length: AGENT_SCORER_COUNT }, () => 0);

  for (const [id, rows] of byBook) {
    let maxPair = 0;
    let sum = 0;
    let pairs = 0;
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const d = meanAbs(rows[i].vibes || {}, rows[j].vibes || {});
        maxPair = Math.max(maxPair, d);
        sum += d;
        pairs++;
        shardMax[rows[i].shard] = Math.max(shardMax[rows[i].shard], d);
        shardMax[rows[j].shard] = Math.max(shardMax[rows[j].shard], d);
      }
    }
    perBook.push({
      id,
      title: rows[0]?.title || id,
      shards: rows.length,
      maxPairDelta: maxPair,
      meanPairDelta: pairs ? sum / pairs : 0,
    });
  }

  const flaggedShards = shardMax
    .map((d, i) => ({ shard: i, maxDelta: d }))
    .filter((x) => x.maxDelta > CALIB_VIBE_TOLERANCE);

  const report = {
    tolerance: CALIB_VIBE_TOLERANCE,
    anchors: perBook.length,
    shardsWithCalib: readdirSync(AGENT_SCORES_DIR).filter((f) =>
      /^agent-calib-\d+\.jsonl$/.test(f)
    ).length,
    meanOfBookMeans:
      perBook.reduce((s, b) => s + b.meanPairDelta, 0) / Math.max(1, perBook.length),
    maxOfBookMaxes: Math.max(0, ...perBook.map((b) => b.maxPairDelta)),
    perBook: perBook.sort((a, b) => b.maxPairDelta - a.maxPairDelta),
    flaggedShards,
    pass: flaggedShards.length === 0 && perBook.every((b) => b.shards >= 2),
  };
  writeFileSync(join(AGENT_SCORES_DIR, "calibration-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
