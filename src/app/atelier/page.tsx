"use client";

/**
 * Design atelier — not linked from product UI.
 * QA / screenshot tool for atmospheres (DESIGN.md §10).
 * Not a Creative Director review stage (CD process retired 2026-12-13).
 */
import { useEffect, useMemo, useState } from "react";
import { THEME_IDS, THEMES, type ThemeId } from "@/lib/themes/definitions";
import { useTheme } from "@/components/themes/ThemeProvider";
import { BookCover } from "@/components/book/BookCover";

export default function AtelierPage() {
  const { setTheme, theme } = useTheme();
  const [idx, setIdx] = useState(0);
  const [platesOnly, setPlatesOnly] = useState(false);

  const id = THEME_IDS[idx] as ThemeId;
  const def = THEMES[id];

  useEffect(() => {
    setTheme(id);
  }, [id, setTheme]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setPlatesOnly(q.get("plates") === "1");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setIdx((i) => (i + 1) % THEME_IDS.length);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIdx((i) => (i - 1 + THEME_IDS.length) % THEME_IDS.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sample = useMemo(
    () => ({
      title: "Normal People",
      author: "Sally Rooney",
      coverUrl: platesOnly
        ? null
        : "https://covers.openlibrary.org/b/isbn/9780571334650-L.jpg",
    }),
    [platesOnly]
  );

  return (
    <div className="atelier">
      <header className="atelier__bar">
        <p>
          {idx + 1}/{THEME_IDS.length} · <strong>{def.label}</strong>
        </p>
        <p className="atelier__desc">{def.description}</p>
        <p className="atelier__hint">
          ← → to cycle · /atelier{platesOnly ? " · plates" : ""}
        </p>
      </header>
      <div className="atelier__stage">
        <div className="atelier__wordmark">Serendipity</div>
        <div className="atelier__covers">
          <BookCover {...sample} size="tree" />
          <BookCover
            title="Flights"
            author="Olga Tokarczuk"
            coverUrl={null}
            size="tree"
          />
          <BookCover
            title="The Road"
            author="Cormac McCarthy"
            coverUrl={
              platesOnly ? null : "https://covers.openlibrary.org/b/id/198120-L.jpg"
            }
            size="tree"
          />
        </div>
        <svg className="atelier__lines" aria-hidden>
          <path d="M 200 40 C 200 90, 80 90, 80 140" />
          <path d="M 200 40 C 200 90, 200 90, 200 140" />
          <path d="M 200 40 C 200 90, 320 90, 320 140" />
        </svg>
      </div>
      {/* Token kept clear of bottom-left where Next.js used to badge */}
      <p className="atelier__token" style={{ right: "1.25rem", left: "auto" }}>
        {def.label}
      </p>
    </div>
  );
}
