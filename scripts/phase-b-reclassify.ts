/**
 * Phase B: enrich thin mainstream metadata (Open Library) + reclassify every book
 * into the approved genre/subgenre taxonomy. Exports updated snapshot.
 *
 * Usage:
 *   npx tsx scripts/phase-b-reclassify.ts
 *   npx tsx scripts/phase-b-reclassify.ts --skip-enrich   # classify only
 *   npx tsx scripts/phase-b-reclassify.ts --enrich-limit=400
 */
import { getSqlite, closeDb } from "../src/lib/db/client";
import { migrate } from "./migrate";
import { classifyBook, vibeNudgeForGenre } from "../src/lib/scoring/classify";
import {
  fetchOpenLibraryWork,
  searchOpenLibrary,
} from "../src/lib/books/external";
import type { GenreId } from "../src/lib/taxonomy/genres";
import { VIBE_IDS, clampVibe } from "../src/lib/taxonomy/vibes";
import { themeForBook } from "../src/lib/themes/profiles";
import { vibesFromRow } from "../src/lib/scoring/rubric";
import { invalidateIndieCache } from "../src/lib/books/tree";
import fs from "fs";
import path from "path";

const args = process.argv.slice(2);
const skipEnrich = args.includes("--skip-enrich");
const enrichLimit = Number(
  args.find((a) => a.startsWith("--enrich-limit="))?.split("=")[1] || 800
);

function parseJsonArr(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Ensure baseline seeds exist with enough metadata to classify. */
const SEED_UPSERTS: Array<{
  title: string;
  author: string;
  description: string;
  subjects: string[];
}> = [
  {
    title: "The Way of Kings",
    author: "Brandon Sanderson",
    description:
      "Epic fantasy novel, first of The Stormlight Archive. On the storm-swept world of Roshar, war-torn kingdoms and ancient oaths collide as Kaladin, Shallan, and Dalinar confront legendary forces.",
    subjects: ["Fantasy fiction", "Epic fantasy", "Magic", "War"],
  },
  {
    title: "The Shining",
    author: "Stephen King",
    description:
      "Horror novel. A family winters in the haunted Overlook Hotel; recovering alcoholic Jack Torrance becomes caretaker while his son Danny's psychic shine reveals the hotel's murderous past.",
    subjects: ["Horror", "Psychological horror", "Ghosts", "Hotels"],
  },
  {
    title: "Dune",
    author: "Frank Herbert",
    description:
      "Science-fiction space opera on the desert planet Arrakis, where Paul Atreides navigates politics, ecology, and prophecy around the spice melange.",
    subjects: ["Science fiction", "Space opera", "Ecology", "Politics"],
  },
  {
    title: "Gone Girl",
    author: "Gillian Flynn",
    description:
      "Psychological thriller about Nick and Amy Dunne; on their fifth anniversary Amy disappears and the media, police, and marriage turn vicious.",
    subjects: ["Psychological thriller", "Crime fiction", "Marriage"],
  },
  {
    title: "Circe",
    author: "Madeline Miller",
    description:
      "Mythic retelling of the goddess Circe, banished to an island where she hones witchcraft among gods, monsters, and mortals.",
    subjects: ["Mythology", "Fantasy fiction", "Greek mythology", "Retelling"],
  },
  {
    title: "Educated",
    author: "Tara Westover",
    description:
      "Memoir of growing up in a survivalist family in Idaho and leaving for formal education at Brigham Young, Cambridge, and Harvard.",
    subjects: ["Memoir", "Autobiography", "Education", "Family"],
  },
  {
    title: "Klara and the Sun",
    author: "Kazuo Ishiguro",
    description:
      "Literary science fiction narrated by Klara, an Artificial Friend who observes human love, illness, and loneliness while waiting in a shop window.",
    subjects: ["Science fiction", "Literary fiction", "Artificial intelligence"],
  },
  {
    title: "Never Let Me Go",
    author: "Kazuo Ishiguro",
    description:
      "Literary dystopian science fiction about Kathy, Ruth, and Tommy, raised at Hailsham for a chilling purpose in an alternate England.",
    subjects: ["Science fiction", "Dystopia", "Literary fiction", "Clones"],
  },
  {
    title: "Frankenstein",
    author: "Mary Shelley",
    description:
      "Gothic horror classic: Victor Frankenstein creates a living being from assembled remains; the Creature seeks belonging and revenge.",
    subjects: ["Gothic fiction", "Horror", "Science fiction", "Classics"],
  },
  {
    title: "Milk and Honey",
    author: "Rupi Kaur",
    description:
      "Collection of poetry and prose about survival, love, loss, and femininity, divided into sections of hurting, loving, breaking, and healing.",
    subjects: ["Poetry", "Canadian poetry", "Love"],
  },
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    description:
      "Classic novel of manners and romance following Elizabeth Bennet and Mr Darcy amid family pressure, pride, and misunderstanding in Regency England.",
    subjects: ["Romance fiction", "Historical romance", "England", "Classics"],
  },
  {
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    description:
      "Anthropological science fiction: Genly Ai is envoy to the planet Gethen, whose inhabitants are ambisexual; politics and friendship unfold in ice and intrigue.",
    subjects: ["Science fiction", "Gender", "Anthropology", "Hainish cycle"],
  },
  {
    title: "Beloved",
    author: "Toni Morrison",
    description:
      "Historical literary novel of Sethe, an escaped enslaved woman in Ohio haunted by the ghost of her dead child and the trauma of Sweet Home.",
    subjects: ["Historical fiction", "Literary fiction", "Slavery", "Ghosts"],
  },
];

