"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { VIBE_DIMENSIONS } from "@/lib/taxonomy/vibes";
import type { TreeBook } from "./types";
import { buyLinks } from "@/lib/books/buy";
import { BookCover } from "@/components/book/BookCover";
import { springSoft, tweenSoft } from "./motion";
import { GlyphArrowLeft, Mark, Marks } from "@/components/ui/marks";

type Props = {
  bookId: string;
  fallback?: TreeBook;
  reason?: string;
  onBack: () => void;
};

type Deep = {
  book: TreeBook & {
    vibes: Record<string, number>;
    traits: string[];
    receptionSummary?: string | null;
  };
  buy: { bookshop: string; publisher: string | null };
};

export function BookFullscreen({ bookId, fallback, reason, onBack }: Props) {
  const [data, setData] = useState<Deep | null>(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const reduced = !!useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setFetchFailed(false);
    fetch(`/api/books/${bookId}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("load failed");
        return r.json();
      })
      .then((json) => {
        if (cancelled) return;
        const b = json.book || json;
        setData({
          book: {
            id: b.id,
            title: b.title,
            author: b.author,
            genre: b.genre,
            subgenre: b.subgenre,
            coverUrl: b.coverUrl,
            publisherName: b.publisherName,
            publisherUrl: b.publisherUrl,
            description: b.description,
            isbn13: b.isbn13,
            traits: b.traits || [],
            vibes: b.vibes || {},
            receptionSummary: b.receptionSummary,
            themeKey: b.themeKey,
            indie: b.indie,
          },
          buy:
            b.buy ||
            buyLinks({
              title: b.title,
              author: b.author,
              isbn13: b.isbn13,
              publisherUrl: b.publisherUrl,
            }),
        });
      })
      .catch(() => {
        if (cancelled) return;
        if (fallback) {
          setData({
            book: {
              ...fallback,
              vibes: fallback.vibes || {},
              traits: fallback.traits || [],
            },
            buy: buyLinks(fallback),
          });
        } else {
          setFetchFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [bookId, fallback]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  const book = data?.book ?? fallback;
  const links = data?.buy ?? (fallback ? buyLinks(fallback) : undefined);
  const awaitingDeep = !data && !!fallback && !fetchFailed;

  return (
    <div className="fs-root" role="dialog" aria-modal="true" aria-busy={awaitingDeep || undefined}>
      <header className="fs-top">
        <button type="button" className="fs-back" onClick={onBack}>
          <Mark className="serp-glyph serp-glyph--inline">
            <GlyphArrowLeft width={14} height={14} />
          </Mark>
          {Marks.backWord}
        </button>
      </header>

      {!book && (
        <div className="fs-scroll">
          <div className="fs-loading" aria-live="polite">
            <div className="fs-loading__plate" aria-hidden>
              <span className="fs-loading__rule" />
              <span className="fs-loading__mark">S</span>
              <span className="fs-loading__press">Serendipity press</span>
            </div>
            <div className="fs-loading__copy">
              <p className="loading-line loading-line--pulse">Opening the folio…</p>
              {fetchFailed && (
                <p className="muted">This page could not be gathered. Try Back.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {book && (
        <>
          <div className="fs-scroll">
            <div className="fs-grid">
              <motion.div
                className="fs-cover-wrap"
                layoutId={reduced ? undefined : `book-cover-${bookId}`}
              >
                <BookCover
                  title={book.title}
                  author={book.author}
                  coverUrl={book.coverUrl}
                  size="hero"
                />
              </motion.div>
              <motion.div
                className="fs-main"
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...tweenSoft, delay: reduced ? 0 : 0.08 }}
              >
                <h1>{book.title}</h1>
                <p className="fs-author">{book.author}</p>
                {book.publisherName && (
                  <p className="fs-pub">
                    {links?.publisher ? (
                      <a href={links.publisher} target="_blank" rel="noreferrer">
                        {book.publisherName}
                      </a>
                    ) : (
                      book.publisherName
                    )}
                  </p>
                )}
                {book.description && <p className="fs-desc">{book.description}</p>}
                {reason && <p className="float-why">{reason}</p>}

                {awaitingDeep && (
                  <p className="loading-line loading-line--pulse fs-gathering" aria-live="polite">
                    Gathering feel…
                  </p>
                )}

                {data && (
                  <section className="fs-vibes">
                    <h2>Feel</h2>
                    <ul className="vibe-bars">
                      {VIBE_DIMENSIONS.map((d, i) => {
                        const v = Math.round(data.book.vibes?.[d.id] ?? 50);
                        return (
                          <motion.li
                            key={d.id}
                            initial={reduced ? false : { opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              ...tweenSoft,
                              delay: reduced ? 0 : 0.1 + i * 0.025,
                            }}
                          >
                            <div className="vibe-bars__labels">
                              <span>{d.left}</span>
                              <span>{d.right}</span>
                            </div>
                            <div className="vibe-bars__track">
                              <motion.div
                                className="vibe-bars__thumb"
                                initial={reduced ? false : { left: "50%" }}
                                animate={{ left: `${v}%` }}
                                transition={springSoft}
                              />
                            </div>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {data && data.book.traits && data.book.traits.length > 0 && (
                  <section>
                    <h2>Traits</h2>
                    <ul className="trait-list">
                      {data.book.traits.map((t) => (
                        <li key={t}>{t.replace(/-/g, " ")}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </motion.div>
            </div>
          </div>

          {links && (
            <div className="fs-footer">
              <div className="buy-row">
                <a
                  className="buy-btn"
                  href={links.bookshop}
                  target="_blank"
                  rel="noreferrer"
                >
                  Buy on Bookshop.org UK
                </a>
                {links.publisher && (
                  <a
                    className="buy-btn buy-btn--ghost"
                    href={links.publisher}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Publisher page
                  </a>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
