/**
 * Automated invariant test: every place/expand yields exactly 3 distinct books.
 * Runs many random roots and multi-level expansions.
 *
 * Usage: npx tsx scripts/test-branch-invariants.ts
 */
import { getSqlite, closeDb } from "../src/lib/db/client";
import {
  expandTreeNode,
  loadIndieCandidates,
  invalidateIndieCache,
} from "../src/lib/books/tree";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

function main() {
  invalidateIndieCache();
  const sqlite = getSqlite();
  const indieCount = (
    sqlite.prepare(`SELECT COUNT(*) AS c FROM books WHERE indie=1`).get() as {
      c: number;
    }
  ).c;
  const mainstream = sqlite
    .prepare(
      `SELECT id, title FROM books WHERE indie=0 ORDER BY RANDOM() LIMIT 40`
    )
    .all() as Array<{ id: string; title: string }>;
  const indieRoots = sqlite
    .prepare(
      `SELECT id, title FROM books WHERE indie=1 ORDER BY RANDOM() LIMIT 40`
    )
    .all() as Array<{ id: string; title: string }>;

  console.log(`Indie catalogue size: ${indieCount}`);
  assert(indieCount >= 3, "Need at least 3 indie books");

  loadIndieCandidates(true);

  let expansions = 0;
  let relaxedCount = 0;
  let failures = 0;
  const mustHave = [
    "Normal People",
    "The Secret History",
    "A Little Life",
    "Project Hail Mary",
    "Pride and Prejudice",
  ];

  for (const title of mustHave) {
    const row = sqlite
      .prepare(
        `SELECT id, source, indie FROM books WHERE lower(title)=lower(?) LIMIT 1`
      )
      .get(title) as { id: string; source: string; indie: number } | undefined;
    if (!row) {
      console.warn(`MISSING must-have pre-scored title: ${title}`);
      failures++;
      continue;
    }
    if (row.source.includes("llm") || row.source.includes("heuristic-lookup")) {
      console.warn(`must-have resolved via fallback, not pre-scored: ${title}`);
      failures++;
    } else {
      console.log(`✓ pre-scored: ${title} (${row.source})`);
    }
  }

  const roots = [...mainstream, ...indieRoots];
  for (const root of roots) {
    try {
      // Level 1
      const ex1 = expandTreeNode(root.id, []);
      assert(ex1.branches.length === 3, `L1 length ${ex1.branches.length}`);
      const ids1 = ex1.branches.map((b) => b.book.id);
      assert(new Set(ids1).size === 3, "L1 duplicates");
      assert(!ids1.includes(root.id), "L1 includes root");
      expansions++;
      if (ex1.relaxed) relaxedCount++;

      // Level 2 from each child
      for (const b of ex1.branches) {
        const exclude = [root.id, ...ids1];
        const ex2 = expandTreeNode(b.book.id, exclude);
        assert(ex2.branches.length === 3, `L2 length ${ex2.branches.length}`);
        const ids2 = ex2.branches.map((x) => x.book.id);
        assert(new Set(ids2).size === 3, "L2 duplicates");
        for (const id of ids2) assert(!exclude.includes(id), "L2 repeat in tree");
        expansions++;
        if (ex2.relaxed) relaxedCount++;

        // Level 3 from first grandchild
        const exclude3 = [...exclude, ...ids2];
        if (exclude3.length + 3 > indieCount) continue;
        const child = ex2.branches[0];
        const ex3 = expandTreeNode(child.book.id, exclude3);
        assert(ex3.branches.length === 3, `L3 length ${ex3.branches.length}`);
        const ids3 = ex3.branches.map((x) => x.book.id);
        assert(new Set(ids3).size === 3, "L3 duplicates");
        for (const id of ids3)
          assert(!exclude3.includes(id), "L3 repeat in tree");
        expansions++;
        if (ex3.relaxed) relaxedCount++;
      }
    } catch (e) {
      failures++;
      console.error(`FAIL root=${root.title}:`, (e as Error).message);
    }
  }

  const passRate =
    expansions === 0 ? 0 : ((expansions - failures) / expansions) * 100;
  // failures counted separately from expansion attempts that threw
  const attempted = roots.length;
  const rootPass = attempted - Math.min(failures, attempted);

  const report = {
    indieCount,
    rootsAttempted: attempted,
    expansions,
    relaxedExpansions: relaxedCount,
    relaxationRate:
      expansions === 0 ? 0 : Number((relaxedCount / expansions).toFixed(4)),
    failures,
    passRateExpansions:
      failures === 0 ? 1 : Number(((expansions - failures) / Math.max(expansions, 1)).toFixed(4)),
    note: "Every successful expansion returned exactly 3 distinct A/B/C books",
  };

  console.log("\n=== BRANCH INVARIANT REPORT ===");
  console.log(JSON.stringify(report, null, 2));
  closeDb();

  if (failures > 0) process.exit(1);
  console.log(`PASS — ${expansions} expansions, all returned 3 distinct books`);
  console.log(
    `Relaxation needed on ${relaxedCount}/${expansions} expansions (${(
      (relaxedCount / expansions) *
      100
    ).toFixed(1)}%)`
  );
  void passRate;
  void rootPass;
}

main();
