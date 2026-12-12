"use client";

import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";

type Props = {
  onSubmit: (query: string) => void;
  loading?: boolean;
  initial?: string;
  autoFocus?: boolean;
  compact?: boolean;
};

export function SearchBox({
  onSubmit,
  loading,
  initial = "",
  autoFocus,
  compact,
}: Props) {
  const [value, setValue] = useState(initial);
  const [suggestions, setSuggestions] = useState<
    Array<{ id: string; title: string; author: string; indie: boolean }>
  >([]);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: ctrl.signal,
        });
        const data = await res.json();
        setSuggestions(data.results || []);
      } catch {
        /* ignore abort */
      }
    }, 180);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [value]);

  const submit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setSuggestions([]);
    onSubmit(trimmed);
  };

  const handle = (e: FormEvent) => {
    e.preventDefault();
    submit(value);
  };

  return (
    <div className={`search ${compact ? "search--compact" : ""}`}>
      <form onSubmit={handle} className="search__form" role="search">
        <label className="sr-only" htmlFor="book-query">
          Book title
        </label>
        <input
          id="book-query"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type any book title"
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !value.trim()}>
          {loading ? "Finding…" : "Open"}
        </button>
      </form>

      {suggestions.length > 0 && !loading && !compact && (
        <motion.ul
          className="search__suggestions"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          role="listbox"
        >
          {suggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setValue(s.title);
                  submit(s.title);
                }}
              >
                <span className="search__sug-title">{s.title}</span>
                <span className="search__sug-meta">
                  {s.author}
                  {s.indie ? " · indie" : ""}
                </span>
              </button>
            </li>
          ))}
        </motion.ul>
      )}
    </div>
  );
}
