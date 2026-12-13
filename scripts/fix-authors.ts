/**
 * Fix catalogue authors where author is missing, unknown, or is the publisher.
 * Also cleans Fitzcarraldo-style "tr. Translator, Title" titles.
 * Updates SQLite only (scores untouched). Re-export snapshot after success.
 *
 * Resolution order:
 *  0) Title embeds ("Title by Author", "Title — Author")
 *  1) publisher_url HTML (book-author / itemprop / "Title by Author")
 *  2) Shopify product JSON tags ("Author: …") when URL is a /products/ page
 *  3) Open Library — ISBN exact, else strict title match
 *  4) Google Books — ISBN exact, else strict title match
 *  5) Description heuristics (conservative)
 */
import fs from "fs";
import path from "path";
import { getSqlite, closeDb } from "../src/lib/db/client";
import { migrate } from "./migrate";

const UA = "SerendipityLocal/2.0 (author repair; local-only research)";
const REPORT = path.join(
  process.cwd(),
  "data/catalogues/author-fix-report.json"
);

const PRESS_RE =
  /\b(press|editions|publishing|publishers?|books|imprint|anthology)\b/i;

/** Single-token house names we treat as presses (not people). */
const SINGLE_TOKEN_PRESSES = new Set([
  "prototype",
  "charco",
  "peirene",
  "fitzcarraldo",
  "daunt",
  "galley",
  "andother",
  "salt",
  "influx",
  "cipher",
  "roughtrade",
]);

const UNKNOWNISH = new Set([
  "",
  "unknown",
  "n/a",
  "na",
  "n.a.",
  "anon",
  "anonymous",
  "various",
  "none",
  "null",
]);

type BookRow = {
  id: string;
  title: string;
  author: string;
  publisher_name: string | null;
  publisher_url: string | null;
  isbn13: string | null;
  description: string | null;
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function norm(s: string | null | undefined) {
  return (s || "").replace(/\s+/g, " ").trim();
}

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&rsquo;|&lsquo;|&#8217;|&#8216;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function titleKey(s: string) {
  return norm(s)
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titlesMatch(a: string, b: string): boolean {
  const x = titleKey(a);
  const y = titleKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.startsWith(y + " ") || y.startsWith(x + " ")) return true;
  const xs = new Set(x.split(" ").filter((t) => t.length > 2));
  const ys = new Set(y.split(" ").filter((t) => t.length > 2));
  if (xs.size < 2 || ys.size < 2) return false;
  let inter = 0;
  for (const t of xs) if (ys.has(t)) inter++;
  const ratio = inter / Math.min(xs.size, ys.size);
  return ratio >= 0.85 && inter >= 2;
}

function isPressName(name: string): boolean {
  const n = norm(name);
  if (!n) return true;
  if (PRESS_RE.test(n)) return true;
  if (SINGLE_TOKEN_PRESSES.has(n.toLowerCase())) return true;
  return false;
}

