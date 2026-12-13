/**
 * Pull publisher catalogues (re-runnable) + score with rubric.
 * Sources: Fitzcarraldo digital catalogue PDF text, Shopify products.json,
 * sitemaps / public HTML listings where robots allow. Enrich via Open Library.
 */
import fs from "fs";
import path from "path";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { upsertScoredBook } from "../src/lib/books/persist";
import { scoreWithRubric } from "../src/lib/scoring/rubric";
import { searchOpenLibrary } from "../src/lib/books/external";

const UA = "SerendipityLocal/2.0 (catalogue ingest; local-only research)";
const OUT = path.join(process.cwd(), "data/catalogues");

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url: string, timeoutMs = 20000): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.text();
}

async function fetchJson<T>(url: string, timeoutMs = 25000): Promise<T> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json() as Promise<T>;
}

type RawBook = {
  title: string;
  author: string;
  isbn13?: string;
  year?: number;
  publisherId: string;
  publisherName: string;
  publisherUrl?: string;
  description?: string;
  coverUrl?: string;
  sourceUrl?: string;
};

function parseFitzcarraldoPdfText(text: string, publisherId: string): RawBook[] {
  const rows: RawBook[] = [];
  const seen = new Set<string>();
  // Catalogue lines: Author[, tr. Translator], Title, year, £price, ISBN
  // Non-greedy author+title split collapses translator into the title field as
  // "tr. Name, Real Title" — strip that before insert.
  const re =
    /^(.+?), (.+?), (20\d{2}), £[\d.]+, (978\d{10,13})\s*$/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let author = m[1].trim();
    let title = m[2].trim();
    // Author field sometimes includes ", tr. Translator"
    const trInAuthor = author.match(/^(.+?),\s*tr\.\s+.+$/i);
    if (trInAuthor) author = trInAuthor[1].trim();
    // Title field often is "tr. Translator, Actual Title"
    const trInTitle = title.match(/^tr\.\s+[^,]+,\s+(.+)$/i);
    if (trInTitle) title = trInTitle[1].trim();
    title = title.replace(/\s*\(.*?edition.*?\)\s*/gi, "").trim();
    const year = Number(m[3]);
    const isbn13 = m[4];
    if (/limited edition|first decade|trilogy box/i.test(m[0])) continue;
    if (seen.has(isbn13) || seen.has(title.toLowerCase())) continue;
    seen.add(isbn13);
    seen.add(title.toLowerCase());
    rows.push({
      title,
      author,
      isbn13,
      year,
      publisherId,
      publisherName: "Fitzcarraldo Editions",
      publisherUrl: `https://fitzcarraldoeditions.com/books/${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}/`,
      sourceUrl: "fitzcarraldo-catalogue-pdf",
    });
  }
  return rows;
}

type ShopifyProduct = {
  title: string;
  body_html?: string;
  vendor?: string;
  tags?: string;
  product_type?: string;
  variants?: Array<{ barcode?: string; sku?: string }>;
  images?: Array<{ src?: string }>;
  handle?: string;
};

async function fetchShopifyAll(base: string): Promise<ShopifyProduct[]> {
  const all: ShopifyProduct[] = [];
  for (let page = 1; page <= 20; page++) {
    const url = `${base.replace(/\/$/, "")}/products.json?limit=250&page=${page}`;
    const data = await fetchJson<{ products: ShopifyProduct[] }>(url);
    if (!data.products?.length) break;
    all.push(...data.products);
    await sleep(400);
  }
  return all;
}

