"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useTheme } from "@/components/themes/ThemeProvider";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { BookCard } from "@/components/book/BookCard";
import { isThemeId, type ThemeId } from "@/lib/themes/definitions";

type DeepPayload = {
  themeKey: string;
  book: {
    id: string;
    title: string;
    author: string;
    description?: string | null;
    year?: number | null;
    coverUrl?: string | null;
    publisherName?: string | null;
    publisherUrl?: string | null;
    receptionSummary?: string | null;
    genres: string[];
    themes: string[];
    topVibes: string[];
    indie: boolean;
    isbn13?: string | null;
    buy: { bookshop: string; publisher: string | null };
  };
  related: Array<{
    id: string;
    title: string;
    author: string;
    coverUrl?: string | null;
    reason: string;
    topVibes?: string[];
    publisherName?: string | null;
    themeKey?: string;
  }>;
};

export function BookDeepView({ id }: { id: string }) {
  const { setTheme, theme } = useTheme();
  const [data, setData] = useState<DeepPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/books/${id}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Not found");
        if (!cancelled) {
          setData(json);
          if (isThemeId(json.themeKey)) setTheme(json.themeKey as ThemeId);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, setTheme]);

  return (
    <main className="page page--deep">
      <header className="topbar">
        <Link href="/" className="brand">
          Serendipity
        </Link>
        <div className="topbar__right">
          <SoundToggle />
          <span className="theme-pill">{theme.replace(/-/g, " ")}</span>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted loading-line">Opening the book…</p>}

      {data && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <section className="deep">
            <div className="deep__cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.book.coverUrl || "/cover-fallback.svg"}
                alt=""
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/cover-fallback.svg";
                }}
                onLoad={(e) => {
                  const img = e.target as HTMLImageElement;
                  if (img.naturalWidth <= 2 || img.naturalHeight <= 2) {
                    img.src = "/cover-fallback.svg";
                  }
                }}
              />
            </div>
            <div className="deep__content">
              <p className="eyebrow">
                {data.book.indie ? "Indie edition" : "Catalogue entry"}
                {data.book.year ? ` · ${data.book.year}` : ""}
              </p>
              <h1>{data.book.title}</h1>
              <p className="deep__author">{data.book.author}</p>
              {data.book.publisherName && (
                <p className="muted">
                  {data.book.publisherUrl ? (
                    <a href={data.book.publisherUrl} target="_blank" rel="noreferrer">
                      {data.book.publisherName}
                    </a>
                  ) : (
                    data.book.publisherName
                  )}
                </p>
              )}

              {data.book.description && (
                <p className="deep__desc">{data.book.description}</p>
              )}

              {data.book.receptionSummary && (
                <p className="deep__reception">
                  <span className="eyebrow">Reception</span>
                  {data.book.receptionSummary}
                </p>
              )}

              <div className="deep__tags">
                <div>
                  <p className="eyebrow">Vibes</p>
                  <ul className="vibe-row">
                    {data.book.topVibes.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                </div>
                {data.book.genres?.length > 0 && (
                  <div>
                    <p className="eyebrow">Genres</p>
                    <ul className="vibe-row vibe-row--quiet">
                      {data.book.genres.slice(0, 6).map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {data.book.themes?.length > 0 && (
                  <div>
                    <p className="eyebrow">Themes</p>
                    <ul className="vibe-row vibe-row--quiet">
                      {data.book.themes.slice(0, 6).map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="buy-row">
                <a
                  className="buy-btn"
                  href={data.book.buy.bookshop}
                  target="_blank"
                  rel="noreferrer"
                >
                  Buy on Bookshop.org UK
                </a>
                {data.book.buy.publisher && (
                  <a
                    className="buy-btn buy-btn--ghost"
                    href={data.book.buy.publisher}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Publisher page
                  </a>
                )}
              </div>
            </div>
          </section>

          <section className="deep__related">
            <p className="eyebrow">Keep exploring</p>
            <h2>Nearby in the web of vibes</h2>
            <div className="results__grid">
              {data.related.map((book, i) => (
                <BookCard
                  key={book.id}
                  index={i}
                  book={{
                    id: book.id,
                    title: book.title,
                    author: book.author,
                    coverUrl: book.coverUrl,
                    reason: book.reason,
                    topVibes: book.topVibes,
                    publisherName: book.publisherName,
                  }}
                />
              ))}
            </div>
          </section>
        </motion.div>
      )}
    </main>
  );
}
