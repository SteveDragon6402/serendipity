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
  type ThemeId,
} from "@/lib/themes/definitions";
import { resolveThemeTypography } from "@/lib/themes/typography";
import { ThemeCanvas } from "./ThemeCanvas";
import {
  THEME_TOKEN_DELAY_MS,
  THEME_CROSSFADE_MS,
} from "@/components/tree/motion";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (id: ThemeId) => void;
  reducedMotion: boolean;
  soundOn: boolean;
  toggleSound: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Theme weather crossfade timing (DESIGN.md §7 / brief 20).
 * Aliased from motion.ts so brief 13 / 20 stay coordinated.
 */
export const THEME_TOKEN_MS = THEME_TOKEN_DELAY_MS;
export const THEME_CANVAS_MS = THEME_CROSSFADE_MS;

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

function applyThemeTokens(theme: ThemeId) {
  const def = THEMES[theme];
  const type = resolveThemeTypography(theme);
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.displayFont = def.displayFont;
  root.dataset.bodyFont = def.bodyFont;
  root.dataset.displayFace = type.displayFace;
  root.dataset.bodyFace = type.bodyFace;
  for (const [k, v] of Object.entries(def.vars)) {
    root.style.setProperty(k, v);
  }
  root.style.setProperty("--font-display", type.displayStack);
  root.style.setProperty("--font-body", type.bodyStack);
  // UI chrome always Instrument Sans for cross-theme usability lock
  root.style.setProperty("--font-ui", type.uiStack);

  root.style.setProperty("--display-weight", type.optics.displayWeight);
  root.style.setProperty("--display-tracking", type.optics.displayTracking);
  root.style.setProperty("--title-tracking", type.optics.titleTracking);

  /** PRESS SLAB: zero radius + stronger rules (brief 07 / 15). */
  const pressSlab = new Set([
    "brutalist",
    "ink-paper",
    "machinery",
    "mercury",
  ]);
  const isPress = pressSlab.has(def.id);
  /** Light paper worlds need denser chrome so ghosts stay readable. */
  const lightChrome = new Set(["ink-paper", "brutalist", "arctic-ice"]);
  const isLight = lightChrome.has(def.id);

  root.style.setProperty(
    "--control-radius",
    isPress || def.displayFont === "geometric" ? "0px" : "999px"
  );
  root.style.setProperty(
    "--control-radius-rect",
    isPress ? "0px" : "2px"
  );
  root.style.setProperty(
    "--control-border",
    isPress
      ? "color-mix(in srgb, var(--fg) 34%, transparent)"
      : isLight
        ? "color-mix(in srgb, var(--fg) 26%, transparent)"
        : "color-mix(in srgb, var(--fg) 16%, transparent)"
  );
  root.style.setProperty(
    "--control-border-strong",
    isPress
      ? "color-mix(in srgb, var(--fg) 55%, transparent)"
      : isLight
        ? "color-mix(in srgb, var(--fg) 38%, transparent)"
        : "color-mix(in srgb, var(--fg) 28%, transparent)"
  );
  root.style.setProperty(
    "--control-ghost-opacity",
    isLight ? "0.88" : "0.72"
  );
  root.dataset.uiLang = isPress ? "press-slab" : "quiet-rule";
  root.dataset.chromeLight = isLight ? "true" : "false";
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
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Gallery / QA: ?theme=<id> forces atmosphere without changing scoring.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("theme");
    const id = resolveThemeId(raw);
    if (id) {
      setThemeState(id);
      applyThemeTokens(id);
    } else {
      applyThemeTokens(theme);
    }
    // Initial token paint only — transitions apply tokens on a timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount bootstrap
  }, []);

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

      // Reduced motion: instant token + canvas swap (no dual layer).
      if (reducedMotion) {
        setPrevTheme(null);
        setThemeState(id);
        setTransitioning(false);
        applyThemeTokens(id);
        return;
      }

      // Weather crossfade: dual canvas immediately (old out / new in),
      // chrome tokens retarget at THEME_TOKEN_MS, outgoing layer cleared
      // after THEME_CANVAS_MS so there is no double-canvas leak.
      setPrevTheme(theme);
      setThemeState(id);
      setTransitioning(true);
      timers.current.push(
        window.setTimeout(() => {
          applyThemeTokens(id);
        }, THEME_TOKEN_MS)
      );
      timers.current.push(
        window.setTimeout(() => {
          setTransitioning(false);
          setPrevTheme(null);
        }, THEME_CANVAS_MS)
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
