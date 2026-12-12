import { NextRequest, NextResponse } from "next/server";
import { findByTitleAuthor, expandTreeNode, loadScoredBook } from "@/lib/books/tree";
import { lookupExternalBook } from "@/lib/books/external";
import { enrichBookWithLlm, enrichBookHeuristic } from "@/lib/llm";
import { upsertScoredBook } from "@/lib/books/persist";
import { scoreWithRubric } from "@/lib/scoring/rubric";
import { VIBE_IDS, clampVibe, emptyVibeVector } from "@/lib/taxonomy/vibes";
import { isValidGenrePair } from "@/lib/taxonomy/genres";
import { invalidateIndieCache } from "@/lib/books/tree";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { query?: string };
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    let matches = findByTitleAuthor(query);
    let exact = matches.find(
      (m) => m.title.toLowerCase() === query.toLowerCase()
    );
    let sourceId = exact?.id || matches[0]?.id;
    let created = false;
    let usedLlm = false;
    let fromPreScored = !!sourceId;

    if (!sourceId) {
      // LLM / external fallback for books in neither indie nor mainstream set
      const external = await lookupExternalBook(query);
      if (!external) {
        return NextResponse.json(
          { error: `Could not find “${query}” locally or via Open Library / Google Books.` },
          { status: 404 }
        );
      }

      let genre = "literary-fiction";
      let subgenre = "domestic";
      let vibes = emptyVibeVector(50);
      let traits: string[] = [];
      let themeKey = "celestial";
      let description = external.description || "";

      try {
        const enrichment = await enrichBookWithLlm({
          title: external.title,
          author: external.author,
          description: external.description,
          genres: external.genres,
          year: external.year,
        });
        usedLlm = true;
        // Map legacy enrichment into v2 as best-effort, then overlay rubric
        const rubric = scoreWithRubric({
          title: enrichment.title,
          author: enrichment.author,
          description: enrichment.description || external.description,
          subjects: enrichment.genres,
        });
        genre = rubric.genre;
        subgenre = rubric.subgenre;
        vibes = rubric.vibes;
        traits = rubric.traits;
        themeKey = enrichment.themeKey || rubric.themeKey;
        description = enrichment.description || description;
      } catch {
        const rubric = scoreWithRubric({
          title: external.title,
          author: external.author,
          description: external.description,
          subjects: external.genres,
        });
        genre = rubric.genre;
        subgenre = rubric.subgenre;
        vibes = rubric.vibes;
        traits = rubric.traits;
        themeKey = rubric.themeKey;
      }

      if (!isValidGenrePair(genre, subgenre)) {
        const r = scoreWithRubric({ title: external.title, author: external.author });
        genre = r.genre;
        subgenre = r.subgenre;
      }

      for (const id of VIBE_IDS) vibes[id] = clampVibe(vibes[id]);

      const saved = upsertScoredBook({
        title: external.title,
        author: external.author,
        isbn13: external.isbn13,
        isbn10: external.isbn10,
        description,
        coverUrl: external.coverUrl,
        openLibraryId: external.openLibraryId,
        googleBooksId: external.googleBooksId,
        year: external.year,
        publisherName: external.publisherName,
        indie: false,
        source: usedLlm ? "llm-lookup" : "heuristic-lookup",
        genre,
        subgenre,
        traits,
        vibes,
        themeKey,
        scoringMethod: usedLlm ? "hybrid" : "rubric",
        fullyScored: true,
      });
      sourceId = saved.id;
      created = true;
      fromPreScored = false;
      invalidateIndieCache();
    }

    const source = loadScoredBook(sourceId!);
    if (!source) {
      return NextResponse.json({ error: "Failed to load source book" }, { status: 500 });
    }

    // First expansion: always exactly 3 branches
    const expansion = expandTreeNode(sourceId!, []);
    if (expansion.branches.length !== 3) {
      return NextResponse.json(
        { error: "Invariant failed: expected 3 branches" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      query,
      created,
      usedLlm,
      fromPreScored,
      root: source,
      themeKey: expansion.themeKey,
      relaxed: expansion.relaxed,
      relaxationLog: expansion.relaxationLog,
      branches: expansion.branches,
      suggestions: matches.slice(0, 6),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Place failed" },
      { status: 500 }
    );
  }
}