function looksLikePersonName(name: string): boolean {
  let n = decodeEntities(norm(name))
    .replace(/^by\s+/i, "")
    .replace(/\s*\(.*\)\s*$/, "")
    .trim();
  // Allow "A & B" / "A and B"
  n = n.replace(/\s+&\s+/g, " and ").replace(/\s+/g, " ").trim();
  if (!n || n.length < 2 || n.length > 120) return false;
  if (UNKNOWNISH.has(n.toLowerCase())) return false;
  if (isPressName(n)) return false;
  if (/https?:|www\.|@|ISBN|978\d/i.test(n)) return false;

  // Split comma / "and" lists into people, then validate each
  const people = n
    .split(/\s*(?:,| and )\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (people.length > 6) return false;
  for (const person of people) {
    const parts = person.split(/\s+/).filter(Boolean);
    if (parts.length < 1 || parts.length > 6) return false;
    // Single-token classical / East Asian names OK if not a known press
    if (parts.length === 1) {
      if (parts[0].length < 2 || parts[0].length > 40) return false;
      if (!/^[\p{L}][\p{L}\p{M}'’.\-]*$/u.test(parts[0].replace(/\.$/, ""))) {
        return false;
      }
      continue;
    }
    const ok = parts.every((p) =>
      /^[\p{L}][\p{L}\p{M}'’.\-]*$/u.test(p.replace(/\.$/, ""))
    );
    if (!ok) return false;
  }
  return true;
}

function isBadAuthor(author: string, publisherName: string | null): boolean {
  const a = norm(author);
  const p = norm(publisherName);
  if (!a || UNKNOWNISH.has(a.toLowerCase())) return true;
  if (p && a.toLowerCase() === p.toLowerCase()) return true;
  if (isPressName(a)) return true;
  if (p && p.length >= 8 && a.toLowerCase().includes(p.toLowerCase().slice(0, 10))) {
    return true;
  }
  return false;
}

/** Strip "tr. Translator, " prefix from Fitzcarraldo PDF-parse titles. */
function cleanTranslatorTitle(title: string): {
  title: string;
  changed: boolean;
} {
  const t = decodeEntities(norm(title));
  const m = t.match(/^tr\.\s+[^,]+,\s+(.+)$/i);
  if (m && m[1].trim().length >= 2) {
    return { title: m[1].trim(), changed: true };
  }
  return { title: t, changed: t !== title };
}

/** Drop translator / edition clutter so "Name, trans. X" → "Name". */
function stripRoleSuffix(raw: string): string {
  let s = decodeEntities(norm(raw));
  s = s.replace(/\s*[|].*$/, "").trim();
  s = s.replace(
    /,?\s*(?:trans\.|translated by|with translations by|tr\.)\s+.+$/i,
    ""
  );
  s = s.replace(/,?\s*(?:ed\.|edited by|editor[s]?)\s*.*$/i, "");
  s = s.replace(/\s*\([^)]*ebook[^)]*\)\s*/gi, "").trim();
  s = s.replace(/\s*:\s*ebook\b.*$/i, "").trim();
  return s.trim();
}

function authorFromTitleEmbed(
  title: string,
  publisherName: string | null
): { author: string; cleanTitle: string } | null {
  const t = decodeEntities(norm(title));

  // "Title[, ]ed. Editor A & Editor B" (anthologies)
  const edOnly = t.match(/^(.+?)(?:,)?\s+ed\.\s+(.+)$/i);
  if (edOnly && !/\sby\s/i.test(t)) {
    const author = stripRoleSuffix(edOnly[2])
      .replace(/\s+&\s+/g, " and ")
      .trim();
    if (looksLikePersonName(author) && !isBadAuthor(author, publisherName)) {
      return { author, cleanTitle: edOnly[1].trim() };
    }
  }

  const byWord = t.match(/^(.+?)\s+by\s+(.+)$/i);
  if (byWord && byWord[2].length < 120) {
    const author = stripRoleSuffix(byWord[2]);
    if (looksLikePersonName(author) && !isBadAuthor(author, publisherName)) {
      let cleanTitle = byWord[1].trim();
      // "Lamento: ebook" → "Lamento"
      cleanTitle = cleanTitle.replace(/:\s*ebook$/i, "").trim();
      return { author, cleanTitle };
    }
  }
  const byDash = t.match(/^(.+?)\s+[—–-]\s+(.+)$/);
  if (byDash && byDash[2].length < 80 && !/\(/.test(byDash[2])) {
    const author = stripRoleSuffix(byDash[2]);
    if (looksLikePersonName(author) && !isBadAuthor(author, publisherName)) {
      return { author, cleanTitle: byDash[1].trim() };
    }
  }
  return null;
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/json" },
      signal: AbortSignal.timeout(18000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function authorFromHtml(
  html: string,
  publisherName: string | null
): string | null {
  const candidates: string[] = [];
  const push = (raw?: string | null) => {
    if (!raw) return;
    let s = decodeEntities(raw)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    s = s.replace(/^(by|author|written by|ed\.|editor)\s*[:|]?\s*/i, "").trim();
    s = s.replace(/\s*[|].*$/, "").trim();
    s = s.replace(/\s*\((?:ed\.?|editor|eds\.?)\)\s*$/i, "").trim();
    s = s.replace(/,\s*/g, " and ").trim();
    if (looksLikePersonName(s) && !isBadAuthor(s, publisherName)) {
      candidates.push(s);
    }
  };

  for (const re of [
    /<a class="book-author"[^>]*>([^<]+)/gi,
    /class="artist_wrapper"[^>]*>([^<]+)/gi,
    /<p class="author"[^>]*>\s*(?:<a[^>]*>)?([^<]+)/gi,
    /class="publication__overlay--author"[^>]*>([^<]+)/gi,
    /itemprop="author"[^>]*content="([^"]+)"/gi,
    /itemprop="author"[^>]*>\s*(?:<a[^>]*>)?([^<]+)/gi,
    /property="books:author" content="([^"]+)"/gi,
    /"@type"\s*:\s*"Person"\s*,\s*"name"\s*:\s*"([^"]+)"/gi,
    /<meta\s+name="author"\s+content="([^"]+)"/gi,
    /Author:\s*<\/[^>]+>\s*<[^>]+>([^<]+)/gi,
    /"author"\s*:\s*"([^"]+)"/gi,
    /edited by\s+([A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+(?:\s+[A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+){0,3})/giu,
    /collection from\s+([A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+(?:\s+[A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+){1,3})/giu,
  ]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      let v = m[1];
      // Prototype: "ed. Bekki Berriman" / "Marie Jacotey, Rachael Allen"
      v = v.replace(/^ed\.\s*/i, "").replace(/,\s*/g, " and ").trim();
      push(v);
    }
  }

  const titleTag = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  if (titleTag) {
    const by = titleTag.match(/\s+by\s+([^|<]+)/i);
    if (by) push(by[1]);
    const from = titleTag.match(/\sfrom\s+([^|<]+?)(?:\s+-\s+|$)/i);
    if (from) push(from[1]);
  }

  const og = html.match(/property="og:title" content="([^"]+)"/i)?.[1];
  if (og) {
    const by = og.match(/\s+by\s+([^|<]+)/i);
    if (by) push(by[1]);
    const from = og.match(/\sfrom\s+([^|<]+?)(?:\s+-\s+|$)/i);
    if (from) push(from[1]);
  }

  const seen = new Set<string>();
  for (const c of candidates) {
    const k = c.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    return c;
  }
  return null;
}