function shopifyToBooks(
  products: Awaited<ReturnType<typeof fetchShopifyAll>>,
  publisherId: string,
  publisherName: string,
  site: string
): RawBook[] {
  const out: RawBook[] = [];
  for (const p of products) {
    const title = (p.title || "").replace(/\s+/g, " ").trim();
    if (
      !title ||
      /subscription|gift card|\btote\b|bundle|\bkit\b|merch|\bmug\b|t-?shirt|sweatshirt|\bcap\b|shopper bag|bookmark|sticker set|christmas card|cassette tape|archive pack|^donate to\b/i.test(
        title
      )
    ) {
      continue;
    }
    const barcode = p.variants?.map((v) => v.barcode).find((b) => b && /^978\d+/.test(b));
    const desc = (p.body_html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 800);
    // Never default author to the press/vendor — that poisons the catalogue.
    // Prefer Shopify "Author: …" tags (Charco), then "Title — Author" / "Title by Author".
    let author = "";
    let cleanTitle = title;
    const tags = p.tags || "";
    const tagAuthor = tags.match(/(?:^|,\s*)Author:\s*([^,]+)/i);
    if (tagAuthor) {
      author = tagAuthor[1].trim();
    } else {
      const editors = [...tags.matchAll(/(?:^|,\s*)Editor:\s*([^,]+)/gi)].map(
        (m) => m[1].trim()
      );
      if (editors.length) author = editors.join(" and ");
    }
    if (!author) {
      const byDash = title.match(/^(.+?)\s+[—–-]\s+(.+)$/);
      if (byDash && byDash[2].length < 60 && !/\(/.test(byDash[2])) {
        cleanTitle = byDash[1].trim();
        author = byDash[2].trim();
      } else {
        const byWord = title.match(/^(.+?)\s+by\s+(.+)$/i);
        if (byWord && byWord[2].length < 60) {
          cleanTitle = byWord[1].trim();
          author = byWord[2].trim();
        }
      }
    }
    if (
      author &&
      (/press|editions|publishing|books/i.test(author) ||
        author.toLowerCase() === publisherName.toLowerCase() ||
        (p.vendor && author.toLowerCase() === p.vendor.toLowerCase()))
    ) {
      author = "";
    }
    out.push({
      title: cleanTitle,
      author: author || "Unknown",
      isbn13: barcode,
      description: desc,
      coverUrl: p.images?.[0]?.src,
      publisherId,
      publisherName,
      publisherUrl: p.handle ? `${site.replace(/\/$/, "")}/products/${p.handle}` : site,
      sourceUrl: site,
    });
  }
  return out;
}

async function fetchSitemapBooks(
  sitemapUrl: string,
  publisherId: string,
  publisherName: string,
  filterPath: RegExp
): Promise<RawBook[]> {
  const xml = await fetchText(sitemapUrl);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const bookUrls = locs.filter((u) => filterPath.test(u));
  const out: RawBook[] = [];
  for (const url of bookUrls.slice(0, 400)) {
    try {
      const html = await fetchText(url);
      const title =
        html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] ||
        html.match(/<title>([^<]+)<\/title>/i)?.[1] ||
        url;
      const desc =
        html.match(/<meta property="og:description" content="([^"]*)"/i)?.[1] ||
        "";
      const cover = html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1];
      const isbn = html.match(/978\d{10,13}/)?.[0];
      let clean = title.replace(/\s*[|–-]\s*.*$/, "").trim();
      // strip site name
      clean = clean.replace(/\s*[|].*$/, "").trim();
      // Prefer on-page author markup — never stamp publisher as author.
      const fromMarkup =
        html.match(/<a class="book-author"[^>]*>([^<]+)/i)?.[1] ||
        html.match(/class="artist_wrapper"[^>]*>([^<]+)/i)?.[1] ||
        html.match(/itemprop="author"[^>]*content="([^"]+)"/i)?.[1] ||
        html.match(/itemprop="author"[^>]*>\s*(?:<a[^>]*>)?([^<]+)/i)?.[1] ||
        html.match(/class="publication__overlay--author"[^>]*>([^<]+)/i)?.[1] ||
        html.match(
          /(?:edited by|collection from)\s+([A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+(?:\s+[A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+){0,3})/iu
        )?.[1] ||
        null;
      const titleBy = clean.match(/^(.+?)\s+by\s+(.+)$/i);
      const pageTitle = titleBy ? titleBy[1].trim() : clean;
      let pageAuthor = (fromMarkup || (titleBy ? titleBy[2].trim() : "") || "Unknown")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim();
      if (
        pageAuthor.toLowerCase() === publisherName.toLowerCase() ||
        /\b(press|editions|publishing|books)\b/i.test(pageAuthor)
      ) {
        pageAuthor = "Unknown";
      }
      out.push({
        title: pageTitle,
        author: pageAuthor,
        isbn13: isbn,
        description: desc.slice(0, 800),
        coverUrl: cover,
        publisherId,
        publisherName,
        publisherUrl: url,
        sourceUrl: url,
      });
    } catch {
      /* skip */
    }
    await sleep(350);
  }
  return out;
}

