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

type PlateVars = CSSProperties & {
  "--plate-hue": string;
  "--smudge-a-x": string;
  "--smudge-a-y": string;
  "--smudge-b-x": string;
  "--smudge-b-y": string;
  "--smudge-c-x": string;
  "--smudge-c-y": string;
  "--ink-shift": string;
};

/**
 * Cover as a tactile object. Real art when available;
 * otherwise an elegant typographic ink-smudge press plate — never a grey box,
 * never an invented illustrated cover.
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

  /* Stable blotch positions from title hue — ink smudge, not decoration. */
  const plateStyle = useMemo((): PlateVars => {
    const a = hue;
    const b = (hue * 3 + 47) % 100;
    const c = (hue * 7 + 13) % 100;
    return {
      "--plate-hue": String(hue),
      "--smudge-a-x": `${18 + (a % 28)}%`,
      "--smudge-a-y": `${12 + (b % 22)}%`,
      "--smudge-b-x": `${58 + (c % 30)}%`,
      "--smudge-b-y": `${38 + (a % 26)}%`,
      "--smudge-c-x": `${28 + (b % 40)}%`,
      "--smudge-c-y": `${68 + (c % 22)}%`,
      "--ink-shift": String(paperShift),
      background: `
        radial-gradient(ellipse 48% 36% at 86% 6%, hsl(${(hue + 32) % 360} 36% 58% / 0.2), transparent 64%),
        radial-gradient(ellipse 62% 44% at 12% 16%, hsl(${(hue + 8) % 360} 22% 68% / 0.14), transparent 58%),
        radial-gradient(ellipse 80% 42% at 50% 100%, hsl(${(hue + 210) % 360} 18% 10% / 0.42), transparent 62%),
        linear-gradient(172deg,
          hsl(${hue} ${22 + Math.abs(paperShift)}% ${48 + paperShift}%) 0%,
          hsl(${(hue + 12) % 360} ${20 + Math.abs(paperShift)}% ${38 + paperShift}%) 38%,
          hsl(${(hue + 26) % 360} 16% ${22 + Math.max(0, paperShift)}%) 100%)`,
    };
  }, [hue, paperShift]);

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
        <div className="book-cover__typo" style={plateStyle}>
          <span className="book-cover__smudge book-cover__smudge--a" aria-hidden />
          <span className="book-cover__smudge book-cover__smudge--b" aria-hidden />
          <span className="book-cover__smudge book-cover__smudge--c" aria-hidden />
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
          <span className="book-cover__folio" aria-hidden>
            {folio}
          </span>
          <span className="book-cover__title">{label}</span>
          <span className="book-cover__author">{byline || "—"}</span>
        </div>
      )}
      <span className="book-cover__sheen" aria-hidden />
      <span className="book-cover__edge" aria-hidden />
      <span className="book-cover__rim" aria-hidden />
    </div>
  );
}
