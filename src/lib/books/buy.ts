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

function sanitizeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const decoded = decodeBasicEntities(raw).trim();
  if (!decoded) return null;
  try {
    const url = new URL(decoded);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Build outbound buy links for a book.
 *
 * Catalogue ISBNs are frequently wrong, US-only, or tied to a different title.
 * Deep links like `uk.bookshop.org/book/{isbn}` therefore 404 or open the wrong
 * book. Title + author search is the reliable UK Bookshop entry point.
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
    publisher: sanitizeHttpUrl(book.publisherUrl),
  };
}
