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
  resolveThemeId,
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
 * Multi-design: each theme shifts optical type roles onto distinct OFL faces.
 * Usability (roles, sizes, hierarchy) stays identical — only the face/weight/tracking change.
 */
const DISPLAY_STACK: Record<ThemeDefinition["displayFont"], string> = {
  editorial:
    "var(--font-newsreader), 'Iowan Old Style', Georgia, serif",
  "serif-sharp":
    "var(--font-fraunces), 'Iowan Old Style', Georgia, serif",
  humanist:
    "var(--font-instrument-serif), 'Iowan Old Style', Georgia, serif",
  geometric:
    "var(--font-space-grotesk), 'Avenir Next', system-ui, sans-serif",
  "mono-lit": "var(--font-plex-mono), ui-monospace, Menlo, monospace",
};

const BODY_STACK: Record<ThemeDefinition["bodyFont"], string> = {
  serif: "var(--font-literata), Georgia, serif",
  sans: "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif",
  slab: "var(--font-fraunces), 'Rockwell', Georgia, serif",
};

/** Per-theme optical polish — weight + tracking only (legibility locked). */
const TYPE_OPTICS: Partial<
  Record<
    ThemeId,
    { displayWeight?: string; displayTracking?: string; titleTracking?: string }
  >
> = {
  "ink-paper": {
    displayWeight: "600",
    displayTracking: "-0.01em",
    titleTracking: "0.01em",
  },
  brutalist: {
    displayWeight: "600",
    displayTracking: "0em",
    titleTracking: "0.02em",
  },
  machinery: {
    displayWeight: "500",
    displayTracking: "0.02em",
    titleTracking: "0.04em",
  },
  mercury: {
    displayWeight: "500",
    displayTracking: "0.04em",
    titleTracking: "0.06em",
  },
  "tokyo-neon": {
    displayWeight: "600",
    displayTracking: "0.01em",
    titleTracking: "0.02em",
  },
  "cinema-red": {
    displayWeight: "600",
    displayTracking: "-0.01em",
  },
  "candlelit-library": {
    displayWeight: "500",
    displayTracking: "-0.015em",
  },
  botanical: {
    displayWeight: "500",
    displayTracking: "-0.01em",
  },
  "arctic-ice": {
    displayWeight: "500",
    displayTracking: "0.01em",
  },
  volcanic: {
    displayWeight: "600",
    displayTracking: "0em",
  },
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
  root.style.setProperty("--font-display", DISPLAY_STACK[def.displayFont]);
  root.style.setProperty("--font-body", BODY_STACK[def.bodyFont]);
  // UI chrome always Instrument Sans for cross-theme usability lock
  root.style.setProperty(
    "--font-ui",
    "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif"
  );

  const optics = TYPE_OPTICS[theme] || {};
  root.style.setProperty("--display-weight", optics.displayWeight || "500");
  root.style.setProperty(
    "--display-tracking",
    optics.displayTracking || "-0.02em"
  );
  root.style.setProperty("--title-tracking", optics.titleTracking || "0em");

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
    const id = resolveThemeId(raw);
    if (id) setThemeState(id);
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
