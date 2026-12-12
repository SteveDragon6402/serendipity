export interface ExternalBookHit {
  title: string;
  author: string;
  description?: string;
  isbn13?: string;
  isbn10?: string;
  year?: number | null;
  coverUrl?: string;
  openLibraryId?: string;
  googleBooksId?: string;
  genres?: string[];
  publisherName?: string;
  source: "openlibrary" | "googlebooks";
}

function yearFrom(value?: string | number | null): number | null {
  if (!value) return null;
  const m = String(value).match(/(19|20)\d{2}/);
  return m ? Number(m[0]) : null;
}

export async function searchOpenLibrary(query: string, limit = 5): Promise<ExternalBookHit[]> {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${limit}&fields=key,title,author_name,first_publish_year,isbn,cover_i,subject,publisher`;
  const res = await fetch(url, {
    headers: { "User-Agent": "SerendipityLocal/1.0 (indie book recs; local-only)" },
  });
  if (!res.ok) throw new Error(`Open Library search failed: ${res.status}`);
  const data = (await res.json()) as {
    docs?: Array<{
      key?: string;
      title?: string;
      author_name?: string[];
      first_publish_year?: number;
      isbn?: string[];
      cover_i?: number;
      subject?: string[];
      publisher?: string[];
    }>;
  };

  return (data.docs || []).map((d) => {
    const isbns = d.isbn || [];
    const isbn13 = isbns.find((x) => x.length === 13);
    const isbn10 = isbns.find((x) => x.length === 10);
    return {
      title: d.title || "Untitled",
      author: (d.author_name || ["Unknown"]).join(", "),
      year: d.first_publish_year ?? null,
      isbn13,
      isbn10,
      coverUrl: d.cover_i
        ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
        : undefined,
      openLibraryId: d.key,
      genres: (d.subject || []).slice(0, 8),
      publisherName: d.publisher?.[0],
      source: "openlibrary" as const,
    };
  });
}

export async function fetchOpenLibraryWork(workKey: string): Promise<{
  description?: string;
  subjects?: string[];
}> {
  const key = workKey.startsWith("/") ? workKey : `/works/${workKey}`;
  const res = await fetch(`https://openlibrary.org${key}.json`, {
    headers: { "User-Agent": "SerendipityLocal/1.0 (indie book recs; local-only)" },
  });
  if (!res.ok) return {};
  const data = (await res.json()) as {
    description?: string | { value?: string };
    subjects?: string[];
  };
  const description =
    typeof data.description === "string"
      ? data.description
      : data.description?.value;
  return { description, subjects: data.subjects };
}

export async function searchGoogleBooks(query: string, limit = 5): Promise<ExternalBookHit[]> {
  // Free tier works without a key at low volume; optional key via env
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const url =
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=${limit}` +
    (key ? `&key=${encodeURIComponent(key)}` : "");
  const res = await fetch(url, {
    headers: { "User-Agent": "SerendipityLocal/1.0 (indie book recs; local-only)" },
  });
  if (!res.ok) throw new Error(`Google Books search failed: ${res.status}`);
  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      volumeInfo?: {
        title?: string;
        authors?: string[];
        description?: string;
        publishedDate?: string;
        industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
        imageLinks?: { thumbnail?: string; smallThumbnail?: string };
        categories?: string[];
        publisher?: string;
      };
    }>;
  };

  return (data.items || []).map((item) => {
    const v = item.volumeInfo || {};
    const ids = v.industryIdentifiers || [];
    const isbn13 = ids.find((i) => i.type === "ISBN_13")?.identifier;
    const isbn10 = ids.find((i) => i.type === "ISBN_10")?.identifier;
    const cover = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail;
    return {
      title: v.title || "Untitled",
      author: (v.authors || ["Unknown"]).join(", "),
      description: v.description,
      year: yearFrom(v.publishedDate),
      isbn13,
      isbn10,
      coverUrl: cover?.replace("http://", "https://"),
      googleBooksId: item.id,
      genres: v.categories || [],
      publisherName: v.publisher,
      source: "googlebooks" as const,
    };
  });
}

export async function lookupExternalBook(query: string): Promise<ExternalBookHit | null> {
  const ol = await searchOpenLibrary(query, 3).catch(() => [] as ExternalBookHit[]);
  let best = ol[0] || null;
  if (best?.openLibraryId) {
    const work = await fetchOpenLibraryWork(best.openLibraryId).catch(
      () => ({}) as { description?: string; subjects?: string[] }
    );
    best = {
      ...best,
      description: work.description || best.description,
      genres: [...(best.genres || []), ...(work.subjects || [])].slice(0, 12),
    };
  }
  if (best?.description) return best;

  const gb = await searchGoogleBooks(query, 3).catch(() => [] as ExternalBookHit[]);
  if (!best) return gb[0] || null;
  if (gb[0]) {
    return {
      ...best,
      description: best.description || gb[0].description,
      coverUrl: best.coverUrl || gb[0].coverUrl,
      googleBooksId: gb[0].googleBooksId,
      isbn13: best.isbn13 || gb[0].isbn13,
      isbn10: best.isbn10 || gb[0].isbn10,
      genres: [...(best.genres || []), ...(gb[0].genres || [])].slice(0, 12),
    };
  }
  return best;
}
