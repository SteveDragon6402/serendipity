/**
 * Recommendation baseline harness (Phase A / Phase B comparison).
 *
 * Runs expandTreeNode for a fixed set of diverse inputs and reports:
 * - resolved title / stored genre+subgenre / confidence
 * - A/B/C picks with genre match flags
 * - genre-match rate, subgenre-match rate (branch A + all branches)
 * - repeat frequency of any single indie title across the run
 *
 * Usage:
 *   npx tsx scripts/rec-baseline.ts
 *   npx tsx scripts/rec-baseline.ts --json > /tmp/rec-baseline.json
 *
 * Does not mutate scores or taxonomy. Requires `npm run setup` first.
 */
import { getSqlite, closeDb } from "../src/lib/db/client";
import {
  expandTreeNode,
  findByTitleAuthor,
  invalidateIndieCache,
  loadScoredBook,
} from "../src/lib/books/tree";

export type BaselineCase = {
  query: string;
  /** Expected primary genre for genre-match scoring (human intent). */
  expectGenre: string;
  /** Expected subgenre when taxonomy supports it (may be aspirational vs live tree). */
  expectSubgenre: string;
  notes?: string;
};

/** Fixed ≥15 diverse inputs for before/after comparison. */
export const BASELINE_CASES: BaselineCase[] = [
  {
    query: "The Way of Kings",
    expectGenre: "fantasy",
    expectSubgenre: "epic",
    notes: "Aryan repro: epic fantasy must not land in literary-fiction",
  },
  {
    query: "Dune",
    expectGenre: "science-fiction",
    expectSubgenre: "space-opera",
  },
  {
    query: "The Left Hand of Darkness",
    expectGenre: "science-fiction",
    expectSubgenre: "social-sf",
  },
  {
    query: "Project Hail Mary",
    expectGenre: "science-fiction",
    expectSubgenre: "hard-sf",
  },
  {
    query: "Gone Girl",
    expectGenre: "crime",
    expectSubgenre: "psychological-thriller",
  },
  {
    query: "The Secret History",
    expectGenre: "literary-fiction",
    expectSubgenre: "campus",
  },
  {
    query: "Normal People",
    expectGenre: "literary-fiction",
    expectSubgenre: "domestic",
  },
  {
    query: "Pride and Prejudice",
    expectGenre: "romance",
    expectSubgenre: "historical-romance",
  },
  {
    query: "Beloved",
    expectGenre: "literary-fiction",
    expectSubgenre: "historical-literary",
  },
  {
    query: "The Shining",
    expectGenre: "horror-weird",
    expectSubgenre: "psychological-horror",
    notes: "Must resolve to King, not The Shining Pyramid",
  },
  {
    query: "Circe",
    expectGenre: "fantasy",
    expectSubgenre: "mythic-retelling",
  },
  {
    query: "Educated",
    expectGenre: "memoir",
    expectSubgenre: "coming-of-age-memoir",
  },
  {
    query: "Never Let Me Go",
    expectGenre: "science-fiction",
    expectSubgenre: "literary-sf",
  },
  {
    query: "The Road",
    expectGenre: "science-fiction",
    expectSubgenre: "dystopian",
  },
  {
    query: "Klara and the Sun",
    expectGenre: "science-fiction",
    expectSubgenre: "literary-sf",
  },
  {
    query: "Milk and Honey",
    expectGenre: "poetry",
    expectSubgenre: "lyric",
  },
  {
    query: "Drive Your Plow Over the Bones of the Dead",
    expectGenre: "crime",
    expectSubgenre: "eco-noir",
    notes: "Translated fiction + crime",
  },
  {
    query: "Frankenstein",
    expectGenre: "horror-weird",
    expectSubgenre: "gothic",
  },
];

type CaseResult = {
  query: string;
  expectGenre: string;
  expectSubgenre: string;
  resolved: boolean;
  exactTitleMatch: boolean;
  source?: {
    id: string;
    title: string;
    author: string;
    genre: string;
    subgenre: string;
    confidence: number;
    descriptionChars: number;
    scoringMethod: string | null;
  };
  sourceGenreMatchesExpect: boolean;
  sourceSubgenreMatchesExpect: boolean;
  branches?: Array<{
    kind: string;
    title: string;
    author: string;
    genre: string;
    subgenre: string;
    sameGenre: boolean;
    sameSubgenre: boolean;
    genreMatchesExpect: boolean;
    subgenreMatchesExpect: boolean;
    vibeSim: number;
    relaxationLevel: number;
  }>;
  branchAGenreMatch: boolean;
  branchASubgenreMatch: boolean;
  anyBranchGenreMatchExpect: boolean;
  relaxed: boolean;
  error?: string;
};

