"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { TreeBook } from "./types";
import { buyLinks } from "@/lib/books/buy";
import { BookCover } from "@/components/book/BookCover";
import { displayTitle } from "@/lib/recommend/similarity";
import { hoverExpand, springFloat, springSoft, tapSoft, tweenFade } from "./motion";
import { Marks } from "@/components/ui/marks";

type Props = {
  book: TreeBook;
  reason?: string;
  buy?: { bookshop: string; publisher: string | null };
  onClose: () => void;
  onExpand: () => void;
};

function cleanBlurb(raw: string): string {
  const text = raw
    .replace(/^\s*synopsis\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 260) return text;
  return `${text.slice(0, 260).replace(/\s+\S*$/, "")}…`;
}

function cleanAuthor(author: string): string {
  return author.replace(/\s*\(ePub\)\s*/gi, "").trim();
}

export function BookFloat({ book, reason, buy, onClose, onExpand }: Props) {
  const reduced = !!useReducedMotion();
  const title = displayTitle(book.title);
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
        aria-label={title}
        layoutId={reduced ? undefined : `book-shell-${book.id}`}
        initial={reduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? undefined : { opacity: 0, y: 12, scale: 0.985 }}
        transition={springFloat}
      >
        <button
          type="button"
          className="float-close"
          onClick={onClose}
          aria-label="Close"
        >
          {Marks.closeWord}
        </button>
        <div className="float-scroll">
          <div className="float-layout">
            <motion.div
              className="float-cover-wrap"
              layoutId={reduced ? undefined : `book-cover-${book.id}`}
            >
              <BookCover
                title={book.title}
                author={book.author}
                coverUrl={book.coverUrl}
                size="float"
              />
            </motion.div>
            <div className="float-body">
              <h2>{title}</h2>
              <p className="float-author">{cleanAuthor(book.author)}</p>
              {book.publisherName && (
                <p className="float-pub">{book.publisherName}</p>
              )}
              {book.description && (
                <p className="float-desc">{cleanBlurb(book.description)}</p>
              )}
              {reason && <p className="float-why">{reason}</p>}
            </div>
          </div>
        </div>
        <div className="float-footer">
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
            whileHover={reduced ? undefined : hoverExpand}
            whileTap={reduced ? undefined : tapSoft}
            transition={springSoft}
          >
            Open full page
          </motion.button>
        </div>
      </motion.aside>
    </motion.div>
  );
}