async function enrichOne(
  title: string,
  author: string,
  openLibraryId: string | null
): Promise<{ description?: string; subjects: string[] }> {
  try {
    if (openLibraryId && openLibraryId.includes("/works/")) {
      const work = await fetchOpenLibraryWork(openLibraryId);
      if (work.description || (work.subjects && work.subjects.length)) {
        return {
          description: work.description,
          subjects: work.subjects || [],
        };
      }
    }
    const hits = await searchOpenLibrary(`${title} ${author}`.trim(), 3);
    const hit =
      hits.find((h) => h.title.toLowerCase() === title.toLowerCase()) || hits[0];
    if (!hit) return { subjects: [] };
    let description = hit.description;
    let subjects = hit.genres || [];
    if (hit.openLibraryId) {
      const work = await fetchOpenLibraryWork(hit.openLibraryId);
      description = work.description || description;
      subjects = [...subjects, ...(work.subjects || [])].slice(0, 16);
    }
    return { description, subjects };
  } catch {
    return { subjects: [] };
  }
}

async function main() {
  migrate();
  const sqlite = getSqlite();
  invalidateIndieCache();

  // Upsert baseline seeds
  const upsert = sqlite.prepare(
    `INSERT INTO books (id, title, author, description, genre, subgenre, traits, genres, themes,
      indie, source, scoring_method, fully_scored, score_confidence, score_evidence, translated,
      created_at, updated_at)
     VALUES (@id, @title, @author, @description, @genre, @subgenre, @traits, @genres, '[]',
      0, 'phase-b-seed', 'phase-b-reclassify', 1, @conf, @evidence, 0,
      strftime('%s','now'), strftime('%s','now'))
     ON CONFLICT(id) DO UPDATE SET
       description=COALESCE(excluded.description, books.description),
       genre=excluded.genre,
       subgenre=excluded.subgenre,
       traits=excluded.traits,
       genres=excluded.genres,
       score_confidence=excluded.score_confidence,
       score_evidence=excluded.score_evidence,
       scoring_method=excluded.scoring_method,
       fully_scored=1,
       updated_at=strftime('%s','now')`
  );
  const vibeUpsert = sqlite.prepare(
    `INSERT INTO vibe_scores (book_id, warm_cold, light_dark, calm_charged, languid_propulsive,
      plain_ornate, lucid_strange, intimate_distant, earnest_ironic, airy_dense, tender_severe)
     VALUES (@book_id, @warm_cold, @light_dark, @calm_charged, @languid_propulsive,
      @plain_ornate, @lucid_strange, @intimate_distant, @earnest_ironic, @airy_dense, @tender_severe)
     ON CONFLICT(book_id) DO UPDATE SET
       warm_cold=excluded.warm_cold, light_dark=excluded.light_dark,
       calm_charged=excluded.calm_charged, languid_propulsive=excluded.languid_propulsive,
       plain_ornate=excluded.plain_ornate, lucid_strange=excluded.lucid_strange,
       intimate_distant=excluded.intimate_distant, earnest_ironic=excluded.earnest_ironic,
       airy_dense=excluded.airy_dense, tender_severe=excluded.tender_severe`
  );

  for (const seed of SEED_UPSERTS) {
    const existing = sqlite
      .prepare(`SELECT id FROM books WHERE lower(title)=lower(?) LIMIT 1`)
      .get(seed.title) as { id: string } | undefined;
    const id =
      existing?.id ||
      `phaseb-${seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;
    const c = classifyBook({
      title: seed.title,
      author: seed.author,
      description: seed.description,
      subjects: seed.subjects,
    });
    const traits = Array.from(
      new Set(["novel", "medium", ...c.addTraits])
    );
    upsert.run({
      id,
      title: seed.title,
      author: seed.author,
      description: seed.description,
      genre: c.genre,
      subgenre: c.subgenre,
      traits: JSON.stringify(traits),
      genres: JSON.stringify([c.genre, c.subgenre, ...seed.subjects.slice(0, 4)]),
      conf: Math.max(0.85, c.confidence),
      evidence: c.evidence,
    });
    const nudge = vibeNudgeForGenre(c.genre as GenreId, c.subgenre);
    const base: Record<string, number> = Object.fromEntries(
      VIBE_IDS.map((k) => [k, 50])
    );
    for (const [k, v] of Object.entries(nudge)) base[k] = v as number;
    vibeUpsert.run({ book_id: id, ...base });
    // Also overwrite description if existing row was empty
    if (existing) {
      sqlite
        .prepare(
          `UPDATE books SET description=?, genre=?, subgenre=?, traits=?, genres=?,
           score_confidence=?, score_evidence=?, scoring_method='phase-b-reclassify', fully_scored=1
           WHERE id=?`
        )
        .run(
          seed.description,
          c.genre,
          c.subgenre,
          JSON.stringify(traits),
          JSON.stringify([c.genre, c.subgenre, ...seed.subjects.slice(0, 4)]),
          Math.max(0.85, c.confidence),
          c.evidence,
          existing.id
        );
      vibeUpsert.run({ book_id: existing.id, ...base });
    }
    console.log(`seed: ${seed.title} → ${c.genre}/${c.subgenre}`);
  }

  // Enrich thin mainstream (and thin indie) via Open Library
  type Row = {
    id: string;
    title: string;
    author: string;
    description: string | null;
    open_library_id: string | null;
    genres: string;
    genre: string;
    subgenre: string;
    traits: string;
    score_confidence: number;
    indie: number;
    translated: number;
  };

  if (!skipEnrich) {
    const thin = sqlite
      .prepare(
        `SELECT id, title, author, description, open_library_id, genres, genre, subgenre, traits,
                score_confidence, indie, translated
         FROM books
         WHERE (description IS NULL OR length(description) < 40)
         ORDER BY indie ASC, score_confidence ASC
         LIMIT ?`
      )
      .all(enrichLimit) as Row[];

    console.log(`Enriching up to ${thin.length} thin rows via Open Library…`);
    let enriched = 0;
    for (let i = 0; i < thin.length; i++) {
      const row = thin[i];
      const meta = await enrichOne(row.title, row.author, row.open_library_id);
      if (meta.description && meta.description.length > 40) {
        const tags = parseJsonArr(row.genres);
        const merged = Array.from(
          new Set([...tags, ...meta.subjects.map(String)].slice(0, 16))
        );
        sqlite
          .prepare(
            `UPDATE books SET description=?, genres=?, updated_at=strftime('%s','now') WHERE id=?`
          )
          .run(meta.description.slice(0, 4000), JSON.stringify(merged), row.id);
        enriched++;
      } else if (meta.subjects.length) {
        const tags = parseJsonArr(row.genres);
        const merged = Array.from(
          new Set([...tags, ...meta.subjects.map(String)].slice(0, 16))
        );
        sqlite
          .prepare(`UPDATE books SET genres=?, updated_at=strftime('%s','now') WHERE id=?`)
          .run(JSON.stringify(merged), row.id);
        enriched++;
      }
      if ((i + 1) % 25 === 0) {
        console.log(`  enrich progress ${i + 1}/${thin.length} (updated ${enriched})`);
        await sleep(150);
      } else {
        await sleep(40);
      }
    }
    console.log(`Enrich done: ${enriched} rows updated`);
  }

  // Reclassify all books
  const all = sqlite
    .prepare(
      `SELECT id, title, author, description, genres, genre, subgenre, traits,
              score_confidence, indie, translated FROM books`
    )
    .all() as Row[];

  const updateBook = sqlite.prepare(
    `UPDATE books SET genre=?, subgenre=?, traits=?, genres=?, translated=?,
      score_confidence=?, score_evidence=?, scoring_method=?, theme_key=?,
      fully_scored=1, updated_at=strftime('%s','now') WHERE id=?`
  );
  const updateVibe = sqlite.prepare(
    `UPDATE vibe_scores SET warm_cold=?, light_dark=?, calm_charged=?, languid_propulsive=?,
      plain_ornate=?, lucid_strange=?, intimate_distant=?, earnest_ironic=?, airy_dense=?, tender_severe=?
     WHERE book_id=?`
  );

  const methodCounts: Record<string, number> = {};
  const genreCounts: Record<string, number> = {};
  let changed = 0;

  const tx = sqlite.transaction(() => {
    for (const row of all) {
      const legacyTags = parseJsonArr(row.genres);
      const c = classifyBook({
        title: row.title,
        author: row.author,
        description: row.description,
        subjects: legacyTags,
        legacyTags,
        currentGenre: row.genre,
        currentSubgenre: row.subgenre,
      });
      methodCounts[c.method] = (methodCounts[c.method] || 0) + 1;
      genreCounts[c.genre] = (genreCounts[c.genre] || 0) + 1;

      const traits = Array.from(
        new Set([...parseJsonArr(row.traits), ...c.addTraits])
      );
      // Form rule: if currently novella genre but commercial SFF, move + add trait
      if (
        row.genre === "novella" &&
        (c.genre === "fantasy" ||
          c.genre === "science-fiction" ||
          c.genre === "horror-weird")
      ) {
        if (!traits.includes("novella")) traits.push("novella");
      }

      const conf = Math.max(row.score_confidence || 0, c.confidence);
      const genresField = Array.from(
        new Set([c.genre, c.subgenre, ...legacyTags].slice(0, 12))
      );

      // Theme from nudged vibes
      const vibeRow = sqlite
        .prepare(`SELECT * FROM vibe_scores WHERE book_id=?`)
        .get(row.id) as Record<string, unknown> | undefined;
      let vibes = vibesFromRow(vibeRow);
      const thin = (row.score_confidence || 0) <= 0.35 || !row.description;
      if (thin) {
        const nudge = vibeNudgeForGenre(c.genre as GenreId, c.subgenre);
        // Deterministic ±3 jitter from id so identical genre nudges don't form hubs
        let h = 0;
        for (let i = 0; i < row.id.length; i++) h = (h * 31 + row.id.charCodeAt(i)) | 0;
        for (const [k, v] of Object.entries(nudge)) {
          const j = ((h >> (Math.abs(k.length) % 8)) % 7) - 3;
          vibes = { ...vibes, [k]: clampVibe((v as number) + j) };
          h = (h * 17 + 13) | 0;
        }
        updateVibe.run(
          vibes.warm_cold,
          vibes.light_dark,
          vibes.calm_charged,
          vibes.languid_propulsive,
          vibes.plain_ornate,
          vibes.lucid_strange,
          vibes.intimate_distant,
          vibes.earnest_ironic,
          vibes.airy_dense,
          vibes.tender_severe,
          row.id
        );
      }
      const themeKey = themeForBook(vibes, c.genre);

      if (row.genre !== c.genre || row.subgenre !== c.subgenre) changed++;
      updateBook.run(
        c.genre,
        c.subgenre,
        JSON.stringify(traits),
        JSON.stringify(genresField),
        c.translated || row.translated ? 1 : 0,
        conf,
        c.evidence.slice(0, 500),
        c.method === "override" || c.method === "subjects"
          ? "phase-b-reclassify"
          : row.score_confidence > 0.7
            ? "phase-b-migrate"
            : "phase-b-reclassify",
        themeKey,
        row.id
      );
    }
  });
  tx();

  console.log(`Reclassified ${all.length} books (${changed} genre/subgenre changes)`);
  console.log("Methods:", methodCounts);
  console.log(
    "Genres:",
    Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([g, n]) => `${g}:${n}`)
      .join("  ")
  );

  // Spot-check sample
  const spot = [
    "The Way of Kings",
    "Dune",
    "Gone Girl",
    "Pride and Prejudice",
    "The Shining",
    "Circe",
    "Educated",
    "Milk and Honey",
    "Project Hail Mary",
    "Normal People",
  ];
  console.log("\nSpot-check:");
  for (const title of spot) {
    const r = sqlite
      .prepare(
        `SELECT title, author, genre, subgenre, score_confidence, length(description) dlen
         FROM books WHERE lower(title)=lower(?) LIMIT 1`
      )
      .get(title) as
      | {
          title: string;
          author: string;
          genre: string;
          subgenre: string;
          score_confidence: number;
          dlen: number;
        }
      | undefined;
    console.log(
      r
        ? `  ✓ ${r.title} · ${r.genre}/${r.subgenre} · conf=${r.score_confidence} · dlen=${r.dlen}`
        : `  ✗ missing ${title}`
    );
  }

  // Export snapshot
  const OUT = path.join(
    process.cwd(),
    "data/catalogues/serendipity-snapshot.jsonl"
  );
  const pubs = sqlite.prepare(`SELECT * FROM publishers`).all();
  const books = sqlite
    .prepare(
      `SELECT b.*, v.warm_cold, v.light_dark, v.calm_charged, v.languid_propulsive,
              v.plain_ornate, v.lucid_strange, v.intimate_distant, v.earnest_ironic,
              v.airy_dense, v.tender_severe
       FROM books b
       LEFT JOIN vibe_scores v ON v.book_id = b.id`
    )
    .all();
  const out = fs.createWriteStream(OUT);
  out.write(
    JSON.stringify({
      type: "meta",
      version: 2,
      exportedAt: new Date().toISOString(),
      publishers: pubs.length,
      books: books.length,
      phase: "B-reclassify",
    }) + "\n"
  );
  for (const p of pubs) {
    out.write(JSON.stringify({ type: "publisher", ...(p as object) }) + "\n");
  }
  for (const b of books) {
    out.write(JSON.stringify({ type: "book", ...(b as object) }) + "\n");
  }
  await new Promise<void>((resolve) => out.end(() => resolve()));
  console.log(
    `Snapshot written ${OUT} (${(fs.statSync(OUT).size / 1024 / 1024).toFixed(1)} MB)`
  );

  invalidateIndieCache();
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
