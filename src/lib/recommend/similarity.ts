import { TRAITS } from "@/lib/taxonomy/traits";
import {
  vibeSimilarity,
  vibeDistance,
  type VibeVector,
} from "@/lib/taxonomy/vibes";
import {
  isGenreId,
  sameGenreFamily as genresInSameFamily,
  type GenreId,
} from "@/lib/taxonomy/genres";
import { isNonBookSku } from "@/lib/recommend/nonbook";

/**
 * Trait similarity: IDF-weighted Jaccard.
 * weight(t) = log(1 + N / df(t))
 * sim = Σ w(t∈A∩B) / Σ w(t∈A∪B)
 */
export type DocFreq = Map<string, number>;

export function buildDocFreq(traitLists: string[][]): DocFreq {
  const df: DocFreq = new Map();
  for (const traits of traitLists) {
    for (const t of new Set(traits)) {
      df.set(t, (df.get(t) || 0) + 1);
    }
  }
  return df;
}

export function idfWeight(trait: string, df: DocFreq, nDocs: number): number {
  const f = df.get(trait) || 1;
  return Math.log(1 + nDocs / Math.max(1, f));
}

export function traitSimilarity(
  a: string[],
  b: string[],
  df: DocFreq,
  nDocs: number
): number {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 0;
  const union = new Set([...A, ...B]);
  let interW = 0;
  let unionW = 0;
  for (const t of union) {
    const w = idfWeight(t, df, nDocs);
    unionW += w;
    if (A.has(t) && B.has(t)) interW += w;
  }
  if (unionW === 0) return 0;
  return interW / unionW;
}

export function sameGenreFamily(
  genreA: string,
  subA: string,
  genreB: string,
  subB: string
): { sameGenre: boolean; sameSubgenre: boolean } {
  return {
    sameGenre: genreA === genreB && !!genreA,
    sameSubgenre: genreA === genreB && subA === subB,
  };
}

export interface ScoredBookRef {
  id: string;
  title: string;
  author: string;
  genre: GenreId | string;
  subgenre: string;
  vibes: VibeVector;
  traits: string[];
  indie: boolean;
  themeKey?: string | null;
  coverUrl?: string | null;
  publisherName?: string | null;
  publisherUrl?: string | null;
  isbn13?: string | null;
  description?: string | null;
}

export type BranchKind = "A" | "B" | "C";

export interface BranchPick {
  kind: BranchKind;
  book: ScoredBookRef;
  vibeSim: number;
  vibeDist: number;
  traitSim: number;
  sameGenre: boolean;
  sameSubgenre: boolean;
  adjacentFamily: boolean;
  /** 0 = nearest centre line, 1 = mid, 2 = furthest out */
  radialRank: 0 | 1 | 2;
  reason: string;
  /** How far we relaxed constraints to fill this slot */
  relaxationLevel: number;
}

export interface PickBranchesResult {
  picks: BranchPick[];
  /** True if any branch needed relaxed thresholds */
  relaxed: boolean;
  relaxationLog: string[];
}

type Scored = {
  c: ScoredBookRef;
  vibeSim: number;
  vibeDist: number;
  traitSim: number;
  sameGenre: boolean;
  sameSubgenre: boolean;
  adjacentFamily: boolean;
};

/**
 * HARD RULE: always return exactly 3 distinct books (A, B, C).
 * Progressive relaxation rather than fewer results.
 *
 * A — same subgenre preferred, else same genre, else adjacent family → centre
 * B — same genre, different subgenre (nearby shelf) → mid
 * C — adjacent genre family (or wider) → outer
 *
 * Subgenre match is a strong ranking signal. Non-book SKUs are excluded upstream.
 */
/** Collapse catalogue dupes / ePub variants / translator-prefix noise. */
export function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/^tr\.\s*[^,]+,\s*/i, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function displayTitle(title: string): string {
  const cleaned = title.replace(/^tr\.\s*[^,]+,\s*/i, "").trim();
  return cleaned || title;
}