function authorNeedsEnrich(author: string, publisherName: string): boolean {
  const a = (author || "").trim();
  if (!a || /^unknown$/i.test(a)) return true;
  if (a.toLowerCase() === publisherName.toLowerCase()) return true;
  if (/\b(press|editions|publishing|publishers?|books|imprint)\b/i.test(a)) {
    return true;
  }
  return false;
}

async function enrichOl(book: RawBook): Promise<RawBook> {
  const needsAuthor = authorNeedsEnrich(book.author, book.publisherName);
  if (book.description && book.coverUrl && book.isbn13 && !needsAuthor) {
    return book;
  }
  try {
    const hits = await searchOpenLibrary(
      book.isbn13
        ? `isbn:${book.isbn13}`
        : needsAuthor
          ? book.title
          : `${book.title} ${book.author}`,
      3
    );
    const hit = hits[0];
    if (!hit) return book;
    return {
      ...book,
      author: needsAuthor ? hit.author || book.author : book.author,
      isbn13: book.isbn13 || hit.isbn13,
      coverUrl: book.coverUrl || hit.coverUrl,
      description: book.description || hit.description,
      year: book.year || hit.year || undefined,
    };
  } catch {
    return book;
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  // Additive migrate only — never wipe catalogue data
  const { migrate } = await import("./migrate");
  migrate();

  const pubs = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data/seed/publishers_v2.json"), "utf8")
  ) as Array<{
    id: string;
    name: string;
    slug: string;
    country: string;
    city?: string;
    website?: string;
    blurb?: string;
  }>;

  const sqlite = getSqlite();
  const insertPub = sqlite.prepare(`
    INSERT INTO publishers (id,name,slug,country,city,website,blurb,indie)
    VALUES (@id,@name,@slug,@country,@city,@website,@blurb,1)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, website=excluded.website, blurb=excluded.blurb
  `);
  for (const p of pubs) {
    insertPub.run({
      id: p.id,
      name: p.name,
      slug: p.slug,
      country: p.country,
      city: p.city || null,
      website: p.website || null,
      blurb: p.blurb || null,
    });
  }

  const all: RawBook[] = [];
  const report: Record<string, number> = {};

  // 1) Fitzcarraldo from cached PDF text if present, else sitemap
  const pdfTextPath =
    "/home/ubuntu/.cursor/projects/agent/agent-tools/a20cce2b-3271-463f-a1bc-e0e5600c50cb.txt";
  if (fs.existsSync(pdfTextPath)) {
    const fitz = parseFitzcarraldoPdfText(fs.readFileSync(pdfTextPath, "utf8"), "fitzcarraldo");
    all.push(...fitz);
    report.fitzcarraldo = fitz.length;
    console.log(`Fitzcarraldo PDF parse: ${fitz.length}`);
  }

  try {
    const sm = await fetchSitemapBooks(
      "https://fitzcarraldoeditions.com/book-sitemap.xml",
      "fitzcarraldo",
      "Fitzcarraldo Editions",
      /\/books\//
    );
    // merge by title
    const have = new Set(all.filter((b) => b.publisherId === "fitzcarraldo").map((b) => b.title.toLowerCase()));
    let added = 0;
    for (const b of sm) {
      if (!have.has(b.title.toLowerCase())) {
        all.push(b);
        have.add(b.title.toLowerCase());
        added++;
      }
    }
    report.fitzcarraldo = (report.fitzcarraldo || 0) + added;
    console.log(`Fitzcarraldo sitemap added: ${added}`);
  } catch (e) {
    console.warn("Fitzcarraldo sitemap failed", e);
  }

  // 2) Shopify catalogues
  const shopify: Array<[string, string, string]> = [
    ["charco", "Charco Press", "https://charcopress.com"],
    ["salt", "Salt Publishing", "https://www.saltpublishing.com"],
    ["dead-ink", "Dead Ink Books", "https://deadinkbooks.com"],
  ];
  for (const [id, name, site] of shopify) {
    try {
      const products = await fetchShopifyAll(site);
      const books = shopifyToBooks(products, id, name, site);
      all.push(...books);
      report[id] = books.length;
      console.log(`${name} shopify: ${books.length}`);
    } catch (e) {
      console.warn(`${name} shopify failed`, e);
      report[id] = 0;
    }
  }

  // 3) Sitemap-based for WordPress presses
  const sitemaps: Array<[string, string, string, RegExp]> = [
    [
      "peirene",
      "Peirene Press",
      "https://www.peirenepress.com/product-sitemap.xml",
      /\/book\//,
    ],
    [
      "prototype",
      "Prototype Publishing",
      "https://prototypepublishing.co.uk/product-sitemap.xml",
      /\/product\//,
    ],
    [
      "daunt",
      "Daunt Books Publishing",
      "https://dauntbookspublishing.co.uk/wp-sitemap-posts-product-1.xml",
      /\/book|\/product|\/books\//,
    ],
  ];
  for (const [id, name, sm, re] of sitemaps) {
    try {
      const books = await fetchSitemapBooks(sm, id, name, re);
      all.push(...books);
      report[id] = books.length;
      console.log(`${name} sitemap: ${books.length}`);
    } catch (e) {
      console.warn(`${name} sitemap failed`, e);
      report[id] = report[id] || 0;
    }
  }

  // 4) Seed fallback titles from previous indie JSON for presses that failed scrape
  const seedPath = path.join(process.cwd(), "data/seed/indie_books.json");
  if (fs.existsSync(seedPath)) {
    const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as Array<{
      title: string;
      author: string;
      isbn13?: string;
      year?: number;
      publisherId?: string;
      publisherUrl?: string;
      description?: string;
    }>;
    const pubNames = Object.fromEntries(pubs.map((p) => [p.id, p.name]));
    for (const s of seed) {
      if (!s.publisherId) continue;
      all.push({
        title: s.title,
        author: s.author,
        isbn13: s.isbn13,
        year: s.year,
        description: s.description,
        publisherId: s.publisherId,
        publisherName: pubNames[s.publisherId] || s.publisherId,
        publisherUrl: s.publisherUrl,
      });
      report[s.publisherId] = (report[s.publisherId] || 0) + 1;
    }
  }

  // Deduplicate
  const dedup: RawBook[] = [];
  const seen = new Set<string>();
  for (const b of all) {
    const key = (b.isbn13 || `${b.title}::${b.author}`).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    dedup.push(b);
  }
  console.log(`Raw unique indie candidates: ${dedup.length}`);

  // Score + insert (optionally light OL enrich for missing covers — capped)
  let i = 0;
  for (const raw of dedup) {
    i++;
    let book = raw;
    if (i <= 250 && (!book.coverUrl || !book.isbn13)) {
      book = await enrichOl(book);
      await sleep(200);
    }
    const scored = scoreWithRubric({
      title: book.title,
      author: book.author,
      description: book.description,
      publisherName: book.publisherName,
    });
    const knownPub = pubs.some((p) => p.id === book.publisherId);
    upsertScoredBook({
      title: book.title,
      author: book.author,
      isbn13: book.isbn13,
      description: book.description,
      year: book.year,
      coverUrl:
        book.coverUrl ||
        (book.isbn13
          ? `https://covers.openlibrary.org/b/isbn/${book.isbn13}-L.jpg`
          : null),
      publisherId: knownPub ? book.publisherId : null,
      publisherName: book.publisherName,
      publisherUrl: book.publisherUrl,
      indie: true,
      source: "indie-catalogue",
      genre: scored.genre,
      subgenre: scored.subgenre,
      traits: scored.traits,
      vibes: scored.vibes,
      themeKey: scored.themeKey,
      scoringMethod: "rubric",
      fullyScored: true,
    });
    if (i % 50 === 0) console.log(`scored indie ${i}/${dedup.length}`);
  }

  fs.writeFileSync(
    path.join(OUT, "indie_report.json"),
    JSON.stringify({ perPublisher: report, totalUnique: dedup.length }, null, 2)
  );
  console.log("Indie ingest done", report);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
