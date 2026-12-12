/**
 * Build per-checker sample packs (~2.5% overall) from shards the checker did not own.
 *   npx tsx scripts/prepare-agent-spotchecks.ts
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "fs";
import { createInterface } from "readline";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import {
  AGENT_SCORES_DIR,
  AGENT_SCORER_COUNT,
  SPOT_CHECK_AGENTS,
  SPOT_CHECK_FRACTION,
  agentShardFile,
  agentSpotFile,
  shardOfId,
} from "./agent-score-config";
import { VIBE_IDS, VIBE_RUBRIC } from "../src/lib/taxonomy/vibes";
import { TRAITS } from "../src/lib/taxonomy/traits";
import { GENRE_TAXONOMY } from "../src/lib/taxonomy/genres";

type Row = {
  id: string;
  title: string;
  author: string;
  indie?: boolean;
  shard?: number;
  genre: string;
  subgenre: string;
  translated?: boolean;
  traits?: string[];
  vibes?: Record<string, number>;
  confidence?: number;
  evidence?: string;
  scoringMethod?: string;
};

async function readJsonl(path: string): Promise<Row[]> {
  if (!existsSync(path)) return [];
  const out: Row[] = [];
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as Row);
    } catch {
      /* skip */
    }
  }
  return out;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  migrate();
  mkdirSync(AGENT_SCORES_DIR, { recursive: true });
  const sqlite = getSqlite();

  const all: Row[] = [];
  for (let s = 0; s < AGENT_SCORER_COUNT; s++) {
    const rows = await readJsonl(agentShardFile(s));
    for (const r of rows) all.push({ ...r, shard: r.shard ?? s });
  }

  const total = all.length;
  // Need ≥1 sample per non-home shard (19) so agreement stats cover all 20 shards.
  const perChecker = Math.max(
    19,
    Math.round((total * SPOT_CHECK_FRACTION) / SPOT_CHECK_AGENTS)
  );

  const metaStmt = sqlite.prepare(
      `SELECT description, publisher_name, reception_summary, genres FROM books WHERE id=?`
    );

    type Enriched = Row & {
      description: string;
      publisherName: string | null;
      receptionSummary: string;
      subjects: string[];
      original: {
        genre: string;
        subgenre: string;
        translated?: boolean;
        traits?: string[];
        vibes?: Record<string, number>;
        confidence?: number;
      };
    };

    const enrich = (sample: Row): Enriched => {
      const meta = metaStmt.get(sample.id) as
        | {
            description: string | null;
            publisher_name: string | null;
            reception_summary: string | null;
            genres: string | null;
          }
        | undefined;
      let subjects: string[] = [];
      try {
        subjects = JSON.parse(meta?.genres || "[]");
      } catch {
        subjects = [];
      }
      return {
        ...sample,
        description: (meta?.description || "").slice(0, 2400),
        publisherName: meta?.publisher_name || null,
        receptionSummary: (meta?.reception_summary || "").slice(0, 800),
        subjects: Array.isArray(subjects) ? subjects.slice(0, 20) : [],
        original: {
          genre: sample.genre,
          subgenre: sample.subgenre,
          translated: sample.translated,
          traits: sample.traits,
          vibes: sample.vibes,
          confidence: sample.confidence,
        },
      };
    };

    for (let c = 0; c < SPOT_CHECK_AGENTS; c++) {
    const eligible = all
      .filter((r) => (r.shard ?? shardOfId(r.id)) % SPOT_CHECK_AGENTS !== c)
      .map(enrich);
    // Prefer books with real blurbs so agreement stats are meaningful; keep a thin empty-blurb slice.
    const withBlurb = eligible.filter((r) => (r.description || "").trim().length >= 80);
    const thin = eligible.filter((r) => (r.description || "").trim().length < 80);
    const byShard = new Map<number, Enriched[]>();
    const pool = [
      ...withBlurb,
      ...thin.slice(0, Math.max(2, Math.floor(perChecker * 0.15))),
    ];
    for (const r of pool) {
      const sh = r.shard ?? 0;
      const list = byShard.get(sh) || [];
      list.push(r);
      byShard.set(sh, list);
    }
    const rnd = mulberry32(2000 + c);
    const picks: Enriched[] = [];
    // Rotate start shard per checker so high shard ids are not starved.
    const shards = [...byShard.keys()].sort((a, b) => a - b);
    if (!shards.length) continue;
    const start = c % shards.length;
    const order = [...shards.slice(start), ...shards.slice(0, start)];
    // Pass 1: one sample from every eligible shard
    for (const sh of order) {
      const bucket = byShard.get(sh) || [];
      if (!bucket.length) continue;
      bucket.sort(
        (a, b) => (b.original.confidence || 0) - (a.original.confidence || 0)
      );
      const top = Math.max(1, Math.ceil(bucket.length * 0.4));
      const idx = Math.floor(rnd() * top);
      const [row] = bucket.splice(idx, 1);
      picks.push(row);
    }
    // Pass 2: fill to perChecker round-robin
    let i = 0;
    while (picks.length < perChecker && order.some((sh) => (byShard.get(sh) || []).length)) {
      const sh = order[i % order.length];
      const bucket = byShard.get(sh) || [];
      i++;
      if (!bucket.length) continue;
      bucket.sort(
        (a, b) => (b.original.confidence || 0) - (a.original.confidence || 0)
      );
      const top = Math.max(1, Math.ceil(bucket.length * 0.4));
      const idx = Math.floor(rnd() * top);
      const [row] = bucket.splice(idx, 1);
      picks.push(row);
    }

    const enriched = picks;

    writeFileSync(
      `${AGENT_SCORES_DIR}/spot-input-${String(c).padStart(2, "0")}.json`,
      JSON.stringify(
        {
          checker: c,
          rubricPath: "docs/scoring/AGENT_SCORING_RUBRIC.md",
          vibeIds: VIBE_IDS,
          vibeRubric: VIBE_RUBRIC,
          traits: TRAITS,
          genres: GENRE_TAXONOMY,
          translatedRule: "translated is a boolean flag, never a genre",
          samples: enriched,
        },
        null,
        2
      )
    );
  }

  writeFileSync(
    `${AGENT_SCORES_DIR}/spot-prepare-summary.json`,
    JSON.stringify({ total, perChecker, checkers: SPOT_CHECK_AGENTS }, null, 2)
  );
  console.log(JSON.stringify({ total, perChecker, checkers: SPOT_CHECK_AGENTS }, null, 2));
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