function resolve(query: string) {
  const matches = findByTitleAuthor(query);
  const exact = matches.find(
    (m) => m.title.toLowerCase() === query.toLowerCase()
  );
  return { match: exact || matches[0] || null, exact: !!exact, matches };
}

function runBaseline(): {
  generatedAt: string;
  caseCount: number;
  results: CaseResult[];
  summary: Record<string, number | string>;
  repeatTitles: Array<{ title: string; count: number }>;
} {
  invalidateIndieCache();
  const sqlite = getSqlite();
  const results: CaseResult[] = [];
  const titleCounts = new Map<string, number>();

  for (const c of BASELINE_CASES) {
    const { match, exact } = resolve(c.query);
    if (!match) {
      results.push({
        query: c.query,
        expectGenre: c.expectGenre,
        expectSubgenre: c.expectSubgenre,
        resolved: false,
        exactTitleMatch: false,
        sourceGenreMatchesExpect: false,
        sourceSubgenreMatchesExpect: false,
        branchAGenreMatch: false,
        branchASubgenreMatch: false,
        anyBranchGenreMatchExpect: false,
        relaxed: false,
        error: "not found in local catalogue",
      });
      continue;
    }

    const meta = sqlite
      .prepare(
        `SELECT score_confidence as confidence, scoring_method as scoringMethod,
                COALESCE(length(description),0) as descriptionChars
         FROM books WHERE id = ?`
      )
      .get(match.id) as {
      confidence: number;
      scoringMethod: string | null;
      descriptionChars: number;
    };

    const source = loadScoredBook(match.id)!;
    const sourceGenreMatchesExpect = source.genre === c.expectGenre;
    const sourceSubgenreMatchesExpect = source.subgenre === c.expectSubgenre;

    try {
      const ex = expandTreeNode(match.id, []);
      const branches = ex.branches.map((b) => {
        const key = b.book.title.toLowerCase();
        titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
        return {
          kind: b.kind,
          title: b.book.title,
          author: b.book.author,
          genre: b.book.genre,
          subgenre: b.book.subgenre,
          sameGenre: b.sameGenre,
          sameSubgenre: b.sameSubgenre,
          genreMatchesExpect: b.book.genre === c.expectGenre,
          subgenreMatchesExpect: b.book.subgenre === c.expectSubgenre,
          vibeSim: Number(b.vibeSim.toFixed(4)),
          relaxationLevel: b.relaxationLevel,
        };
      });
      const a = branches.find((b) => b.kind === "A")!;
      results.push({
        query: c.query,
        expectGenre: c.expectGenre,
        expectSubgenre: c.expectSubgenre,
        resolved: true,
        exactTitleMatch: exact,
        source: {
          id: source.id,
          title: source.title,
          author: source.author,
          genre: source.genre,
          subgenre: source.subgenre,
          confidence: meta.confidence,
          descriptionChars: meta.descriptionChars,
          scoringMethod: meta.scoringMethod,
        },
        sourceGenreMatchesExpect,
        sourceSubgenreMatchesExpect,
        branches,
        branchAGenreMatch: a.genreMatchesExpect,
        branchASubgenreMatch: a.subgenreMatchesExpect,
        anyBranchGenreMatchExpect: branches.some((b) => b.genreMatchesExpect),
        relaxed: ex.relaxed,
      });
    } catch (err) {
      results.push({
        query: c.query,
        expectGenre: c.expectGenre,
        expectSubgenre: c.expectSubgenre,
        resolved: true,
        exactTitleMatch: exact,
        source: {
          id: source.id,
          title: source.title,
          author: source.author,
          genre: source.genre,
          subgenre: source.subgenre,
          confidence: meta.confidence,
          descriptionChars: meta.descriptionChars,
          scoringMethod: meta.scoringMethod,
        },
        sourceGenreMatchesExpect,
        sourceSubgenreMatchesExpect,
        branchAGenreMatch: false,
        branchASubgenreMatch: false,
        anyBranchGenreMatchExpect: false,
        relaxed: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const resolved = results.filter((r) => r.resolved && !r.error);
  const n = resolved.length || 1;
  const repeatTitles = [...titleCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count);

  const summary = {
    caseCount: BASELINE_CASES.length,
    resolvedCount: resolved.length,
    missingCount: results.filter((r) => !r.resolved).length,
    exactTitleMatchRate: round(
      results.filter((r) => r.exactTitleMatch).length / BASELINE_CASES.length
    ),
    sourceGenreMatchRate: round(
      resolved.filter((r) => r.sourceGenreMatchesExpect).length / n
    ),
    sourceSubgenreMatchRate: round(
      resolved.filter((r) => r.sourceSubgenreMatchesExpect).length / n
    ),
    branchAGenreMatchRate: round(
      resolved.filter((r) => r.branchAGenreMatch).length / n
    ),
    branchASubgenreMatchRate: round(
      resolved.filter((r) => r.branchASubgenreMatch).length / n
    ),
    anyBranchExpectGenreRate: round(
      resolved.filter((r) => r.anyBranchGenreMatchExpect).length / n
    ),
    /** Live engine: branch A sameGenre as *stored* source genre */
    branchASameStoredGenreRate: round(
      resolved.filter((r) => r.branches?.[0]?.sameGenre).length / n
    ),
    branchASameStoredSubgenreRate: round(
      resolved.filter((r) => r.branches?.[0]?.sameSubgenre).length / n
    ),
    uniqueRepeatTitles: repeatTitles.length,
    maxRepeatCount: repeatTitles[0]?.count ?? 0,
    topRepeatTitle: repeatTitles[0]?.title ?? "",
  };

  return {
    generatedAt: new Date().toISOString(),
    caseCount: BASELINE_CASES.length,
    results,
    summary,
    repeatTitles,
  };
}

function round(n: number) {
  return Math.round(n * 1000) / 1000;
}

function printHuman(report: ReturnType<typeof runBaseline>) {
  console.log(`# Rec baseline  ${report.generatedAt}`);
  console.log(`Cases: ${report.caseCount}\n`);
  console.log("## Summary");
  for (const [k, v] of Object.entries(report.summary)) {
    console.log(`- ${k}: ${v}`);
  }
  console.log("\n## Repeats (title appears in >1 expansion)");
  if (!report.repeatTitles.length) console.log("(none)");
  for (const r of report.repeatTitles.slice(0, 20)) {
    console.log(`- ${r.count}×  ${r.title}`);
  }
  console.log("\n## Per input");
  for (const r of report.results) {
    console.log(`\n### ${r.query}`);
    if (!r.resolved) {
      console.log(`  MISSING — ${r.error}`);
      continue;
    }
    const s = r.source!;
    console.log(
      `  source: ${s.title} · ${s.author} · ${s.genre}/${s.subgenre} · conf=${s.confidence} · dlen=${s.descriptionChars} · method=${s.scoringMethod}`
    );
    console.log(
      `  expect: ${r.expectGenre}/${r.expectSubgenre} · sourceMatch genre=${r.sourceGenreMatchesExpect} sub=${r.sourceSubgenreMatchesExpect} · exactTitle=${r.exactTitleMatch}`
    );
    if (r.error) {
      console.log(`  ERROR: ${r.error}`);
      continue;
    }
    for (const b of r.branches || []) {
      console.log(
        `  ${b.kind}: ${b.title} · ${b.author} · ${b.genre}/${b.subgenre} · sameG=${b.sameGenre} sameSub=${b.sameSubgenre} · expectG=${b.genreMatchesExpect} · vibe=${b.vibeSim} · relax=${b.relaxationLevel}`
      );
    }
  }
}

const asJson = process.argv.includes("--json");
// Silence branch-relax console noise so --json stays parseable
const _info = console.info;
const _warn = console.warn;
if (asJson) {
  console.info = () => {};
  console.warn = () => {};
}
const report = runBaseline();
console.info = _info;
console.warn = _warn;
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printHuman(report);
}
closeDb();
