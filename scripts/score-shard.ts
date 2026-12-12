/**
 * Resumable per-shard LLM scorer. Writes JSONL only (no DB writes).
 *
 *   OLLAMA_MODEL=qwen2.5:7b npx tsx scripts/score-shard.ts --shard=0
 *   OLLAMA_MODEL=qwen2.5:7b npx tsx scripts/score-shard.ts --shard=0 --calib-only
 *   OLLAMA_MODEL=qwen2.5:7b npx tsx scripts/score-shard.ts --shard=0 --skip-calib
 *
 * Identical model/prompt/rubric via scoreBookWithLlm + score-shard-config.
 */
import { createReadStream, existsSync, mkdirSync, appendFileSync, writeFileSync } from "fs";
import { createInterface } from "readline";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { scoreBookWithLlm } from "../src/lib/scoring/llmScore";
import {
  ANCHOR_TITLES,
  OLLAMA_MODEL,
  OLLAMA_TEMPERATURE,
  SCORES_DIR,
  SHARD_COUNT,
  calibFile,
  shardFile,
  shardOfId,
} from "./score-shard-config";

type Row = {
  id: string;
  title: string;
  author: string;
  description: string | null;
  publisher_name: string | null;
  reception_summary: string | null;
  genres: string | null;
  indie: number;
  scoring_method: string | null;
};

type OutRow = {
  id: string;
  title: string;
  author: string;
  indie: boolean;
  shard: number;
  kind: "main" | "calib";
  scoringMethod: string;
  fullyScored: boolean;
  confidence: number;
  evidence: string;
  genre: string;
  subgenre: string;
  traits: string[];
  vibes: Record<string, number>;
  themeKey: string;
  textChars: number;
  model: string;
  temperature: number;
  scoredAt: string;
};

function parseArgs() {
  const shardArg = process.argv.find((a) => a.startsWith("--shard="));
  if (!shardArg) throw new Error("Required --shard=N (0..49)");
  const shard = Number(shardArg.split("=")[1]);
  if (!Number.isInteger(shard) || shard < 0 || shard >= SHARD_COUNT) {
    throw new Error(`--shard must be 0..${SHARD_COUNT - 1}`);
  }
  return {
    shard,
    calibOnly: process.argv.includes("--calib-only"),
    skipCalib: process.argv.includes("--skip-calib"),
    indieOnly: process.argv.includes("--indie-only"),
  };
}

async function loadDoneIds(path: string): Promise<Set<string>> {
  const done = new Set<string>();
  if (!existsSync(path)) return done;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const o = JSON.parse(line) as { id?: string };
      if (o.id) done.add(o.id);
    } catch {
      /* skip bad line */
    }
  }
  return done;
}

function subjectsFrom(genres: string | null): string[] {
  try {
    const g = JSON.parse(genres || "[]");
    return Array.isArray(g) ? g.map(String) : [];
  } catch {
    return [];
  }
}

function append(path: string, row: OutRow) {
  appendFileSync(path, JSON.stringify(row) + "\n");
}

async function scoreRow(
  row: Row,
  shard: number,
  kind: "main" | "calib"
): Promise<OutRow> {
  const scored = await scoreBookWithLlm({
    title: row.title,
    author: row.author,
    description: row.description || undefined,
    publisherName: row.publisher_name || undefined,
    receptionSummary: row.reception_summary || undefined,
    subjects: subjectsFrom(row.genres),
  });
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    indie: !!row.indie,
    shard,
    kind,
    scoringMethod: scored.scoringMethod,
    fullyScored: scored.fullyScored,
    confidence: scored.confidence,
    evidence: scored.evidence,
    genre: scored.genre,
    subgenre: scored.subgenre,
    traits: scored.traits,
    vibes: scored.vibes,
    themeKey: scored.themeKey,
    textChars: scored.textChars,
    model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
    temperature: OLLAMA_TEMPERATURE,
    scoredAt: new Date().toISOString(),
  };
}

