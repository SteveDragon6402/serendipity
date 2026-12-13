/** Decode common HTML entities that leak into catalogue title/URL fields. */
export function decodeBasicEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#0*39;/g, "'")
    .replace(/&#x0*27;/gi, "'")
    .replace(/&#(\d+);/g, (_, n: string) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => {
      const code = parseInt(n, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    });
}

export function slugifyTitle(title: string): string {
  return decodeBasicEntities(title)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeHttpUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  const decoded = decodeBasicEntities(raw).trim();
  if (!decoded) return null;
  try {
    const url = new URL(decoded);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function isBareOrigin(url: URL): boolean {
  return url.pathname === "/" || url.pathname === "";
}

/** True when the path already points at a specific book/product page. */
function isDeepBookPath(pathname: string): boolean {
  return /\/(books?|products?)\/[^/]+/i.test(pathname);
}

/** Known press URL templates that accept a title slug. */
const BOOK_PATH_BY_HOST: Record<string, (slug: string) => string> = {
  "fitzcarraldoeditions.com": (slug) =>
    `https://fitzcarraldoeditions.com/books/${slug}/`,
  "www.fitzcarraldoeditions.com": (slug) =>
    `https://fitzcarraldoeditions.com/books/${slug}/`,
  "charcopress.com": (slug) => `https://charcopress.com/products/${slug}`,
  "www.charcopress.com": (slug) => `https://charcopress.com/products/${slug}`,
  "www.peirenepress.com": (slug) =>
    `https://www.peirenepress.com/book/${slug}/`,
  "peirenepress.com": (slug) => `https://www.peirenepress.com/book/${slug}/`,
};

/** On-site search when we cannot build a reliable product URL. */
const SITE_SEARCH_BY_HOST: Record<string, (query: string) => string> = {
  "fitzcarraldoeditions.com": (q) =>
    `https://fitzcarraldoeditions.com/?s=${encodeURIComponent(q)}`,
  "www.fitzcarraldoeditions.com": (q) =>
    `https://fitzcarraldoeditions.com/?s=${encodeURIComponent(q)}`,
  "www.andotherstories.org": (q) =>
    `https://www.andotherstories.org/?s=${encodeURIComponent(q)}`,
  "andotherstories.org": (q) =>
    `https://www.andotherstories.org/?s=${encodeURIComponent(q)}`,
  "prototypepublishing.co.uk": (q) =>
    `https://prototypepublishing.co.uk/?q=${encodeURIComponent(q)}`,
  "www.prototypepublishing.co.uk": (q) =>
    `https://prototypepublishing.co.uk/?q=${encodeURIComponent(q)}`,
  "www.galleybeggar.co.uk": (q) =>
    `https://www.galleybeggar.co.uk/?s=${encodeURIComponent(q)}`,
  "galleybeggar.co.uk": (q) =>
    `https://www.galleybeggar.co.uk/?s=${encodeURIComponent(q)}`,
  "www.peirenepress.com": (q) =>
    `https://www.peirenepress.com/?s=${encodeURIComponent(q)}`,
  "peirenepress.com": (q) =>
    `https://www.peirenepress.com/?s=${encodeURIComponent(q)}`,
  "charcopress.com": (q) =>
    `https://charcopress.com/search?type=product&q=${encodeURIComponent(q)}`,
  "www.charcopress.com": (q) =>
    `https://charcopress.com/search?type=product&q=${encodeURIComponent(q)}`,
  "deadinkbooks.com": (q) =>
    `https://deadinkbooks.com/search?type=product&q=${encodeURIComponent(q)}`,
  "www.deadinkbooks.com": (q) =>
    `https://deadinkbooks.com/search?type=product&q=${encodeURIComponent(q)}`,
  "www.saltpublishing.com": (q) =>
    `https://www.saltpublishing.com/search?type=product&q=${encodeURIComponent(q)}`,
  "saltpublishing.com": (q) =>
    `https://www.saltpublishing.com/search?type=product&q=${encodeURIComponent(q)}`,
  "www.influxpress.com": (q) =>
    `https://www.influxpress.com/?s=${encodeURIComponent(q)}`,
  "influxpress.com": (q) =>
    `https://www.influxpress.com/?s=${encodeURIComponent(q)}`,
  "dauntbookspublishing.co.uk": (q) =>
    `https://dauntbookspublishing.co.uk/?s=${encodeURIComponent(q)}`,
  "www.tiltedaxispress.com": (q) =>
    `https://www.tiltedaxispress.com/?s=${encodeURIComponent(q)}`,
  "tiltedaxispress.com": (q) =>
    `https://www.tiltedaxispress.com/?s=${encodeURIComponent(q)}`,
};

/**
 * Catalogue publisher_url values are often bare press homepages or broken
 * shallow paths. Prefer a real book page, then on-site search — never a dead
 * link or a useless homepage CTA labelled "Publisher page".
 */
export function resolvePublisherUrl(book: {
  title: string;
  author?: string | null;
  publisherUrl?: string | null;
}): string | null {
  const title = decodeBasicEntities(book.title || "").trim();
  const author = decodeBasicEntities(book.author || "").trim();
  const query = [title, author].filter(Boolean).join(" ");
  const slug = slugifyTitle(title);
  const url = sanitizeHttpUrl(book.publisherUrl);

  if (!url) return null;

  const host = url.hostname.toLowerCase();
  const search = SITE_SEARCH_BY_HOST[host];
  const bookPath = BOOK_PATH_BY_HOST[host];

  // And Other Stories: single-segment paths (missing /books/) 404.
  if (host.endsWith("andotherstories.org")) {
    if (isDeepBookPath(url.pathname)) return url.toString();
    return search ? search(query || title) : null;
  }

  if (isDeepBookPath(url.pathname)) return url.toString();

  if (isBareOrigin(url)) {
    if (bookPath && slug) return bookPath(slug);
    if (search && query) return search(query);
    // Generic last resort: origin search rather than a bare homepage CTA.
    if (query) return `${url.origin}/?s=${encodeURIComponent(query)}`;
    return null;
  }

  // Non-product shallow path on a known press — prefer search over a likely 404.
  if (search && query) return search(query);

  return url.toString();
}

/**
 * Build outbound buy links for a book.
 *
 * Catalogue ISBNs are frequently wrong, US-only, or tied to a different title.
 * Deep links like `uk.bookshop.org/book/{isbn}` therefore 404 or open the wrong
 * book. Title + author search is the reliable UK Bookshop entry point.
 *
 * Publisher URLs are repaired the same way: bare press homepages and broken
 * shallow paths become book pages or on-site search.
 */
export function buyLinks(book: {
  title: string;
  author: string;
  isbn13?: string | null;
  isbn10?: string | null;
  publisherUrl?: string | null;
}) {
  const title = decodeBasicEntities(book.title || "").trim();
  const author = decodeBasicEntities(book.author || "").trim();
  const keywords = [title, author].filter(Boolean).join(" ");
  const bookshop = `https://uk.bookshop.org/search?keywords=${encodeURIComponent(
    keywords || title || "book"
  )}`;

  return {
    bookshop,
    publisher: resolvePublisherUrl({
      title,
      author,
      publisherUrl: book.publisherUrl,
    }),
  };
}
