/**
 * Spot-check agent: re-score a stratified sample from shards this checker did NOT own,
 * compare to merged shard scores, flag disagreements.
 *
 * Checker C owns scorer shards where shard % 20 === C for exclusion purposes
 * (50 scorers / 20 checkers). Samples come from other shards only.
 *
 *   npx tsx scripts/spot-check.ts --checker=0
 *   npx tsx scripts/spot-check.ts --aggregate
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  appendFileSync,
  writeFileSync,
  readdirSync,
} from "fs";
import { createInterface } from "readline";
import { join } from "path";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { scoreBookWithLlm } from "../src/lib/scoring/llmScore";
import { VIBE_IDS } from "../src/lib/taxonomy/vibes";
import {
  OLLAMA_MODEL,
  OLLAMA_TEMPERATURE,
  SCORES_DIR,
  SHARD_COUNT,
  SPOT_CHECK_AGENTS,
  SPOT_CHECK_FRACTION,
  SPOT_VIBE_TOLERANCE,
  shardFile,
  spotFile,
} from "./score-shard-config";

type ShardLine = {
  id: string;
  title: string;
  author: string;
  indie: boolean;
  shard: number;
  kind?: string;
  scoringMethod: string;
  vibes: Record<string, number>;
  genre: string;
  subgenre: string;
  traits: string[];
  confidence: number;
  evidence: string;
};

function parseArgs() {
  if (process.argv.includes("--aggregate")) return { mode: "aggregate" as const };
  const c = process.argv.find((a) => a.startsWith("--checker="));
  if (!c) throw new Error("Required --checker=N (0..19) or --aggregate");
  const checker = Number(c.split("=")[1]);
  if (!Number.isInteger(checker) || checker < 0 || checker >= SPOT_CHECK_AGENTS) {
    throw new Error(`--checker must be 0..${SPOT_CHECK_AGENTS - 1}`);
  }
  return { mode: "run" as const, checker };
}

async function readJsonl(path: string): Promise<ShardLine[]> {
  if (!existsSync(path)) return [];
  const out: ShardLine[] = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as ShardLine);
    } catch {
      /* skip */
    }
  }
  return out;
}

