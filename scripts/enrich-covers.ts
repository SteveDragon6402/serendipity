/**
 * Enrich cover URLs via Open Library search (title + author).
 * Only writes a cover when OL returns a cover_i. Polite rate limit.
 */
import { eq } from "drizzle-orm";
import { getDb, closeDb } from "../src/lib/db/client";
import { books } from "../src/lib/db/schema";
import { searchOpenLibrary } from "../src/lib/books/external";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const db = getDb();
  const rows = db.select().from(books).all();
  let updated = 0;

  for (const book of rows) {
    try {
      const hits = await searchOpenLibrary(`${book.title} ${book.author}`, 3);
      const hit = hits.find((h) => h.coverUrl) || hits[0];
      if (hit?.coverUrl) {
        db.update(books)
          .set({
            coverUrl: hit.coverUrl,
            openLibraryId: hit.openLibraryId || book.openLibraryId,
            updatedAt: new Date(),
          })
          .where(eq(books.id, book.id))
          .run();
        updated++;
        console.log(`cover: ${book.title}`);
      }
    } catch (err) {
      console.warn(`skip ${book.title}:`, (err as Error).message);
    }
    await sleep(350);
  }

  console.log(`Updated covers for ${updated}/${rows.length} books`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
