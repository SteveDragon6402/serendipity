"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { TreeBook } from "./types";
import { buyLinks } from "@/lib/books/buy";
import { springFloat, springSoft, tweenFade } from "./motion";

type Props = {
  book: TreeBook;
  reason?: string;
  buy?: { bookshop: string; publisher: string | null };
  onClose: () => void;
  onExpand: () => void;
};

export function BookFloat({ book, reason, buy, onClose, onExpand }: Props) {
  const reduced = !!useReducedMotion();
  const links =
    buy ||
    buyLinks({
      title: book.title,
      author: book.author,
      isbn13: book.isbn13,
      publisherUrl: book.publisherUrl,
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="float-root"
      role="presentation"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={tweenFade}
    >
      <motion.button
        type="button"
        className="float-backdrop"
        aria-label="Close"
        onClick={onClose}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={tweenFade}
      />
      <motion.aside
        className="float-card"
        role="dialog"
        aria-modal="true"
        aria-label={book.title}
        layoutId={reduced ? undefined : `book-shell-${book.id}`}
        initial={reduced ? false : { opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? undefined : { opacity: 0, y: 10, scale: 0.985 }}
        transition={springFloat}
      >
        <button type="button" className="float-close" onClick={onClose}>
          Esc
        </button>
        <div className="float-layout">
          <motion.div
            className="float-cover"
            layoutId={reduced ? undefined : `book-cover-${book.id}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={book.coverUrl || "/cover-fallback.svg"}
              alt=""
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/cover-fallback.svg";
              }}
              onLoad={(e) => {
                const img = e.target as HTMLImageElement;
                if (img.naturalWidth <= 2) img.src = "/cover-fallback.svg";
              }}
            />
          </motion.div>
          <div className="float-body">
            <p className="eyebrow">
              {book.genre} · {book.subgenre}
            </p>
            <h2>{book.title}</h2>
            <p className="float-author">{book.author}</p>
            {book.publisherName && (
              <p className="muted">{book.publisherName}</p>
            )}
            {book.description && (
              <p className="float-desc">
                {book.description.length > 280
                  ? `${book.description.slice(0, 280)}…`
                  : book.description}
              </p>
            )}
            {reason && (
              <p className="float-why">
                <span className="eyebrow">Why here</span>
                {reason}
              </p>
            )}
            <div className="buy-row">
              <a
                className="buy-btn"
                href={links.bookshop}
                target="_blank"
                rel="noreferrer"
              >
                Bookshop.org UK
              </a>
              {links.publisher && (
                <a
                  className="buy-btn buy-btn--ghost"
                  href={links.publisher}
                  target="_blank"
                  rel="noreferrer"
                >
                  Publisher
                </a>
              )}
            </div>
            <motion.button
              type="button"
              className="float-expand"
              onClick={onExpand}
              whileHover={reduced ? undefined : { y: -1 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              transition={springSoft}
            >
              Expand full page
            </motion.button>
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}
