/**
 * Build a large pre-scored mainstream / standard collection from Open Library
 * subject endpoints + a curated popular-titles list.
 *
 * These books are INPUTS only (indie=0). Recommendations always come from indie.
 */
import fs from "fs";
import path from "path";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { scoreWithRubric } from "../src/lib/scoring/rubric";

const UA = "SerendipityLocal/2.0 (mainstream catalogue; local-only)";
const OUT = path.join(process.cwd(), "data/catalogues");

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

type OlWork = {
  key?: string;
  title?: string;
  authors?: Array<{ name?: string }>;
  first_publish_year?: number;
  cover_id?: number;
  cover_edition_key?: string;
  subject?: string[];
  availability?: { isbn?: string };
};

const SUBJECTS = [
  "fiction",
  "bestsellers",
  "literary_fiction",
  "romance",
  "mystery",
  "thriller",
  "science_fiction",
  "fantasy",
  "historical_fiction",
  "young_adult_fiction",
  "biography",
  "autobiography",
  "horror",
  "crime",
  "classics",
  "english_literature",
  "american_literature",
  "contemporary",
  "prize_winners",
  "booker_prize",
  "pulitzer_prize",
  "nobel_prize_winners",
  "popular_fiction",
  "magical_realism",
  "dystopias",
  "love_stories",
  "war_stories",
  "family_sagas",
  "psychological_fiction",
  "adventure",
];

/** Must-have popular titles so search resolves without LLM */
const MUST_HAVE: Array<{ title: string; author: string; isbn13?: string }> = [
  { title: "Normal People", author: "Sally Rooney", isbn13: "9780571334650" },
  { title: "The Secret History", author: "Donna Tartt", isbn13: "9781400031702" },
  { title: "A Little Life", author: "Hanya Yanagihara", isbn13: "9780804172707" },
  { title: "Project Hail Mary", author: "Andy Weir", isbn13: "9780593135204" },
  { title: "Pride and Prejudice", author: "Jane Austen", isbn13: "9780141439518" },
  { title: "The Midnight Library", author: "Matt Haig", isbn13: "9780525559474" },
  { title: "Atomic Habits", author: "James Clear", isbn13: "9780735211292" },
  { title: "Circe", author: "Madeline Miller", isbn13: "9781408890042" },
  { title: "The Hobbit", author: "J.R.R. Tolkien", isbn13: "9780547928227" },
  { title: "Nineteen Eighty-Four", author: "George Orwell", isbn13: "9780451524935" },
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", isbn13: "9780743273565" },
  { title: "Beloved", author: "Toni Morrison", isbn13: "9781400033416" },
  { title: "The Metamorphosis", author: "Franz Kafka", isbn13: "9780553213690" },
  { title: "Wolf Hall", author: "Hilary Mantel", isbn13: "9780007230204" },
  { title: "Educated", author: "Tara Westover", isbn13: "9780399590504" },
  { title: "Where the Crawdads Sing", author: "Delia Owens", isbn13: "9780735219090" },
  { title: "The Silent Patient", author: "Alex Michaelides", isbn13: "9781250301697" },
  { title: "It Ends with Us", author: "Colleen Hoover", isbn13: "9781501110368" },
  { title: "Lessons in Chemistry", author: "Bonnie Garmus", isbn13: "9780385547345" },
  { title: "Tomorrow, and Tomorrow, and Tomorrow", author: "Gabrielle Zevin", isbn13: "9780593321201" },
  { title: "Yellowface", author: "R.F. Kuang", isbn13: "9780063250833" },
  { title: "Babel", author: "R.F. Kuang", isbn13: "9780063021426" },
  { title: "The Song of Achilles", author: "Madeline Miller", isbn13: "9780062060624" },
  { title: "Dune", author: "Frank Herbert", isbn13: "9780441172719" },
  { title: "The Catcher in the Rye", author: "J.D. Salinger", isbn13: "9780316769488" },
  { title: "To Kill a Mockingbird", author: "Harper Lee", isbn13: "9780061120084" },
  { title: "Jane Eyre", author: "Charlotte Brontë", isbn13: "9780141441146" },
  { title: "Wuthering Heights", author: "Emily Brontë", isbn13: "9780141439556" },
  { title: "Frankenstein", author: "Mary Shelley", isbn13: "9780141439471" },
  { title: "Dracula", author: "Bram Stoker", isbn13: "9780141439846" },
  { title: "The Handmaid's Tale", author: "Margaret Atwood", isbn13: "9780385490818" },
  { title: "Never Let Me Go", author: "Kazuo Ishiguro", isbn13: "9781400078776" },
  { title: "Klara and the Sun", author: "Kazuo Ishiguro", isbn13: "9780593318171" },
  { title: "Life of Pi", author: "Yann Martel", isbn13: "9780156027328" },
  { title: "The Kite Runner", author: "Khaled Hosseini", isbn13: "9781594631931" },
  { title: "Sapiens", author: "Yuval Noah Harari", isbn13: "9780062316097" },
  { title: "Thinking, Fast and Slow", author: "Daniel Kahneman", isbn13: "9780374533557" },
  { title: "The Martian", author: "Andy Weir", isbn13: "9780553418026" },
  { title: "Gone Girl", author: "Gillian Flynn", isbn13: "9780307588371" },
  { title: "The Girl with the Dragon Tattoo", author: "Stieg Larsson", isbn13: "9780307454546" },
  { title: "Harry Potter and the Philosopher's Stone", author: "J.K. Rowling", isbn13: "9780747532699" },
  { title: "The Lord of the Rings", author: "J.R.R. Tolkien", isbn13: "9780544003415" },
  { title: "A Court of Thorns and Roses", author: "Sarah J. Maas", isbn13: "9781635575569" },
  { title: "Fourth Wing", author: "Rebecca Yarros", isbn13: "9781649374042" },
  { title: "The Seven Husbands of Evelyn Hugo", author: "Taylor Jenkins Reid", isbn13: "9781501161933" },
  { title: "Piranesi", author: "Susanna Clarke", isbn13: "9781635577808" },
  { title: "Hamnet", author: "Maggie O'Farrell", isbn13: "9780525657606" },
  { title: "Shuggie Bain", author: "Douglas Stuart", isbn13: "9780802148049" },
  { title: "Girl, Woman, Other", author: "Bernardine Evaristo", isbn13: "9780802156983" },
  { title: "Milkman", author: "Anna Burns", isbn13: "9781644450000" },
];

