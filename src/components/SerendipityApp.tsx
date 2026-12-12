"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SearchBox } from "@/components/search/SearchBox";
import { BookCard } from "@/components/book/BookCard";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { useTheme } from "@/components/themes/ThemeProvider";
import { isThemeId, type ThemeId } from "@/lib/themes/definitions";
import Link from "next/link";

type RecResponse = {
  query: string;
  created?: boolean;
  usedLlm?: boolean;
  themeKey: string;
  source: {
    id: string;
    title: string;
    author: string;
    coverUrl?: string | null;
    topVibes?: string[];
    indie?: boolean;
  };
  recommendations: Array<{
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

export function SerendipityApp() {
  const { setTheme, theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecResponse | null>(null);
  const [stats, setStats] = useState<{ books: number; indieBooks: number } | null>(
    null
  );

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then(setStats)
      .catch(() => null);
  }, []);

  // Landing should always restore the default celestial atmosphere
  useEffect(() => {
    if (!result) setTheme("celestial");
  }, [result, setTheme]);

  const run = useCallback(
    async (query: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        setResult(data);
        if (isThemeId(data.themeKey)) setTheme(data.themeKey as ThemeId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    },
    [setTheme]
  );

  const reset = () => {
    setResult(null);
    setError(null);
    setTheme("celestial");
  };

  return (
    <main className="page">
      <header className="topbar">
        <button type="button" className="brand" onClick={reset}>
          Serendipity
        </button>
        <div className="topbar__right">
          <SoundToggle />
          <span className="theme-pill" title="Active atmosphere">
            {theme.replace(/-/g, " ")}
          </span>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.section
            key="landing"
            className="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45 }}
          >
            <p className="landing__eyebrow">Indie recommendations · UK</p>
            <h1 className="landing__brand">Serendipity</h1>
            <p className="landing__lede">
              Name any book. Receive three indie-published companions —
              matched by genre, mood, and the quiet geometry of vibe.
            </p>
            <SearchBox onSubmit={run} loading={loading} autoFocus />
            {error && <p className="error">{error}</p>}
            {stats && (
              <p className="landing__stats">
                {stats.indieBooks} indie titles in a library of {stats.books}
              </p>
            )}
            <p className="landing__credit">A project by Aryan · local only</p>
          </motion.section>
        ) : (
          <motion.section
            key="results"
            className="results"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="results__source">
              <p className="eyebrow">You entered</p>
              <h2>{result.source.title}</h2>
              <p className="muted">
                {result.source.author}
                {result.source.indie ? " · indie" : " · mainstream / other"}
                {result.created ? " · newly catalogued" : ""}
                {result.usedLlm ? " · LLM enriched" : ""}
              </p>
              {result.source.topVibes && (
                <ul className="vibe-row">
                  {result.source.topVibes.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              )}
              <div className="results__search-again">
                <SearchBox
                  onSubmit={run}
                  loading={loading}
                  initial={result.query}
                  compact
                />
              </div>
            </div>

            <div className="results__grid-wrap">
              <p className="eyebrow">Three indie companions</p>
              <div className="results__grid">
                {result.recommendations.map((book, i) => (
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
                      themeKey: book.themeKey,
                    }}
                  />
                ))}
              </div>
            </div>

            {error && <p className="error">{error}</p>}
          </motion.section>
        )}
      </AnimatePresence>

      <footer className="footer">
        <Link href="/about">Sources & publishers</Link>
        <span>Music is generative and off until you enable it.</span>
      </footer>
    </main>
  );
}