/** Charco (and similar) store Author: / Editor: in Shopify product tags. */
function authorFromShopifyJson(
  jsonText: string,
  publisherName: string | null
): string | null {
  try {
    const data = JSON.parse(jsonText) as {
      product?: { tags?: string | string[]; vendor?: string; title?: string };
    };
    const rawTags = data.product?.tags;
    const tags = Array.isArray(rawTags) ? rawTags.join(", ") : rawTags || "";
    const tagAuthor = tags.match(/(?:^|,\s*)Author:\s*([^,]+)/i);
    if (tagAuthor) {
      const a = stripRoleSuffix(tagAuthor[1]);
      if (looksLikePersonName(a) && !isBadAuthor(a, publisherName)) return a;
    }
    // Anthologies: join Editor: tags
    const editors = [...tags.matchAll(/(?:^|,\s*)Editor:\s*([^,]+)/gi)].map(
      (m) => m[1].trim()
    );
    if (editors.length) {
      const a = editors.join(" and ");
      if (looksLikePersonName(a) && !isBadAuthor(a, publisherName)) return a;
    }
    const title = data.product?.title || "";
    const embed = authorFromTitleEmbed(title, publisherName);
    if (embed) return embed.author;
  } catch {
    /* ignore */
  }
  return null;
}

async function authorFromOpenLibrary(
  title: string,
  isbn13: string | null,
  publisherName: string | null
): Promise<string | null> {
  const tryQuery = async (q: string, requireIsbn: boolean) => {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8&fields=title,author_name,isbn,publisher`;
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      docs?: Array<{
        title?: string;
        author_name?: string[];
        isbn?: string[];
      }>;
    };
    for (const d of data.docs || []) {
      const isbnHit =
        !!isbn13 &&
        (d.isbn || []).some((x) => x.replace(/-/g, "") === isbn13);
      if (requireIsbn && !isbnHit) continue;
      if (!requireIsbn && !isbnHit && !titlesMatch(title, d.title || "")) {
        continue;
      }
      const author = (d.author_name || []).join(", ");
      if (looksLikePersonName(author) && !isBadAuthor(author, publisherName)) {
        return author;
      }
    }
    return null;
  };

  if (isbn13) {
    const hit = await tryQuery(`isbn:${isbn13}`, true);
    if (hit) return hit;
    await sleep(200);
  }
  const hit2 = await tryQuery(`title:${title}`, false);
  return hit2;
}

async function authorFromGoogleBooks(
  title: string,
  isbn13: string | null,
  publisherName: string | null
): Promise<string | null> {
  const q = isbn13 ? `isbn:${isbn13}` : `intitle:"${title}"`;
  try {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=5`;
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 429) return null;
    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: Array<{
        volumeInfo?: {
          title?: string;
          authors?: string[];
          industryIdentifiers?: Array<{ type: string; identifier: string }>;
        };
      }>;
    };
    for (const item of data.items || []) {
      const info = item.volumeInfo || {};
      const ids = (info.industryIdentifiers || []).map((x) =>
        x.identifier.replace(/-/g, "")
      );
      const isbnHit = !!isbn13 && ids.includes(isbn13);
      if (isbn13 && !isbnHit) continue;
      if (!isbn13 && !titlesMatch(title, info.title || "")) continue;
      const author = (info.authors || []).join(", ");
      if (looksLikePersonName(author) && !isBadAuthor(author, publisherName)) {
        return author;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function authorFromDescription(
  desc: string,
  publisherName: string | null
): string | null {
  if (!desc || desc.length < 20) return null;
  const by = desc.match(
    /(?:^|[.!?]\s)(?:In this|In her|In his)?(?:.*?)\bby\s+([A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+(?:\s+[A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+){1,3})\b/u
  );
  if (
    by &&
    looksLikePersonName(by[1]) &&
    !isBadAuthor(by[1], publisherName)
  ) {
    return by[1];
  }
  const verb = desc.match(
    /^([A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+(?:\s+[A-ZÀ-ÖØ-Þ][\p{L}'’.\-]+){1,3})\s+(?:recounts|delivers|explores|returns|tells|writes|offers|presents|follows)\b/u
  );
  if (
    verb &&
    looksLikePersonName(verb[1]) &&
    !isBadAuthor(verb[1], publisherName)
  ) {
    return verb[1];
  }
  return null;
}

async function resolveAuthor(book: BookRow): Promise<{
  author: string | null;
  method: string;
  cleanTitle?: string;
}> {
  const embed = authorFromTitleEmbed(book.title, book.publisher_name);
  if (embed) {
    return {
      author: embed.author,
      method: "title_embed",
      cleanTitle: embed.cleanTitle,
    };
  }

  if (book.publisher_url) {
    // Prefer Shopify .json for product pages (Author: tags)
    const shopifyJsonUrl = book.publisher_url.match(
      /^(https?:\/\/[^/]+\/products\/[^/?#]+)/i
    );
    if (shopifyJsonUrl) {
      const json = await fetchText(shopifyJsonUrl[1] + ".json");
      if (json) {
        const a = authorFromShopifyJson(json, book.publisher_name);
        if (a) return { author: a, method: "shopify_tags" };
      }
      await sleep(120);
    }

    // Only scrape HTML on product/book pages — site roots list many authors.
    const productPage =
      /\/(products?|books?|publication)\//i.test(book.publisher_url) ||
      /\/product\//i.test(book.publisher_url);
    if (productPage) {
      const html = await fetchText(book.publisher_url);
      if (html) {
        const a = authorFromHtml(html, book.publisher_name);
        if (a) return { author: a, method: "publisher_url" };
      }
      await sleep(180);
    }
  }

  try {
    const ol = await authorFromOpenLibrary(
      book.title,
      book.isbn13,
      book.publisher_name
    );
    if (ol) return { author: ol, method: "openlibrary" };
  } catch {
    /* continue */
  }
  await sleep(220);

  const gb = await authorFromGoogleBooks(
    book.title,
    book.isbn13,
    book.publisher_name
  );
  if (gb) return { author: gb, method: "googlebooks" };

  const d = authorFromDescription(book.description || "", book.publisher_name);
  if (d) return { author: d, method: "description" };

  return { author: null, method: "unresolved" };
}

async function main() {
  migrate();
  const sqlite = getSqlite();
  const rows = sqlite
    .prepare(
      `SELECT id, title, author, publisher_name, publisher_url, isbn13, description
       FROM books`
    )
    .all() as BookRow[];

  // Pass 1: clean translator-prefixed titles (authors usually already correct)
  const titleCleaned: Array<{ id: string; from: string; to: string }> = [];
  const updateTitle = sqlite.prepare(
    `UPDATE books SET title = ?, updated_at = strftime('%s','now') WHERE id = ?`
  );
  for (const r of rows) {
    const cleaned = cleanTranslatorTitle(r.title);
    if (cleaned.changed && cleaned.title !== r.title) {
      updateTitle.run(cleaned.title, r.id);
      titleCleaned.push({ id: r.id, from: r.title, to: cleaned.title });
      r.title = cleaned.title;
    }
  }
  console.log(`Cleaned ${titleCleaned.length} translator-prefixed titles`);

  const bad = rows.filter((r) => isBadAuthor(r.author, r.publisher_name));
  console.log(`Scanning ${rows.length} books; ${bad.length} need author repair`);

  const fixed: Array<{
    id: string;
    title: string;
    from: string;
    to: string;
    method: string;
  }> = [];
  const unresolved: Array<{
    id: string;
    title: string;
    author: string;
    publisher_name: string | null;
    publisher_url: string | null;
    isbn13: string | null;
  }> = [];

  const update = sqlite.prepare(
    `UPDATE books SET author = ?, updated_at = strftime('%s','now') WHERE id = ?`
  );

  bad.sort((a, b) =>
    norm(a.publisher_name).localeCompare(norm(b.publisher_name))
  );

  for (let i = 0; i < bad.length; i++) {
    const book = bad[i];
    process.stdout.write(
      `[${i + 1}/${bad.length}] ${book.title.slice(0, 48)}… `
    );
    const { author, method, cleanTitle } = await resolveAuthor(book);
    if (author) {
      update.run(author, book.id);
      if (cleanTitle && cleanTitle !== book.title) {
        updateTitle.run(cleanTitle, book.id);
        titleCleaned.push({
          id: book.id,
          from: book.title,
          to: cleanTitle,
        });
      }
      fixed.push({
        id: book.id,
        title: cleanTitle || book.title,
        from: book.author,
        to: author,
        method,
      });
      console.log(`→ ${author} (${method})`);
    } else {
      unresolved.push({
        id: book.id,
        title: book.title,
        author: book.author,
        publisher_name: book.publisher_name,
        publisher_url: book.publisher_url,
        isbn13: book.isbn13,
      });
      console.log("UNRESOLVED");
    }
    await sleep(100);
  }

  // Re-scan residual bad authors after repair
  const after = sqlite
    .prepare(
      `SELECT id, title, author, publisher_name FROM books`
    )
    .all() as BookRow[];
  const stillBad = after.filter((r) =>
    isBadAuthor(r.author, r.publisher_name)
  );

  const report = {
    scanned: rows.length,
    titlesCleaned: titleCleaned.length,
    flagged: bad.length,
    fixed: fixed.length,
    unresolved: unresolved.length,
    residualBad: stillBad.length,
    byMethod: fixed.reduce(
      (acc, f) => {
        acc[f.method] = (acc[f.method] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ),
    samples: fixed.slice(0, 50),
    titleCleanSamples: titleCleaned.slice(0, 20),
    unresolvedSamples: unresolved.slice(0, 80),
    residualSamples: stillBad.slice(0, 40).map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      publisher_name: r.publisher_name,
    })),
  };
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(`\nFixed ${fixed.length} / ${bad.length}. Residual bad: ${stillBad.length}. Report: ${REPORT}`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
