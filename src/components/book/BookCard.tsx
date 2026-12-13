"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BookCover } from "@/components/book/BookCover";

export type BookCardData = {
  id: string;
  title: string;
  author: string;
  coverUrl?: string | null;
  reason?: string;
  topVibes?: string[];
  publisherName?: string | null;
  themeKey?: string;
};

/**
 * Legacy list card — cover art via BookCover (ink-smudge plate when missing).
 * Prefer the tree + float flow in product; this remains for deep-view / older shells.
 */
export function BookCard({
  book,
  index = 0,
  href,
}: {
  book: BookCardData;
  index?: number;
  href?: string;
}) {
  const to = href || `/book/${book.id}`;
  return (
    <motion.article
      className="book-card"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link href={to} className="book-card__link">
        <div className="book-card__cover-wrap">
          <BookCover
            title={book.title}
            author={book.author}
            coverUrl={book.coverUrl}
            size="float"
            className="book-card__cover"
          />
        </div>
        <div className="book-card__body">
          <p className="book-card__index">0{index + 1}</p>
          <h3>{book.title}</h3>
          <p className="book-card__author">{book.author}</p>
          {book.publisherName && (
            <p className="book-card__pub">{book.publisherName}</p>
          )}
          {book.topVibes && book.topVibes.length > 0 && (
            <ul className="vibe-row">
              {book.topVibes.slice(0, 3).map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          )}
          {book.reason && <p className="book-card__reason">{book.reason}</p>}
        </div>
      </Link>
    </motion.article>
  );
}
