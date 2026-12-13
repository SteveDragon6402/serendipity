/**
 * Fix catalogue authors where author is missing, unknown, or is the publisher.
 * Updates SQLite only (scores untouched). Re-export snapshot after success.
 *
 * Resolution order:
 *  1) publisher_url HTML (book-author / itemprop / "Title by Author")
 *  2) Open Library — ISBN exact, else strict title match
 *  3) Google Books — ISBN exact, else strict title match
 *  4) Description heuristics (conservative)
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
  // Allow subtitle differences: "Shame" vs "Shame: A Novel"
  if (x.startsWith(y + " ") || y.startsWith(x + " ")) return true;
  // High token overlap for longer titles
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
  if (n.split(/\s+/).length === 1 && n.length < 12) return true; // "Prototype"
  return false;
}

function looksLikePersonName(name: string): boolean {
  const n = norm(name)
    .replace(/^by\s+/i, "")
    .replace(/\s*\(.*\)\s*$/, "")
    .trim();
  if (!n || n.length < 4 || n.length > 90) return false;
  if (UNKNOWNISH.has(n.toLowerCase())) return false;
  if (isPressName(n)) return false;
  if (/https?:|www\.|@|ISBN|978\d/i.test(n)) return false;
  const parts = n.split(/\s+/);
  if (parts.length < 2 || parts.length > 6) return false;
  // Require at least two name-like tokens
  const ok = parts.every((p) =>
    /^[\p{L}][\p{L}\p{M}'’.\-]*$/u.test(p.replace(/\.$/, ""))
  );
  return ok;
}

function isBadAuthor(author: string, publisherName: string | null): boolean {
  const a = norm(author);
  const p = norm(publisherName);
  if (!a || UNKNOWNISH.has(a.toLowerCase())) return true;
  if (p && a.toLowerCase() === p.toLowerCase()) return true;
  if (isPressName(a)) return true;
  if (p && a.toLowerCase().includes(p.toLowerCase().slice(0, 10))) return true;
  return false;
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
    let s = raw
      .replace(/&amp;/g, "&")
      .replace(/&#039;/g, "'")
      .replace(/&rsquo;|&lsquo;|&#8217;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    s = s.replace(/^(by|author|written by)\s*[:|]?\s*/i, "").trim();
    s = s.replace(/\s*[|].*$/, "").trim();
    if (looksLikePersonName(s) && !isBadAuthor(s, publisherName)) {
      candidates.push(s);
    }
  };

  // High-precision selectors first
  for (const re of [
    /<a class="book-author"[^>]*>([^<]+)/gi,
    /<p class="author"[^>]*>\s*(?:<a[^>]*>)?([^<]+)/gi,
    /class="publication__overlay--author"[^>]*>([^<]+)/gi,
    /itemprop="author"[^>]*content="([^"]+)"/gi,
    /itemprop="author"[^>]*>\s*(?:<a[^>]*>)?([^<]+)/gi,
    /property="books:author" content="([^"]+)"/gi,
    /"@type"\s*:\s*"Person"\s*,\s*"name"\s*:\s*"([^"]+)"/gi,
    /<meta\s+name="author"\s+content="([^"]+)"/gi,
  ]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) push(m[1]);
  }

  const titleTag = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  if (titleTag) {
    const by = titleTag.match(/\s+by\s+([^|<]+)/i);
    if (by) push(by[1]);
  }

  const og = html.match(/property="og:title" content="([^"]+)"/i)?.[1];
  if (og) {
    const by = og.match(/\s+by\s+([^|<]+)/i);
    if (by) push(by[1]);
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
        volumeInfo?: { title?: string; authors?: string[]; industryIdentifiers?: Array<{ type: string; identifier: string }> };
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
  // "by Annie Ernaux" near start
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
  // "Annie Ernaux recounts"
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
}> {
  if (book.publisher_url) {
    const html = await fetchText(book.publisher_url);
    if (html) {
      const a = authorFromHtml(html, book.publisher_name);
      if (a) return { author: a, method: "publisher_url" };
    }
    await sleep(180);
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
    const { author, method } = await resolveAuthor(book);
    if (author) {
      update.run(author, book.id);
      fixed.push({
        id: book.id,
        title: book.title,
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
      });
      console.log("UNRESOLVED");
    }
    await sleep(120);
  }

  const report = {
    scanned: rows.length,
    flagged: bad.length,
    fixed: fixed.length,
    unresolved: unresolved.length,
    byMethod: fixed.reduce(
      (acc, f) => {
        acc[f.method] = (acc[f.method] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ),
    samples: fixed.slice(0, 50),
    unresolvedSamples: unresolved.slice(0, 60),
  };
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(`\nFixed ${fixed.length} / ${bad.length}. Report: ${REPORT}`);
  closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
