/**
 * Compare calibration anchor scores across all shards.
 *
 *   npx tsx scripts/calibrate-shards.ts
 */
import { createReadStream, existsSync, readdirSync, writeFileSync, mkdirSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import {
  CALIB_VIBE_TOLERANCE,
  SCORES_DIR,
  SHARD_COUNT,
  calibFile,
} from "./score-shard-config";
import { VIBE_IDS } from "../src/lib/taxonomy/vibes";

type Calib = {
  id: string;
  title: string;
  shard: number;
  vibes: Record<string, number>;
  genre: string;
  scoringMethod: string;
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

function meanAbsVibeDelta(a: Record<string, number>, b: Record<string, number>): number {
  let s = 0;
  let n = 0;
  for (const id of VIBE_IDS) {
    const x = typeof a[id] === "number" ? a[id] : 50;
    const y = typeof b[id] === "number" ? b[id] : 50;
    s += Math.abs(x - y);
    n++;
  }
  return n ? s / n : 999;
}

async function main() {
  const byBook = new Map<string, Calib[]>();
  for (let s = 0; s < SHARD_COUNT; s++) {
    const rows = await readCalib(calibFile(s), s);
    for (const r of rows) {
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

  const shardMaxDelta = Array.from({ length: SHARD_COUNT }, () => 0);

  for (const [id, rows] of byBook) {
    let maxPair = 0;
    let sumPair = 0;
    let pairs = 0;
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const d = meanAbsVibeDelta(rows[i].vibes || {}, rows[j].vibes || {});
        maxPair = Math.max(maxPair, d);
        sumPair += d;
        pairs++;
        shardMaxDelta[rows[i].shard] = Math.max(shardMaxDelta[rows[i].shard], d);
        shardMaxDelta[rows[j].shard] = Math.max(shardMaxDelta[rows[j].shard], d);
      }
    }
    perBook.push({
      id,
      title: rows[0]?.title || id,
      shards: rows.length,
      maxPairDelta: maxPair,
      meanPairDelta: pairs ? sumPair / pairs : 0,
    });
  }

  const flaggedShards = shardMaxDelta
    .map((d, i) => ({ shard: i, maxDelta: d }))
    .filter((x) => x.maxDelta > CALIB_VIBE_TOLERANCE);

  const report = {
    tolerance: CALIB_VIBE_TOLERANCE,
    anchors: perBook.length,
    shardsWithCalib: readdirSync(SCORES_DIR).filter((f) => /^calib-shard-\d+\.jsonl$/.test(f))
      .length,
    meanOfBookMeans:
      perBook.reduce((s, b) => s + b.meanPairDelta, 0) / Math.max(1, perBook.length),
    maxOfBookMaxes: Math.max(0, ...perBook.map((b) => b.maxPairDelta)),
    perBook: perBook.sort((a, b) => b.maxPairDelta - a.maxPairDelta),
    flaggedShards,
    pass: flaggedShards.length === 0 && perBook.every((b) => b.shards >= 2),
  };

  mkdirSync(SCORES_DIR, { recursive: true });
  writeFileSync(join(SCORES_DIR, "calibration-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