async function main() {
  const { shard, calibOnly, skipCalib, indieOnly } = parseArgs();
  process.env.OLLAMA_MODEL = process.env.OLLAMA_MODEL || OLLAMA_MODEL;
  // Temperature is fixed inside llmScore (0.2) — keep env documented for operators.
  process.env.OLLAMA_SCORE_TEMPERATURE = String(OLLAMA_TEMPERATURE);

  migrate();
  mkdirSync(SCORES_DIR, { recursive: true });
  const sqlite = getSqlite();

  const outPath = shardFile(shard);
  const calibPath = calibFile(shard);
  if (!existsSync(outPath)) writeFileSync(outPath, "");
  if (!existsSync(calibPath)) writeFileSync(calibPath, "");

  const doneMain = await loadDoneIds(outPath);
  const doneCalib = await loadDoneIds(calibPath);

  console.log(
    `[shard ${shard}] model=${process.env.OLLAMA_MODEL} temp=${OLLAMA_TEMPERATURE} indieOnly=${indieOnly} doneMain=${doneMain.size} doneCalib=${doneCalib.size}`
  );

  // --- Calibration anchors (every shard scores the same set) ---
  if (!skipCalib) {
    const anchors = sqlite
      .prepare(
        `SELECT id, title, author, description, publisher_name, reception_summary, genres, indie, scoring_method
         FROM books
         WHERE lower(title) IN (${ANCHOR_TITLES.map(() => "lower(?)").join(",")})`
      )
      .all(...ANCHOR_TITLES.map((t) => t.toLowerCase())) as Row[];

    // Dedupe by title (prefer indie / longer description)
    const byTitle = new Map<string, Row>();
    for (const a of anchors) {
      const k = a.title.toLowerCase();
      const prev = byTitle.get(k);
      if (!prev || (a.description || "").length > (prev.description || "").length) {
        byTitle.set(k, a);
      }
    }
    const uniqueAnchors = [...byTitle.values()];
    let cOk = 0;
    for (const row of uniqueAnchors) {
      if (doneCalib.has(row.id)) continue;
      try {
        const out = await scoreRow(row, shard, "calib");
        append(calibPath, out);
        doneCalib.add(row.id);
        cOk++;
        console.log(`[shard ${shard} calib] ${out.scoringMethod} ${row.title}`);
      } catch (e) {
        console.warn(`[shard ${shard} calib FAIL] ${row.id}`, e);
      }
    }
    console.log(`[shard ${shard}] calib newly=${cOk} total=${doneCalib.size}`);
  }

  if (calibOnly) {
    closeDb();
    return;
  }

  // --- Main shard queue: pending LLM (not finished llm, not thin) ---
  const pending = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, reception_summary, genres, indie, scoring_method
       FROM books
       WHERE coalesce(scoring_method, 'unscored') IN ('rubric', 'unscored', 'hybrid', '', 'rubric-text')
         ${indieOnly ? "AND indie = 1" : ""}
       ORDER BY indie DESC, length(coalesce(description,'')) DESC`
    )
    .all() as Row[];

  const mine = pending.filter((r) => shardOfId(r.id) === shard && !doneMain.has(r.id));
  console.log(`[shard ${shard}] queue ${mine.length} (pending universe ${pending.length})`);

  let ok = 0;
  let thin = 0;
  const t0 = Date.now();
  for (let i = 0; i < mine.length; i++) {
    const row = mine[i];
    try {
      const out = await scoreRow(row, shard, "main");
      append(outPath, out);
      doneMain.add(row.id);
      if (out.scoringMethod === "llm") ok++;
      else thin++;
      if ((i + 1) % 5 === 0 || i === 0 || i === mine.length - 1) {
        const s = ((Date.now() - t0) / 1000).toFixed(0);
        console.log(
          `[shard ${shard}] ${i + 1}/${mine.length} ${out.scoringMethod} — ${row.title.slice(0, 40)} (${s}s)`
        );
      }
    } catch (e) {
      console.warn(`[shard ${shard} FAIL] ${row.id}`, e);
      append(outPath, {
        id: row.id,
        title: row.title,
        author: row.author,
        indie: !!row.indie,
        shard,
        kind: "main",
        scoringMethod: "failed",
        fullyScored: false,
        confidence: 0,
        evidence: e instanceof Error ? e.message : "fail",
        genre: "literary-fiction",
        subgenre: "general",
        traits: [],
        vibes: {},
        themeKey: "celestial",
        textChars: (row.description || "").length,
        model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
        temperature: OLLAMA_TEMPERATURE,
        scoredAt: new Date().toISOString(),
      });
    }
  }

  console.log(`[shard ${shard}] DONE ok=${ok} thin=${thin} file=${outPath}`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
