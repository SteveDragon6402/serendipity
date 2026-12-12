"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { displayTitle } from "@/lib/recommend/similarity";

type Props = {
  title: string;
  author: string;
  coverUrl?: string | null;
  className?: string;
  /** Prefer taller tree covers vs float/fullscreen */
  size?: "tree" | "float" | "hero";
};

/** Stable hue from title — for typographic fallback covers only. */
function hueFrom(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return h % 360;
}

function cleanAuthor(author: string): string {
  return author.replace(/\s*\(ePub\)\s*/gi, "").trim();
}

/**
 * Cover as a tactile object. Real art when available;
 * otherwise an elegant typographic plate — never a grey box.
 */
export function BookCover({
  title,
  author,
  coverUrl,
  className = "",
  size = "tree",
}: Props) {
  const [failed, setFailed] = useState(false);
  const showImg = !!coverUrl && !failed && coverUrl !== "/cover-fallback.svg";
  const label = useMemo(() => displayTitle(title), [title]);
  const byline = useMemo(() => cleanAuthor(author), [author]);
  const hue = useMemo(() => hueFrom(label), [label]);
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  const folio = String((hue % 89) + 11).padStart(2, "0");
  const paperShift = (hue % 7) - 3;

  return (
    <div
      className={`book-cover book-cover--${size} ${className}`}
      data-fallback={!showImg || undefined}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl!}
          alt=""
          className="book-cover__img"
          onError={() => setFailed(true)}
          onLoad={(e) => {
            const img = e.target as HTMLImageElement;
            if (img.naturalWidth <= 2) setFailed(true);
          }}
        />
      ) : (
        <div
          className="book-cover__typo"
          style={
            {
              "--plate-hue": String(hue),
              background: `
              radial-gradient(ellipse 55% 42% at 82% 8%, hsl(${(hue + 28) % 360} 42% 62% / 0.22), transparent 62%),
              radial-gradient(ellipse 70% 48% at 18% 18%, hsl(${(hue + 8) % 360} 18% 72% / 0.1), transparent 55%),
              radial-gradient(ellipse 90% 58% at 10% 94%, hsl(${(hue + 200) % 360} 24% 14% / 0.55), transparent 58%),
              linear-gradient(168deg,
                hsl(${hue} ${26 + paperShift}% ${36 + paperShift}%) 0%,
                hsl(${(hue + 14) % 360} 22% ${26 + paperShift}%) 42%,
                hsl(${(hue + 32) % 360} 16% ${13 + Math.max(0, paperShift)}%) 100%)`,
            } as CSSProperties
          }
        >
          <span className="book-cover__deckle" aria-hidden />
          <span className="book-cover__grain" aria-hidden />
          <span className="book-cover__plate-band" aria-hidden />
          <span className="book-cover__colophon" aria-hidden />
          <span className="book-cover__rule" aria-hidden />
          <span className="book-cover__mark" aria-hidden>
            {initials.slice(0, 1)}
          </span>
          <span className="book-cover__press" aria-hidden>
            Serendipity press · plate {folio}
          </span>
          <span className="book-cover__folio" aria-hidden>
            {folio}
          </span>
          <span className="book-cover__title">{label}</span>
          <span className="book-cover__author">{byline || "—"}</span>
        </div>
      )}
      <span className="book-cover__sheen" aria-hidden />
      <span className="book-cover__edge" aria-hidden />
    </div>
  );
}
