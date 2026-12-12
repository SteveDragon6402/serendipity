import { findBooksByQuery, getBookById, recommendIndieForBook, buyLinks } from "@/lib/recommend/engine";
import { lookupExternalBook } from "@/lib/books/external";
import { enrichBookWithLlm, enrichBookHeuristic } from "@/lib/llm";
import { persistEnrichment } from "@/lib/books/persist";
import { getVibesForBook } from "@/lib/recommend/engine";
import { parseJsonArray, topVibes } from "@/lib/recommend/scoring";
import { isThemeId } from "@/lib/themes/definitions";

function serializeBook(book: Awaited<ReturnType<typeof getBookById>>) {
  if (!book) return null;
  return {
    ...book,
    genres: parseJsonArray(book.genres),
    themes: parseJsonArray(book.themes),
    buy: buyLinks(book),
  };
}

export async function resolveQueryToRecommendations(query: string) {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Empty query");

  const matches = await findBooksByQuery(trimmed, 5);
  let source = matches[0] || null;
  let usedLlm = false;
  let created = false;

  if (!source) {
    const external = await lookupExternalBook(trimmed);
    if (!external) {
      throw new Error(
        `Could not find “${trimmed}” in the local library or Open Library / Google Books.`
      );
    }

    let enrichment;
    try {
      enrichment = await enrichBookWithLlm({
        title: external.title,
        author: external.author,
        description: external.description,
        genres: external.genres,
        year: external.year,
      });
      usedLlm = true;
    } catch (err) {
      console.warn("LLM enrichment failed, using heuristic:", err);
      enrichment = enrichBookHeuristic({
        title: external.title,
        author: external.author,
        description: external.description,
        genres: external.genres,
        year: external.year,
      });
    }

    source = persistEnrichment(enrichment, {
      isbn13: external.isbn13,
      isbn10: external.isbn10,
      coverUrl: external.coverUrl,
      openLibraryId: external.openLibraryId,
      googleBooksId: external.googleBooksId,
      publisherName: external.publisherName,
      indie: false,
      source: usedLlm ? "llm-lookup" : "heuristic-lookup",
    });
    created = true;
  }

  const result = await recommendIndieForBook(source, 3);
  const sourceVibes = result.sourceVibes;

  return {
    query: trimmed,
    created,
    usedLlm,
    source: {
      ...serializeBook(result.source),
      vibes: sourceVibes,
      topVibes: topVibes(sourceVibes, 4),
      themeKey: result.themeKey,
    },
    themeKey: result.themeKey,
    recommendations: result.recommendations.map((r) => ({
      ...serializeBook(r.book),
      score: Number(r.score.toFixed(4)),
      reason: r.reason,
      sharedVibes: r.sharedVibes,
      sharedGenres: r.sharedGenres,
      vibes: r.vibes,
      topVibes: topVibes(r.vibes, 4),
      themeKey: r.themeKey,
    })),
  };
}

export async function getBookDeep(id: string) {
  const book = await getBookById(id);
  if (!book) return null;
  const vibes = await getVibesForBook(id);
  const recs = await recommendIndieForBook(book, 3);
  const themeKey = isThemeId(book.themeKey) ? book.themeKey : recs.themeKey;

  return {
    book: {
      ...serializeBook(book),
      vibes,
      topVibes: topVibes(vibes, 5),
      themeKey,
    },
    themeKey,
    related: recs.recommendations.map((r) => ({
      ...serializeBook(r.book),
      score: Number(r.score.toFixed(4)),
      reason: r.reason,
      sharedVibes: r.sharedVibes,
      themeKey: r.themeKey,
      topVibes: topVibes(r.vibes, 4),
    })),
  };
}
