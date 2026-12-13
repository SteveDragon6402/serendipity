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
  | "instrument-sans"
  | "libre-baskerville"
  | "source-serif-4"
  | "spectral"
  | "bodoni-moda"
  | "syne"
  | "eb-garamond"
  | "young-serif"
  | "unbounded"
  | "archivo"
  | "ibm-plex-sans"
  | "lora"
  | "oswald"
  | "alegreya-sans"
  | "playfair-display"
  | "bricolage-grotesque"
  | "petrona"
  | "bitter"
  | "chakra-petch"
  | "gilda-display"
  | "barlow-condensed"
  | "alegreya"
  | "crimson-pro"
  | "dm-sans";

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

const SERIF_FALLBACK = "'Iowan Old Style', Georgia, serif";
const SANS_FALLBACK = "'Avenir Next', system-ui, sans-serif";

/** Registry of production-cleared faces. Typography agents extend here. */
export const FONT_FACES: Record<FontFaceId, FontFaceMeta> = {
  newsreader: {
    id: "newsreader",
    cssVar: "--font-newsreader",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Optical editorial default (celestial display; candlelit body)",
  },
  fraunces: {
    id: "fraunces",
    cssVar: "--font-fraunces",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Soft wonk serif (desert-dusk display; role fallback serif-sharp/slab)",
  },
  "instrument-serif": {
    id: "instrument-serif",
    cssVar: "--font-instrument-serif",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Warm contemporary display (candlelit-library)",
  },
  "space-grotesk": {
    id: "space-grotesk",
    cssVar: "--font-space-grotesk",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Technical grotesk body (tokyo-neon, aurora, volcanic)",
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
    notes: "Long-reading serif body (shared literary bucket)",
  },
  "instrument-sans": {
    id: "instrument-sans",
    cssVar: "--font-instrument-sans",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "UI chrome lock + sans body (rain-glass, arctic-ice, deep-well)",
  },
  "libre-baskerville": {
    id: "libre-baskerville",
    cssVar: "--font-libre-baskerville",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Maritime book serif (ocean display)",
  },
  "source-serif-4": {
    id: "source-serif-4",
    cssVar: "--font-source-serif-4",
    fallback: "Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Optical serif body (ocean, desert-dusk, fog-moor, saffron-dust)",
  },
  spectral: {
    id: "spectral",
    cssVar: "--font-spectral",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Canopy editorial display (forest)",
  },
  "bodoni-moda": {
    id: "bodoni-moda",
    cssVar: "--font-bodoni-moda",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Grey high-contrast editorial (rain-glass display)",
  },
  syne: {
    id: "syne",
    cssVar: "--font-syne",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Neon geometry display (tokyo-neon)",
  },
  "eb-garamond": {
    id: "eb-garamond",
    cssVar: "--font-eb-garamond",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Letterpress Garamond (ink-paper display)",
  },
  "young-serif": {
    id: "young-serif",
    cssVar: "--font-young-serif",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Herbarium specimen serif (botanical display)",
  },
  unbounded: {
    id: "unbounded",
    cssVar: "--font-unbounded",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Northern curtain energy (aurora display)",
  },
  archivo: {
    id: "archivo",
    cssVar: "--font-archivo",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Hard daylight neo-grotesk (brutalist display)",
  },
  "ibm-plex-sans": {
    id: "ibm-plex-sans",
    cssVar: "--font-ibm-plex-sans",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Quiet industrial sans body (brutalist, jazz, mercury, machinery)",
  },
  lora: {
    id: "lora",
    cssVar: "--font-lora",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Heather transitional display (fog-moor)",
  },
  oswald: {
    id: "oswald",
    cssVar: "--font-oswald",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Basalt condensed display (volcanic); tree-legible vs Bebas",
  },
  "alegreya-sans": {
    id: "alegreya-sans",
    cssVar: "--font-alegreya-sans",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Fracture-light humanist sans (arctic-ice display)",
  },
  "playfair-display": {
    id: "playfair-display",
    cssVar: "--font-playfair-display",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Late-fruit high-contrast editorial (orchard-dusk)",
  },
  "bricolage-grotesque": {
    id: "bricolage-grotesque",
    cssVar: "--font-bricolage-grotesque",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Smoky club geometry (midnight-jazz display)",
  },
  petrona: {
    id: "petrona",
    cssVar: "--font-petrona",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Warm reef soft-serif (coral-reef display)",
  },
  bitter: {
    id: "bitter",
    cssVar: "--font-bitter",
    fallback: "'Rockwell', Georgia, serif",
    licence: "OFL",
    source: "next/font/google",
    notes: "Late-summer grain slab (wheatfield display + body)",
  },
  "chakra-petch": {
    id: "chakra-petch",
    cssVar: "--font-chakra-petch",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Industrial techno pulse (machinery display)",
  },
  "gilda-display": {
    id: "gilda-display",
    cssVar: "--font-gilda-display",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Festival warm display serif (paper-lantern)",
  },
  "barlow-condensed": {
    id: "barlow-condensed",
    cssVar: "--font-barlow-condensed",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Velvet title-card condensed (cinema-red display)",
  },
  alegreya: {
    id: "alegreya",
    cssVar: "--font-alegreya",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Spice-book oldstyle (saffron-dust display)",
  },
  "crimson-pro": {
    id: "crimson-pro",
    cssVar: "--font-crimson-pro",
    fallback: SERIF_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Vertical dark-water display (deep-well)",
  },
  "dm-sans": {
    id: "dm-sans",
    cssVar: "--font-dm-sans",
    fallback: SANS_FALLBACK,
    licence: "OFL",
    source: "next/font/google",
    notes: "Cinema body grotesk (cinema-red)",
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
  slab: "bitter",
};

/**
 * Per-theme distinctive OFL faces (brief 09).
 * One display + one body per theme; UI chrome stays instrument-sans.
 */
export const THEME_FACE_OVERRIDES: Partial<
  Record<ThemeId, { display?: FontFaceId; body?: FontFaceId }>
> = {
  celestial: { display: "newsreader", body: "literata" },
  ocean: { display: "libre-baskerville", body: "source-serif-4" },
  forest: { display: "spectral", body: "literata" },
  "desert-dusk": { display: "fraunces", body: "source-serif-4" },
  "rain-glass": { display: "bodoni-moda", body: "instrument-sans" },
  "tokyo-neon": { display: "syne", body: "space-grotesk" },
  "ink-paper": { display: "eb-garamond", body: "literata" },
  botanical: { display: "young-serif", body: "literata" },
  aurora: { display: "unbounded", body: "space-grotesk" },
  "candlelit-library": { display: "instrument-serif", body: "newsreader" },
  brutalist: { display: "archivo", body: "ibm-plex-sans" },
  "fog-moor": { display: "lora", body: "source-serif-4" },
  volcanic: { display: "oswald", body: "space-grotesk" },
  "arctic-ice": { display: "alegreya-sans", body: "instrument-sans" },
  "orchard-dusk": { display: "playfair-display", body: "literata" },
  "midnight-jazz": { display: "bricolage-grotesque", body: "ibm-plex-sans" },
  "coral-reef": { display: "petrona", body: "literata" },
  wheatfield: { display: "bitter", body: "bitter" },
  mercury: { display: "plex-mono", body: "ibm-plex-sans" },
  machinery: { display: "chakra-petch", body: "ibm-plex-sans" },
  "paper-lantern": { display: "gilda-display", body: "literata" },
  "cinema-red": { display: "barlow-condensed", body: "dm-sans" },
  "saffron-dust": { display: "alegreya", body: "source-serif-4" },
  "deep-well": { display: "crimson-pro", body: "instrument-sans" },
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
    displayWeight: "700",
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
    displayWeight: "700",
    displayTracking: "0.01em",
    titleTracking: "0.02em",
  },
  "cinema-red": {
    displayWeight: "600",
    displayTracking: "0.01em",
    titleTracking: "0.02em",
  },
  "candlelit-library": {
    displayWeight: "400",
    displayTracking: "-0.015em",
  },
  botanical: {
    displayWeight: "400",
    displayTracking: "-0.01em",
  },
  "arctic-ice": {
    displayWeight: "500",
    displayTracking: "0.01em",
  },
  volcanic: {
    displayWeight: "600",
    displayTracking: "0.02em",
    titleTracking: "0.03em",
  },
  aurora: {
    displayWeight: "600",
    displayTracking: "-0.01em",
  },
  "paper-lantern": {
    displayWeight: "400",
    displayTracking: "-0.01em",
  },
  "midnight-jazz": {
    displayWeight: "600",
    displayTracking: "-0.01em",
  },
  "rain-glass": {
    displayWeight: "500",
    displayTracking: "-0.015em",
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

/** Stable theme order for specimens / docs. */
export const THEME_TYPE_ORDER: ThemeId[] = Object.keys(THEMES) as ThemeId[];
