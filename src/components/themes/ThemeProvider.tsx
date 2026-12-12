"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { THEMES, type ThemeId } from "@/lib/themes/definitions";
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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("celestial");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const def = THEMES[theme];
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.display = def.displayFont;
    root.dataset.bodyfont = def.bodyFont;
    for (const [k, v] of Object.entries(def.vars)) {
      root.style.setProperty(k, v);
    }
  }, [theme]);

  const setTheme = useCallback(
    (id: ThemeId) => {
      if (id === theme) return;
      setTransitioning(true);
      if (reducedMotion) {
        setThemeState(id);
        setTransitioning(false);
        return;
      }
      window.setTimeout(() => {
        setThemeState(id);
        window.setTimeout(() => setTransitioning(false), 280);
      }, 180);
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
        <ThemeCanvas theme={theme} reducedMotion={reducedMotion} />
        <div className="theme-veil" aria-hidden />
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
