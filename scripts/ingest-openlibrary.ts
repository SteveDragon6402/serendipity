/**
 * Enrich seeded books with Open Library metadata (covers, subjects, IDs).
 * Respects polite rate limits. Does not scrape publisher sites.
 */
import { eq } from "drizzle-orm";
import { getDb, closeDb } from "../src/lib/db/client";
import { books } from "../src/lib/db/schema";
import { searchOpenLibrary, fetchOpenLibraryWork } from "../src/lib/books/external";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const db = getDb();
  const rows = db.select().from(books).all();
  let updated = 0;

  for (const book of rows) {
    const q = `${book.title} ${book.author}`;
    try {
      const hits = await searchOpenLibrary(q, 3);
      const hit =
        hits.find(
          (h) =>
            h.title.toLowerCase().includes(book.title.split(":")[0].toLowerCase().slice(0, 24)) ||
            book.title.toLowerCase().includes(h.title.toLowerCase().slice(0, 24))
        ) || hits[0];
      if (!hit) {
        await sleep(400);
        continue;
      }

      let description = book.description;
      let genres = book.genres;
      if (hit.openLibraryId) {
        const work = await fetchOpenLibraryWork(hit.openLibraryId);
        if (!description && work.description) {
          // Store a short truncated public OL description pointer-style paraphrase note
          description = work.description.slice(0, 600);
        }
        if (work.subjects?.length) {
          const existing = JSON.parse(book.genres || "[]") as string[];
          const merged = Array.from(
            new Set([...existing, ...work.subjects.slice(0, 6)].map(String))
          ).slice(0, 12);
          genres = JSON.stringify(merged);
        }
      }

      db.update(books)
        .set({
          openLibraryId: hit.openLibraryId || book.openLibraryId,
          coverUrl: book.coverUrl || hit.coverUrl || null,
          isbn13: book.isbn13 || hit.isbn13 || null,
          isbn10: book.isbn10 || hit.isbn10 || null,
          description,
          genres,
          updatedAt: new Date(),
        })
        .where(eq(books.id, book.id))
        .run();
      updated++;
      console.log(`enriched: ${book.title}`);
    } catch (err) {
      console.warn(`skip ${book.title}:`, (err as Error).message);
    }
    await sleep(500);
  }

  console.log(`Open Library enrichment updated ${updated}/${rows.length} books`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
