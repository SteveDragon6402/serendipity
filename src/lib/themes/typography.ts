/**
 * Typography architecture for Serendipity’s multi-design system.
 *
 * Usability lock: same roles, sizes, hierarchy across themes; UI chrome stays
 * Instrument Sans unless the design-system lead approves a global quiet grotesk swap.
 *
 * Multi-design: each theme maps display/body onto OFL faces via roles, with an
 * optional per-theme face override table for distinctive picks (brief 09).
 *
 * Parallel agents: add faces to FONT_FACES + layout.tsx loads; map via
 * THEME_FACE_OVERRIDES or role tables. Do not call next/font from theme painters.
 */

import type { ThemeDefinition, ThemeId } from "./definitions";
import { THEMES } from "./definitions";

export type FontFaceId =
  | "newsreader"
  | "fraunces"
  | "instrument-serif"
  | "space-grotesk"
  | "plex-mono"
  | "literata"
  | "instrument-sans";

export type DisplayRole = ThemeDefinition["displayFont"];
export type BodyRole = ThemeDefinition["bodyFont"];

export type FontFaceMeta = {
  id: FontFaceId;
  /** CSS variable set by next/font in layout.tsx */
  cssVar: `--font-${string}`;
  /** Fallback stack after the variable */
  fallback: string;
  licence: "OFL";
  source: "next/font/google";
  notes: string;
};

/** Registry of production-cleared faces. Typography agents extend here. */
export const FONT_FACES: Record<FontFaceId, FontFaceMeta> = {
  newsreader: {
    id: "newsreader",
    cssVar: "--font-newsreader",
    fallback: "'Iowan Old Style', Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Optical editorial default (display + literary body)",
  },
  fraunces: {
    id: "fraunces",
    cssVar: "--font-fraunces",
    fallback: "'Iowan Old Style', Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Soft wonk serif / slab body (serif-sharp, wheatfield)",
  },
  "instrument-serif": {
    id: "instrument-serif",
    cssVar: "--font-instrument-serif",
    fallback: "'Iowan Old Style', Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Humanist display",
  },
  "space-grotesk": {
    id: "space-grotesk",
    cssVar: "--font-space-grotesk",
    fallback: "'Avenir Next', system-ui, sans-serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Geometric display",
  },
  "plex-mono": {
    id: "plex-mono",
    cssVar: "--font-plex-mono",
    fallback: "ui-monospace, Menlo, monospace",
    licence: "OFL",
    source: "next/font/google",
    notes: "Mono-lit display (mercury)",
  },
  literata: {
    id: "literata",
    cssVar: "--font-literata",
    fallback: "Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Long-reading serif body",
  },
  "instrument-sans": {
    id: "instrument-sans",
    cssVar: "--font-instrument-sans",
    fallback: "'Avenir Next', system-ui, sans-serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "UI chrome lock + sans body",
  },
};

/** Role → face (shared buckets). Prefer THEME_FACE_OVERRIDES for distinctiveness. */
export const DISPLAY_ROLE_FACE: Record<DisplayRole, FontFaceId> = {
  editorial: "newsreader",
  "serif-sharp": "fraunces",
  humanist: "instrument-serif",
  geometric: "space-grotesk",
  "mono-lit": "plex-mono",
};

export const BODY_ROLE_FACE: Record<BodyRole, FontFaceId> = {
  serif: "literata",
  sans: "instrument-sans",
  slab: "fraunces",
};

/**
 * Per-theme face overrides — empty by default after foundation.
 * Typography brief (09) fills distinctive OFL picks without touching painters.
 */
export const THEME_FACE_OVERRIDES: Partial<
  Record<ThemeId, { display?: FontFaceId; body?: FontFaceId }>
> = {
  // Intentionally empty: architecture only. Example (do not ship casually):
  // "tokyo-neon": { display: "space-grotesk", body: "instrument-sans" },
};

export type ThemeTypeOptics = {
  displayWeight?: string;
  displayTracking?: string;
  titleTracking?: string;
};

/** Per-theme optical polish — weight + tracking only (legibility locked). */
export const TYPE_OPTICS: Partial<Record<ThemeId, ThemeTypeOptics>> = {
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

export type ResolvedTypography = {
  displayFace: FontFaceId;
  bodyFace: FontFaceId;
  uiFace: FontFaceId;
  displayStack: string;
  bodyStack: string;
  uiStack: string;
  optics: Required<ThemeTypeOptics>;
};

function stackFor(face: FontFaceId): string {
  const meta = FONT_FACES[face];
  return `var(${meta.cssVar}), ${meta.fallback}`;
}

export function resolveThemeTypography(theme: ThemeId): ResolvedTypography {
  const def = THEMES[theme];
  const override = THEME_FACE_OVERRIDES[theme] || {};
  const displayFace =
    override.display || DISPLAY_ROLE_FACE[def.displayFont];
  const bodyFace = override.body || BODY_ROLE_FACE[def.bodyFont];
  const uiFace: FontFaceId = "instrument-sans";
  const optics = TYPE_OPTICS[theme] || {};

  return {
    displayFace,
    bodyFace,
    uiFace,
    displayStack: stackFor(displayFace),
    bodyStack: stackFor(bodyFace),
    uiStack: stackFor(uiFace),
    optics: {
      displayWeight: optics.displayWeight || "500",
      displayTracking: optics.displayTracking || "-0.02em",
      titleTracking: optics.titleTracking || "0em",
    },
  };
}
