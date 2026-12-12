"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  THEMES,
  type ThemeDefinition,
  type ThemeId,
} from "@/lib/themes/definitions";
import { ThemeCanvas } from "./ThemeCanvas";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (id: ThemeId) => void;
  reducedMotion: boolean;
  soundOn: boolean;
  toggleSound: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

/**
 * Multi-design: each theme may shift optical type roles.
 * Default stacks come from next/font CSS variables; themes remap
 * --font-display / --font-body / --font-ui to those roles.
 */
const DISPLAY_STACK: Record<ThemeDefinition["displayFont"], string> = {
  editorial:
    "var(--font-newsreader), 'Iowan Old Style', Georgia, serif",
  "serif-sharp":
    "var(--font-newsreader), Georgia, serif",
  humanist:
    "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif",
  geometric:
    "var(--font-instrument-sans), system-ui, sans-serif",
  "mono-lit": "ui-monospace, 'IBM Plex Mono', Menlo, monospace",
};

const BODY_STACK: Record<ThemeDefinition["bodyFont"], string> = {
  serif: "var(--font-newsreader), Georgia, serif",
  sans: "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif",
  slab: "var(--font-newsreader), 'Rockwell', Georgia, serif",
};

function applyThemeTokens(theme: ThemeId) {
  const def = THEMES[theme];
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.displayFont = def.displayFont;
  root.dataset.bodyFont = def.bodyFont;
  for (const [k, v] of Object.entries(def.vars)) {
    root.style.setProperty(k, v);
  }
  // Per-theme type roles (multi-design) — still open-licence stacks only
  root.style.setProperty("--font-display", DISPLAY_STACK[def.displayFont]);
  root.style.setProperty("--font-body", BODY_STACK[def.bodyFont]);
  root.style.setProperty(
    "--font-ui",
    def.bodyFont === "sans" ||
      def.displayFont === "geometric" ||
      def.displayFont === "humanist"
      ? BODY_STACK.sans
      : "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif"
  );
  // PRESS SLAB themes (CD pick 07) — zero radius, harder rules
  const pressSlab = new Set([
    "brutalist",
    "ink-paper",
    "machinery",
    "mercury",
  ]);
  root.style.setProperty(
    "--control-radius",
    pressSlab.has(def.id) || def.displayFont === "geometric" ? "0px" : "999px"
  );
  root.style.setProperty(
    "--control-border",
    pressSlab.has(def.id) || def.id === "arctic-ice"
      ? "color-mix(in srgb, var(--fg) 28%, transparent)"
      : "color-mix(in srgb, var(--fg) 16%, transparent)"
  );
  root.dataset.uiLang = pressSlab.has(def.id) ? "press-slab" : "quiet-rule";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("celestial");
  const [prevTheme, setPrevTheme] = useState<ThemeId | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Gallery / QA: ?theme=<id> forces atmosphere without changing scoring.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("theme");
    if (!raw) return;
    const id = raw as ThemeId;
    if (id in THEMES) setThemeState(id);
  }, []);

  useEffect(() => {
    applyThemeTokens(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      for (const t of timers.current) window.clearTimeout(t);
    };
  }, []);

  const setTheme = useCallback(
    (id: ThemeId) => {
      if (id === theme) return;
      for (const t of timers.current) window.clearTimeout(t);
      timers.current = [];

      if (reducedMotion) {
        setPrevTheme(null);
        setThemeState(id);
        setTransitioning(false);
        return;
      }

      setPrevTheme(theme);
      setTransitioning(true);
      // Hold outgoing canvas while tokens + incoming canvas fade in
      timers.current.push(
        window.setTimeout(() => {
          setThemeState(id);
        }, 180)
      );
      timers.current.push(
        window.setTimeout(() => {
          setTransitioning(false);
          setPrevTheme(null);
        }, 720)
      );
    },
    [theme, reducedMotion]
  );

  const toggleSound = useCallback(() => setSoundOn((v) => !v), []);

  const value = useMemo(
    () => ({ theme, setTheme, reducedMotion, soundOn, toggleSound }),
    [theme, setTheme, reducedMotion, soundOn, toggleSound]
  );

  return (
    <ThemeContext.Provider value={value}>
      <div
        className={`theme-shell ${transitioning ? "theme-shell--fade" : ""}`}
        data-theme={theme}
      >
        {prevTheme && (
          <div className="theme-canvas-layer theme-canvas-layer--out" aria-hidden>
            <ThemeCanvas theme={prevTheme} reducedMotion={reducedMotion} />
          </div>
        )}
        <div
          className={`theme-canvas-layer theme-canvas-layer--in${
            transitioning ? " theme-canvas-layer--entering" : ""
          }`}
          aria-hidden
        >
          <ThemeCanvas theme={theme} reducedMotion={reducedMotion} />
        </div>
        <div className="theme-veil" aria-hidden />
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
