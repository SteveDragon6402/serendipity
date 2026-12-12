import fs from "fs";
import path from "path";
import { getSqlite, closeDb, getDbPath } from "../src/lib/db/client";
import { upsertBookWithVibes, rebuildVibeGraph } from "../src/lib/books/persist";
import type { VibeVector } from "../src/lib/recommend/scoring";
import { VIBE_KEYS } from "../src/lib/db/schema";

async function runMigrate() {
  const { spawnSync } = await import("child_process");
  const r = spawnSync("npx", ["tsx", "scripts/migrate.ts"], {
    stdio: "inherit",
    cwd: process.cwd(),
  });
  if (r.status !== 0) process.exit(r.status || 1);
}

function loadJson<T>(rel: string): T {
  const p = path.join(process.cwd(), rel);
  return JSON.parse(fs.readFileSync(p, "utf8")) as T;
}

async function main() {
  await runMigrate();
  const sqlite = getSqlite();

  const publishers = loadJson<
    Array<{
      id: string;
      name: string;
      slug: string;
      country: string;
      city?: string;
      website?: string;
      blurb?: string;
      indie?: boolean;
    }>
  >("data/seed/publishers.json");

  const insertPub = sqlite.prepare(`
    INSERT INTO publishers (id, name, slug, country, city, website, blurb, indie)
    VALUES (@id, @name, @slug, @country, @city, @website, @blurb, @indie)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name,
      slug=excluded.slug,
      country=excluded.country,
      city=excluded.city,
      website=excluded.website,
      blurb=excluded.blurb,
      indie=excluded.indie
  `);

  const pubTx = sqlite.transaction((rows: typeof publishers) => {
    for (const p of rows) {
      insertPub.run({
        id: p.id,
        name: p.name,
        slug: p.slug,
        country: p.country,
        city: p.city || null,
        website: p.website || null,
        blurb: p.blurb || null,
        indie: p.indie === false ? 0 : 1,
      });
    }
  });
  pubTx(publishers);

  type SeedBook = {
    id: string;
    title: string;
    author: string;
    isbn13?: string;
    year?: number;
    publisherId?: string;
    publisherName?: string;
    publisherUrl?: string;
    genres?: string[];
    themes?: string[];
    description?: string;
    receptionSummary?: string;
    themeKey?: string;
    indie?: boolean;
    source?: string;
    coverUrl?: string;
    vibes: Record<string, number>;
  };

  const indie = loadJson<SeedBook[]>("data/seed/indie_books.json");
  const mainstream = loadJson<SeedBook[]>("data/seed/mainstream_books.json");
  const all = [...indie, ...mainstream];

  const pubNameById = Object.fromEntries(publishers.map((p) => [p.id, p.name]));

  for (const book of all) {
    const vibes = Object.fromEntries(
      VIBE_KEYS.map((k) => [k, Number(book.vibes?.[k] ?? 0)])
    ) as VibeVector;

    // Prefer Open Library cover by ISBN when present
    const coverUrl =
      book.coverUrl ||
      (book.isbn13
        ? `https://covers.openlibrary.org/b/isbn/${book.isbn13}-L.jpg`
        : null);

    upsertBookWithVibes({
      id: book.id,
      title: book.title,
      author: book.author,
      isbn13: book.isbn13,
      year: book.year,
      publisherId: book.publisherId,
      publisherName:
        book.publisherName ||
        (book.publisherId ? pubNameById[book.publisherId] : undefined),
      publisherUrl: book.publisherUrl,
      genres: book.genres || [],
      themes: book.themes || [],
      description: book.description,
      receptionSummary: book.receptionSummary,
      themeKey: book.themeKey,
      indie: book.indie !== false && !!book.publisherId,
      source: book.source || "seed",
      coverUrl,
      vibes,
    });
  }

  rebuildVibeGraph(8);

  const total = sqlite.prepare("SELECT COUNT(*) AS c FROM books").get() as { c: number };
  const indieCount = sqlite
    .prepare("SELECT COUNT(*) AS c FROM books WHERE indie = 1")
    .get() as { c: number };
  const edges = sqlite.prepare("SELECT COUNT(*) AS c FROM vibe_edges").get() as {
    c: number;
  };

  console.log(`Seeded ${total.c} books (${indieCount.c} indie) at ${getDbPath()}`);
  console.log(`Vibe graph edges: ${edges.c}`);
  closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
