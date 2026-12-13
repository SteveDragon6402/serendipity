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
  THEME_TRANSITION_CLEAR_MS,
} from "@/components/tree/motion";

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
      // Weather change: tokens mid-crossfade (THEME_CROSSFADE_MS in motion.ts).
      // Instant swap when reducedMotion (handled above). Coordinated with brief 20.
      timers.current.push(
        window.setTimeout(() => {
          setThemeState(id);
        }, THEME_TOKEN_DELAY_MS)
      );
      timers.current.push(
        window.setTimeout(() => {
          setTransitioning(false);
          setPrevTheme(null);
        }, THEME_TRANSITION_CLEAR_MS)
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