export function pickBranches(
  source: ScoredBookRef,
  candidates: ScoredBookRef[],
  excludeIds: Set<string>,
  df: DocFreq,
  nDocs: number
): PickBranchesResult {
  const excludedTitles = new Set<string>();
  excludedTitles.add(titleKey(source.title));
  for (const id of excludeIds) {
    const hit = candidates.find((c) => c.id === id);
    if (hit) excludedTitles.add(titleKey(hit.title));
  }

  const pool = candidates.filter((c) => {
    if (!c.indie) return false;
    if (c.id === source.id || excludeIds.has(c.id)) return false;
    if (isNonBookSku(c.title, c.author)) return false;
    const tk = titleKey(c.title);
    if (tk && excludedTitles.has(tk)) return false;
    return true;
  });

  const scored: Scored[] = pool.map((c) => {
    const vibeSim = vibeSimilarity(source.vibes, c.vibes);
    const vibeDist = vibeDistance(source.vibes, c.vibes);
    const traitSim = traitSimilarity(source.traits, c.traits, df, nDocs);
    const { sameGenre, sameSubgenre } = sameGenreFamily(
      source.genre,
      source.subgenre,
      c.genre,
      c.subgenre
    );
    const adjacentFamily =
      !sameGenre && genresInSameFamily(source.genre, c.genre);
    return {
      c,
      vibeSim,
      vibeDist,
      traitSim,
      sameGenre,
      sameSubgenre,
      adjacentFamily,
    };
  });

  const used = new Set<string>();
  const usedTitles = new Set<string>(excludedTitles);
  const relaxationLog: string[] = [];
  let relaxed = false;

  /** Subgenre match dominates; then genre; then adjacent family; then vibe. */
  const rankSort = (kind: BranchKind) => (a: Scored, b: Scored) => {
    if (kind === "A") {
      if (b.sameSubgenre !== a.sameSubgenre)
        return Number(b.sameSubgenre) - Number(a.sameSubgenre);
      if (b.sameGenre !== a.sameGenre)
        return Number(b.sameGenre) - Number(a.sameGenre);
      if (b.adjacentFamily !== a.adjacentFamily)
        return Number(b.adjacentFamily) - Number(a.adjacentFamily);
      // Strong subgenre signal already applied; vibe secondary
      return b.vibeSim * 0.7 + b.traitSim * 0.3 - (a.vibeSim * 0.7 + a.traitSim * 0.3);
    }
    if (kind === "B") {
      // Prefer same genre / different subgenre
      const score = (s: Scored) => {
        const shelf =
          s.sameGenre && !s.sameSubgenre
            ? 3
            : s.sameGenre
              ? 2
              : s.adjacentFamily
                ? 1
                : 0;
        return shelf * 10 + s.vibeSim * 0.55 + s.traitSim * 0.25;
      };
      return score(b) - score(a);
    }
    // C: adjacent family preferred, then other genres with vibe affinity
    const score = (s: Scored) => {
      const shelf = s.adjacentFamily ? 2 : s.sameGenre ? 0 : 1;
      return shelf * 8 + s.vibeSim * 0.7 - s.traitSim * 0.2;
    };
    return score(b) - score(a);
  };

  type Predicate = (s: Scored) => boolean;

  /** Progressive filters — index = relaxation level */
  const filtersA: Predicate[] = [
    (s) => s.sameSubgenre && s.vibeSim >= 0.5,
    (s) => s.sameSubgenre,
    (s) => s.sameGenre && s.vibeSim >= 0.45,
    (s) => s.sameGenre,
    (s) => s.adjacentFamily && s.vibeSim >= 0.4,
    (s) => s.adjacentFamily,
    (s) => s.vibeSim >= 0.55,
    () => true,
  ];

  const filtersB: Predicate[] = [
    (s) => s.sameGenre && !s.sameSubgenre && s.vibeSim >= 0.45,
    (s) => s.sameGenre && !s.sameSubgenre,
    (s) => s.sameGenre && s.vibeSim >= 0.4,
    (s) => s.adjacentFamily && s.vibeSim >= 0.4,
    (s) => s.adjacentFamily,
    (s) => !s.sameGenre && s.vibeSim >= 0.35,
    () => true,
  ];

  const filtersC: Predicate[] = [
    (s) => s.adjacentFamily && !s.sameGenre && s.vibeSim >= 0.4,
    (s) => s.adjacentFamily && !s.sameGenre,
    (s) => !s.sameGenre && s.vibeSim >= 0.45,
    (s) => !s.sameGenre && s.vibeSim >= 0.3,
    (s) => !s.sameGenre,
    () => true,
  ];

  const takeWithRelaxation = (
    kind: BranchKind,
    filters: Predicate[],
    radialRank: 0 | 1 | 2
  ): BranchPick => {
    for (let level = 0; level < filters.length; level++) {
      const hit = scored
        .filter(
          (s) =>
            !used.has(s.c.id) &&
            !usedTitles.has(titleKey(s.c.title)) &&
            filters[level](s)
        )
        .sort(rankSort(kind))[0];
      if (!hit) continue;
      used.add(hit.c.id);
      usedTitles.add(titleKey(hit.c.title));
      if (level > 0) {
        relaxed = true;
        const msg = `Branch ${kind} relaxed to level ${level} for source=${source.id} picked=${hit.c.id}`;
        relaxationLog.push(msg);
        console.info(`[branch-relax] ${msg}`);
      }
      const closeness =
        kind === "A" ? "Closest in feel" : kind === "B" ? "A lateral step" : "A wider turn";
      const genreNote = hit.sameSubgenre
        ? "same subgenre"
        : hit.sameGenre
          ? "same genre, nearby shelf"
          : hit.adjacentFamily
            ? "adjacent genre family"
            : `${hit.c.genre.replace(/-/g, " ")}`;
      const reason =
        level === 0
          ? `${closeness} — ${genreNote}, vibe affinity ${Math.round(hit.vibeSim * 100)}%.`
          : `${closeness} — ${genreNote}; matched with a wider net.`;
      return {
        kind,
        book: hit.c,
        vibeSim: hit.vibeSim,
        vibeDist: hit.vibeDist,
        traitSim: hit.traitSim,
        sameGenre: hit.sameGenre,
        sameSubgenre: hit.sameSubgenre,
        adjacentFamily: hit.adjacentFamily,
        radialRank,
        reason,
        relaxationLevel: level,
      };
    }

    // Absolute last resort: any unused indie candidate (should be unreachable if catalogue > 3)
    const any = scored
      .filter((s) => !used.has(s.c.id) && !usedTitles.has(titleKey(s.c.title)))
      .sort(rankSort(kind))[0];
    if (!any) {
      throw new Error(
        `Cannot fill branch ${kind}: fewer than 3 available indie candidates after exclusions`
      );
    }
    used.add(any.c.id);
    usedTitles.add(titleKey(any.c.title));
    relaxed = true;
    const msg = `Branch ${kind} emergency fill source=${source.id} picked=${any.c.id}`;
    relaxationLog.push(msg);
    console.warn(`[branch-relax] ${msg}`);
    return {
      kind,
      book: any.c,
      vibeSim: any.vibeSim,
      vibeDist: any.vibeDist,
      traitSim: any.traitSim,
      sameGenre: any.sameGenre,
      sameSubgenre: any.sameSubgenre,
      adjacentFamily: any.adjacentFamily,
      radialRank,
      reason: `Branch ${kind} · emergency fill · vibe ${any.vibeSim.toFixed(3)}`,
      relaxationLevel: 99,
    };
  };

  if (pool.length < 3) {
    throw new Error(
      `Need at least 3 indie candidates to expand; have ${pool.length} after exclusions`
    );
  }

  const A = takeWithRelaxation("A", filtersA, 0);
  const B = takeWithRelaxation("B", filtersB, 1);
  const C = takeWithRelaxation("C", filtersC, 2);

  const picks = [A, B, C];
  // Final hard asserts
  if (picks.length !== 3) throw new Error("Invariant: expected 3 picks");
  const ids = new Set(picks.map((p) => p.book.id));
  if (ids.size !== 3) throw new Error("Invariant: 3 picks must be distinct");
  if (ids.has(source.id)) throw new Error("Invariant: source repeated");

  return { picks, relaxed, relaxationLog };
}

// silence unused import if tree-shaken
void isGenreId;
void TRAITS;