async function fetchSubject(subject: string, limit = 200, offset = 0): Promise<OlWork[]> {
  const url = `https://openlibrary.org/subjects/${encodeURIComponent(subject)}.json?limit=${limit}&offset=${offset}&details=false`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`subject ${subject}: ${res.status}`);
  const data = (await res.json()) as { works?: OlWork[] };
  return data.works || [];
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  getSqlite(); // ensure db open

  const seen = new Set<string>();
  let inserted = 0;
  let fully = 0;

  const insertWork = (w: {
    title: string;
    author: string;
    year?: number | null;
    coverUrl?: string | null;
    openLibraryId?: string | null;
    isbn13?: string | null;
    subjects?: string[];
    description?: string;
  }) => {
    const key = (w.isbn13 || `${w.title}::${w.author}`).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    const scored = scoreWithRubric({
      title: w.title,
      author: w.author,
      description: w.description,
      subjects: w.subjects,
    });
    upsertScoredBook({
      title: w.title,
      author: w.author,
      year: w.year,
      coverUrl: w.coverUrl,
      openLibraryId: w.openLibraryId,
      isbn13: w.isbn13,
      description: w.description,
      indie: false,
      source: "mainstream-openlibrary",
      genre: scored.genre,
      subgenre: scored.subgenre,
      traits: scored.traits,
      vibes: scored.vibes,
      themeKey: scored.themeKey,
      scoringMethod: "rubric",
      fullyScored: true,
    });
    inserted++;
    fully++;
    return true;
  };

  // Must-haves first
  for (const m of MUST_HAVE) {
    insertWork({
      title: m.title,
      author: m.author,
      isbn13: m.isbn13,
      coverUrl: m.isbn13
        ? `https://covers.openlibrary.org/b/isbn/${m.isbn13}-L.jpg`
        : null,
      subjects: ["bestsellers", "popular"],
    });
  }
  console.log(`Must-have inserted: ${inserted}`);

  for (const subject of SUBJECTS) {
    for (const offset of [0, 200, 400]) {
      try {
        const works = await fetchSubject(subject, 200, offset);
        for (const w of works) {
          const title = (w.title || "").trim();
          if (!title || title.length > 180) continue;
          const author = w.authors?.[0]?.name || "Unknown";
          const coverUrl = w.cover_id
            ? `https://covers.openlibrary.org/b/id/${w.cover_id}-L.jpg`
            : null;
          insertWork({
            title,
            author,
            year: w.first_publish_year,
            coverUrl,
            openLibraryId: w.key,
            subjects: [subject, ...(w.subject || []).slice(0, 8)],
          });
        }
        console.log(`subject=${subject} offset=${offset} total=${inserted}`);
        await sleep(400);
      } catch (e) {
        console.warn(`fail ${subject}@${offset}`, (e as Error).message);
        await sleep(1000);
      }
      if (inserted >= 4500) break;
    }
    if (inserted >= 4500) break;
  }

  // Also search.json for extra popular queries
  const queries = [
    "bestseller fiction",
    "booker prize",
    "pulitzer fiction",
    "classic novel",
    "contemporary romance",
    "literary fiction 21st century",
    "science fiction award",
    "crime fiction bestseller",
    "young adult bestseller",
    "memoir bestseller",
  ];
  for (const q of queries) {
    if (inserted >= 5500) break;
    try {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=100&fields=key,title,author_name,first_publish_year,cover_i,isbn,subject`;
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      const data = (await res.json()) as {
        docs?: Array<{
          key?: string;
          title?: string;
          author_name?: string[];
          first_publish_year?: number;
          cover_i?: number;
          isbn?: string[];
          subject?: string[];
        }>;
      };
      for (const d of data.docs || []) {
        const isbn13 = (d.isbn || []).find((x) => x.length === 13);
        insertWork({
          title: d.title || "Untitled",
          author: (d.author_name || ["Unknown"])[0],
          year: d.first_publish_year,
          coverUrl: d.cover_i
            ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
            : null,
          openLibraryId: d.key,
          isbn13,
          subjects: d.subject?.slice(0, 8),
        });
      }
      console.log(`query=${q} total=${inserted}`);
      await sleep(500);
    } catch (e) {
      console.warn(q, e);
    }
  }

  fs.writeFileSync(
    path.join(OUT, "mainstream_report.json"),
    JSON.stringify(
      {
        total: inserted,
        fullyScored: fully,
        mustHaveCount: MUST_HAVE.length,
        subjects: SUBJECTS,
      },
      null,
      2
    )
  );

  const sqlite = getSqlite();
  const counts = sqlite
    .prepare(
      `SELECT
        SUM(CASE WHEN indie=1 THEN 1 ELSE 0 END) AS indie,
        SUM(CASE WHEN indie=0 THEN 1 ELSE 0 END) AS mainstream,
        SUM(CASE WHEN fully_scored=1 THEN 1 ELSE 0 END) AS scored,
        COUNT(*) AS total
      FROM books`
    )
    .get();
  console.log("DB counts", counts);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
