/**
 * Prepare per-shard input packs for agent self-scorers.
 * Skips books already scored with scoring_method=agent-model.
 * Includes shared anchors for every shard.
 *
 *   npx tsx scripts/prepare-agent-shards.ts
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { migrate } from "./migrate";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { VIBE_IDS, VIBE_RUBRIC } from "../src/lib/taxonomy/vibes";
import { TRAITS } from "../src/lib/taxonomy/traits";
import { GENRE_TAXONOMY } from "../src/lib/taxonomy/genres";
import {
  AGENT_SCORER_COUNT,
  AGENT_SCORES_DIR,
  ANCHOR_TITLES,
  agentInputFile,
  shardOfId,
} from "./agent-score-config";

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

function subjectsOf(genres: string | null): string[] {
  try {
    const g = JSON.parse(genres || "[]");
    return Array.isArray(g) ? g.map(String).slice(0, 20) : [];
  } catch {
    return [];
  }
}

function main() {
  migrate();
  mkdirSync(AGENT_SCORES_DIR, { recursive: true });
  const sqlite = getSqlite();

  // Seed already-finished pilot agent scores into skip set
  const done = new Set<string>();
  for (const path of [
    "data/scores/pilot-agent-scores.jsonl",
    "data/scores/pilot-agent-scores-20.jsonl",
  ]) {
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const o = JSON.parse(line);
        if (o.id) done.add(o.id);
      } catch {
        /* skip */
      }
    }
  }

  const already = sqlite
    .prepare(`SELECT id FROM books WHERE scoring_method = 'agent-model'`)
    .all() as Array<{ id: string }>;
  for (const r of already) done.add(r.id);

  const pending = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, reception_summary, genres, indie, scoring_method
       FROM books
       WHERE coalesce(scoring_method, '') NOT IN ('agent-model')
       ORDER BY indie DESC, length(coalesce(description,'')) DESC`
    )
    .all() as Row[];

  const anchors = sqlite
    .prepare(
      `SELECT id, title, author, description, publisher_name, reception_summary, genres, indie, scoring_method
       FROM books
       WHERE lower(title) IN (${ANCHOR_TITLES.map(() => "lower(?)").join(",")})`
    )
    .all(...ANCHOR_TITLES.map((t) => t.toLowerCase())) as Row[];

  const byTitle = new Map<string, Row>();
  for (const a of anchors) {
    const k = a.title.toLowerCase();
    const prev = byTitle.get(k);
    if (!prev || (a.description || "").length > (prev.description || "").length) {
      byTitle.set(k, a);
    }
  }
  const uniqueAnchors = [...byTitle.values()];

  const packs = Array.from({ length: AGENT_SCORER_COUNT }, (_, shard) => ({
    shard,
    anchors: uniqueAnchors.map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      indie: !!b.indie,
      description: (b.description || "").slice(0, 2400),
      publisherName: b.publisher_name,
      receptionSummary: (b.reception_summary || "").slice(0, 800),
      subjects: subjectsOf(b.genres),
      kind: "calib" as const,
    })),
    books: [] as Array<{
      id: string;
      title: string;
      author: string;
      indie: boolean;
      description: string;
      publisherName: string | null;
      receptionSummary: string;
      subjects: string[];
      kind: "main";
    }>,
  }));

  for (const b of pending) {
    if (done.has(b.id)) continue;
    const shard = shardOfId(b.id);
    packs[shard].books.push({
      id: b.id,
      title: b.title,
      author: b.author,
      indie: !!b.indie,
      description: (b.description || "").slice(0, 2400),
      publisherName: b.publisher_name,
      receptionSummary: (b.reception_summary || "").slice(0, 800),
      subjects: subjectsOf(b.genres),
      kind: "main",
    });
  }

  const summary = packs.map((p) => ({
    shard: p.shard,
    main: p.books.length,
    anchors: p.anchors.length,
  }));

  for (const p of packs) {
    writeFileSync(
      agentInputFile(p.shard),
      JSON.stringify(
        {
          shard: p.shard,
          scorerCount: AGENT_SCORER_COUNT,
          rubricPath: "docs/scoring/AGENT_SCORING_RUBRIC.md",
          vibeIds: VIBE_IDS,
          vibeRubric: VIBE_RUBRIC,
          traits: TRAITS,
          genres: GENRE_TAXONOMY,
          translatedRule:
            "translated is a boolean flag, NEVER a genre. Do not use genre translated-fiction.",
          batchSize: 10,
          anchors: p.anchors,
          books: p.books,
        },
        null,
        2
      )
    );
  }

  writeFileSync(
    `${AGENT_SCORES_DIR}/prepare-summary.json`,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        skippedAlreadyAgentOrPilot: done.size,
        pendingUniverse: pending.length,
        perShard: summary,
        totalMainQueued: summary.reduce((s, x) => s + x.main, 0),
      },
      null,
      2
    )
  );
  console.log(JSON.stringify({ doneSkip: done.size, perShard: summary }, null, 2));
  closeDb();
}

main();
