/**
 * Pull real blurbs for thin-text books from Open Library works + Google Books.
 * Resumable: only updates rows with short/missing descriptions.
 *
 *   npx tsx scripts/enrich-descriptions.ts --limit=500 --priority=must,indie
 */
import { getSqlite, closeDb } from "../src/lib/db/client";
import { migrate } from "./migrate";
import {
  fetchOpenLibraryWork,
  searchGoogleBooks,
  searchOpenLibrary,
} from "../src/lib/books/external";
import { MIN_TEXT_CHARS } from "../src/lib/scoring/rubric";

const MUST = [
  "Normal People",
  "The Secret History",
  "A Little Life",
  "Project Hail Mary",
  "Pride and Prejudice",
  "The Great Gatsby",
  "The Road",
  "Conversations with Friends",
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseArgs() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const priorityArg = process.argv.find((a) => a.startsWith("--priority="));
  return {
    limit: limitArg ? Number(limitArg.split("=")[1]) : 300,
    priority: (priorityArg?.split("=")[1] || "must,indie").split(","),
  };
}

async function blurbFor(title: string, author: string): Promise<{
  description?: string;
  subjects?: string[];
  coverUrl?: string;
}> {
  const q = `${title} ${author}`.trim();
  try {
    const ol = await searchOpenLibrary(q, 3);
    for (const hit of ol) {
      if (!hit.openLibraryId) continue;
      const work = await fetchOpenLibraryWork(hit.openLibraryId);
      if (work.description && work.description.length >= MIN_TEXT_CHARS) {
        return {
          description: work.description.slice(0, 5000),
          subjects: work.subjects || hit.genres,
          coverUrl: hit.coverUrl,
        };
      }
    }
  } catch {
    /* try google */
  }
  try {
    const gb = await searchGoogleBooks(q, 3);
    const hit = gb.find((h) => (h.description || "").length >= MIN_TEXT_CHARS);
    if (hit?.description) {
      return {
        description: hit.description.slice(0, 5000),
        subjects: hit.genres,
        coverUrl: hit.coverUrl,
      };
    }
  } catch {
    /* empty */
  }
  return {};
}

async function main() {
  migrate();
  const { limit, priority } = parseArgs();
  const sqlite = getSqlite();

  const rows = sqlite
    .prepare(
      `SELECT id, title, author, description, indie, genres, cover_url
       FROM books
       WHERE description IS NULL OR length(description) < ?
       ORDER BY
         CASE WHEN lower(title) IN (${MUST.map(() => "lower(?)").join(",")}) THEN 0
              WHEN indie=1 THEN 1 ELSE 2 END,
         title
       LIMIT ?`
    )
    .all(
      MIN_TEXT_CHARS,
      ...MUST.map((t) => t.toLowerCase()),
      limit * 3
    ) as Array<{
    id: string;
    title: string;
    author: string;
    description: string | null;
    indie: number;
    genres: string;
    cover_url: string | null;
  }>;

  const queue = rows
    .filter((r) => {
      if (MUST.some((t) => t.toLowerCase() === r.title.toLowerCase()))
        return priority.includes("must");
      if (r.indie === 1) return priority.includes("indie");
      return priority.includes("mainstream");
    })
    .slice(0, limit);

  console.log(`Enriching ${queue.length} thin-text books…`);
  let ok = 0;
  for (let i = 0; i < queue.length; i++) {
    const r = queue[i];
    const got = await blurbFor(r.title, r.author);
    if (got.description && got.description.length >= MIN_TEXT_CHARS) {
      let genres = r.genres;
      if (got.subjects?.length) {
        try {
          const existing = JSON.parse(r.genres || "[]");
          genres = JSON.stringify([
            ...new Set([...(Array.isArray(existing) ? existing : []), ...got.subjects.slice(0, 12)]),
          ]);
        } catch {
          genres = JSON.stringify(got.subjects.slice(0, 12));
        }
      }
      sqlite
        .prepare(
          `UPDATE books SET description=?, genres=?, cover_url=COALESCE(cover_url, ?) WHERE id=?`
        )
        .run(got.description, genres, got.coverUrl || null, r.id);
      ok++;
      console.log(
        `[${i + 1}/${queue.length}] +${got.description.length}c ${r.title.slice(0, 50)}`
      );
    } else {
      console.log(`[${i + 1}/${queue.length}] no blurb ${r.title.slice(0, 50)}`);
    }
    await sleep(250);
  }
  console.log(`Enriched ${ok}/${queue.length}`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