function meanAbsDelta(a: Record<string, number>, b: Record<string, number>): number {
  let s = 0;
  for (const id of VIBE_IDS) {
    s += Math.abs((a[id] ?? 50) - (b[id] ?? 50));
  }
  return s / VIBE_IDS.length;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSamples(all: ShardLine[], checker: number): ShardLine[] {
  // Exclude shards this checker "owns" (shard % 20 === checker)
  const eligible = all.filter(
    (r) => r.kind !== "calib" && r.scoringMethod === "llm" && r.shard % SPOT_CHECK_AGENTS !== checker
  );
  // Stratify by shard
  const byShard = new Map<number, ShardLine[]>();
  for (const r of eligible) {
    const list = byShard.get(r.shard) || [];
    list.push(r);
    byShard.set(r.shard, list);
  }
  const target = Math.max(1, Math.round((all.filter((x) => x.kind !== "calib").length * SPOT_CHECK_FRACTION) / SPOT_CHECK_AGENTS));
  const rnd = mulberry32(1000 + checker);
  const picks: ShardLine[] = [];
  const shards = [...byShard.keys()].sort((a, b) => a - b);
  // Round-robin one from each eligible shard until target
  let i = 0;
  while (picks.length < target && shards.length) {
    const sh = shards[i % shards.length];
    const bucket = byShard.get(sh) || [];
    if (bucket.length) {
      const idx = Math.floor(rnd() * bucket.length);
      const [row] = bucket.splice(idx, 1);
      picks.push(row);
    } else {
      shards.splice(i % shards.length, 1);
      continue;
    }
    i++;
  }
  return picks;
}

async function runChecker(checker: number) {
  process.env.OLLAMA_MODEL = process.env.OLLAMA_MODEL || OLLAMA_MODEL;
  migrate();
  mkdirSync(SCORES_DIR, { recursive: true });

  const all: ShardLine[] = [];
  for (let s = 0; s < SHARD_COUNT; s++) {
    const rows = await readJsonl(shardFile(s));
    for (const r of rows) all.push({ ...r, shard: r.shard ?? s });
  }

  const samples = pickSamples(all, checker);
  const outPath = spotFile(checker);
  writeFileSync(outPath, "");
  const sqlite = getSqlite();

  console.log(`[spot ${checker}] samples=${samples.length} model=${process.env.OLLAMA_MODEL}`);

  for (const sample of samples) {
    const row = sqlite
      .prepare(
        `SELECT id, title, author, description, publisher_name, reception_summary, genres, indie
         FROM books WHERE id = ?`
      )
      .get(sample.id) as
      | {
          id: string;
          title: string;
          author: string;
          description: string | null;
          publisher_name: string | null;
          reception_summary: string | null;
          genres: string | null;
          indie: number;
        }
      | undefined;
    if (!row) continue;

    let subjects: string[] = [];
    try {
      const g = JSON.parse(row.genres || "[]");
      subjects = Array.isArray(g) ? g.map(String) : [];
    } catch {
      subjects = [];
    }

    const rescored = await scoreBookWithLlm({
      title: row.title,
      author: row.author,
      description: row.description || undefined,
      publisherName: row.publisher_name || undefined,
      receptionSummary: row.reception_summary || undefined,
      subjects,
    });

    const vibeDelta = meanAbsDelta(sample.vibes || {}, rescored.vibes || {});
    const genreMismatch = sample.genre !== rescored.genre;
    const traitInvented = (rescored.traits || []).filter((t) => !sample.traits?.includes(t));
    const flags: string[] = [];
    if (vibeDelta > SPOT_VIBE_TOLERANCE) flags.push("vibe_delta");
    if (genreMismatch) flags.push("genre_mismatch");
    if (rescored.scoringMethod !== "llm") flags.push("checker_not_llm");
    if (sample.scoringMethod !== "llm") flags.push("original_not_llm");

    // Lightweight sanity: traits must be non-empty for llm; evidence present
    if (rescored.scoringMethod === "llm" && (rescored.traits || []).length < 3) {
      flags.push("sparse_traits");
    }

    const record = {
      checker,
      id: sample.id,
      title: sample.title,
      homeShard: sample.shard,
      vibeDelta,
      genreMismatch,
      original: {
        genre: sample.genre,
        subgenre: sample.subgenre,
        traits: sample.traits,
        vibes: sample.vibes,
        method: sample.scoringMethod,
      },
      check: {
        genre: rescored.genre,
        subgenre: rescored.subgenre,
        traits: rescored.traits,
        vibes: rescored.vibes,
        method: rescored.scoringMethod,
        evidence: rescored.evidence,
        confidence: rescored.confidence,
      },
      newTraitsVsOriginal: traitInvented,
      flags,
      flagged: flags.includes("vibe_delta") || flags.includes("genre_mismatch"),
      model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
      temperature: OLLAMA_TEMPERATURE,
      checkedAt: new Date().toISOString(),
    };
    appendFileSync(outPath, JSON.stringify(record) + "\n");
    console.log(
      `[spot ${checker}] ${record.flagged ? "FLAG" : "ok"} Δ=${vibeDelta.toFixed(1)} ${sample.title.slice(0, 40)}`
    );
  }

  closeDb();
  console.log(`[spot ${checker}] DONE → ${outPath}`);
}

async function aggregate() {
  const shardStats = Array.from({ length: SHARD_COUNT }, (_, shard) => ({
    shard,
    checked: 0,
    flagged: 0,
    meanDelta: 0,
    deltas: [] as number[],
  }));

  for (let c = 0; c < SPOT_CHECK_AGENTS; c++) {
    const path = spotFile(c);
    if (!existsSync(path)) continue;
    const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line.trim()) continue;
      try {
        const o = JSON.parse(line) as {
          homeShard: number;
          vibeDelta: number;
          flagged: boolean;
        };
        const s = shardStats[o.homeShard];
        if (!s) continue;
        s.checked++;
        s.deltas.push(o.vibeDelta);
        if (o.flagged) s.flagged++;
      } catch {
        /* skip */
      }
    }
  }

  for (const s of shardStats) {
    s.meanDelta = s.deltas.length
      ? s.deltas.reduce((a, b) => a + b, 0) / s.deltas.length
      : 0;
  }

  const rescoreShards = shardStats
    .filter((s) => s.checked > 0 && (s.flagged / s.checked > 0.35 || s.meanDelta > SPOT_VIBE_TOLERANCE))
    .map((s) => s.shard);

  const report = {
    tolerance: SPOT_VIBE_TOLERANCE,
    checkersExpected: SPOT_CHECK_AGENTS,
    checkersPresent: readdirSync(SCORES_DIR).filter((f) => /^spot-check-\d+\.jsonl$/.test(f))
      .length,
    perShard: shardStats.map(({ deltas: _d, ...rest }) => rest),
    rescoreShards,
  };
  writeFileSync(join(SCORES_DIR, "spot-check-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

async function main() {
  const args = parseArgs();
  if (args.mode === "aggregate") await aggregate();
  else await runChecker(args.checker);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
