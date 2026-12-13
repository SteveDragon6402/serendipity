/** Shared motion tokens — high-end editorial: considered, not bouncy. */

export const easeEditorial = [0.22, 1, 0.36, 1] as const;
export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

/**
 * Soft settle for covers landing into place — near-critical damping
 * (DESIGN.md §7: stiffness ~280, damping ~28; damping nudged up to kill bounce).
 */
export const springSettle = {
  type: "spring" as const,
  stiffness: 280,
  damping: 34,
  mass: 1,
};

/** Slightly snappier for small UI (+, buttons) — no overshoot spam */
export const springSoft = {
  type: "spring" as const,
  stiffness: 340,
  damping: 38,
  mass: 0.85,
};

/** Float card open / collapse — lift feel (y 24→0) */
export const springFloat = {
  type: "spring" as const,
  stiffness: 260,
  damping: 34,
  mass: 0.95,
};

/** Fullscreen expand from float — slower, weightier */
export const springExpand = {
  type: "spring" as const,
  stiffness: 180,
  damping: 30,
  mass: 1.1,
};

export const tweenSoft = {
  duration: 0.55,
  ease: easeEditorial,
};

export const tweenTheme = {
  duration: 0.7,
  ease: easeEditorial,
};

export const tweenFade = {
  duration: 0.32,
  ease: easeEditorial,
};

/** Branch line draw-in — drawn ink (DESIGN.md §7 ~0.7s) */
export const tweenBranch = {
  duration: 0.7,
  ease: easeOutExpo,
};

/** Landing enter fade/rise */
export const tweenLand = {
  duration: 0.45,
  ease: easeOutExpo,
};

/** Instant cut — prefers-reduced-motion */
export const tweenNone = {
  duration: 0,
} as const;

/**
 * Theme crossfade timing (coordinate with brief 20 / ThemeProvider).
 * Tokens swap mid-weather; canvas opacity runs the full window.
 */
export const THEME_TOKEN_DELAY_MS = 180;
export const THEME_CROSSFADE_MS = 700;
/** Clear outgoing canvas layer after crossfade settles */
export const THEME_TRANSITION_CLEAR_MS = 720;

/** Hover micro-motion — quiet lifts, never bounce balloons */
export const hoverNode = { y: -2 } as const;
export const hoverPlus = { scale: 1.05 } as const;
export const hoverExpand = { y: -1 } as const;
export const tapSoft = { scale: 0.985 } as const;
export const tapPlus = { scale: 0.96 } as const;

/** Stagger delay by A/B/C radial rank (centre first) — ~80ms steps */
export function branchDelay(radialRank: 0 | 1 | 2 | undefined): number {
  if (radialRank === 1) return 0.08;
  if (radialRank === 2) return 0.16;
  return 0;
}
