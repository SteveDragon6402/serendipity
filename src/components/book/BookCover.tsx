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
              radial-gradient(ellipse 70% 48% at 78% 12%, hsl(${(hue + 22) % 360} 38% 58% / 0.28), transparent 58%),
              radial-gradient(ellipse 85% 60% at 12% 92%, hsl(${(hue + 195) % 360} 22% 18% / 0.45), transparent 52%),
              linear-gradient(162deg,
                hsl(${hue} 26% 34%) 0%,
                hsl(${(hue + 12) % 360} 24% 24%) 48%,
                hsl(${(hue + 28) % 360} 18% 14%) 100%)`,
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
            Serendipity press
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
