"use client";

import { useMemo, useState } from "react";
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
          style={{
            background: `
              radial-gradient(90% 70% at 80% 0%, hsl(${(hue + 40) % 360} 40% 34% / 0.35), transparent 60%),
              radial-gradient(120% 80% at 12% 8%, hsl(${hue} 38% 30% / 0.5), transparent 55%),
              linear-gradient(168deg,
                hsl(${hue} 28% 17%) 0%,
                hsl(${(hue + 24) % 360} 34% 11%) 52%,
                hsl(${(hue + 52) % 360} 24% 8%) 100%)`,
          }}
        >
          <span className="book-cover__rule" aria-hidden />
          <span className="book-cover__mark" aria-hidden>
            {initials}
          </span>
          <span className="book-cover__press" aria-hidden>
            Serendipity
          </span>
          <span className="book-cover__title">{label}</span>
          <span className="book-cover__author">{byline}</span>
        </div>
      )}
      <span className="book-cover__sheen" aria-hidden />
      <span className="book-cover__edge" aria-hidden />
    </div>
  );
}
