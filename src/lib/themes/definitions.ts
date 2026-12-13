export type ThemeId =
  | "celestial"
  | "ocean"
  | "forest"
  | "desert-dusk"
  | "rain-glass"
  | "tokyo-neon"
  | "ink-paper"
  | "botanical"
  | "aurora"
  | "candlelit-library"
  | "brutalist"
  | "fog-moor"
  | "volcanic"
  | "arctic-ice"
  | "orchard-dusk"
  | "midnight-jazz"
  | "coral-reef"
  | "wheatfield"
  | "mercury"
  | "machinery"
  | "paper-lantern"
  | "cinema-red"
  | "saffron-dust"
  | "deep-well";

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  description: string;
  vars: Record<string, string>;
  displayFont: "editorial" | "geometric" | "serif-sharp" | "humanist" | "mono-lit";
  bodyFont: "serif" | "sans" | "slab";
  musicMood: string;
}

const base = (
  id: ThemeId,
  label: string,
  description: string,
  vars: ThemeDefinition["vars"],
  extra?: Partial<ThemeDefinition>
): ThemeDefinition => ({
  id,
  label,
  description,
  vars,
  displayFont: extra?.displayFont || "editorial",
  bodyFont: extra?.bodyFont || "serif",
  musicMood: extra?.musicMood || id,
});

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  celestial: base("celestial", "Celestial", "Night vault, nebula hush", {
    "--bg": "#07090f", "--bg-elevated": "#0e1420", "--fg": "#e8e6df", "--fg-muted": "#9aa3b5",
    "--accent": "#c9b896", "--accent-soft": "rgba(201,184,150,0.18)", "--line": "rgba(232,230,223,0.12)",
    "--glow": "rgba(170,190,255,0.35)", "--panel": "rgba(10,14,24,0.55)", "--danger": "#d48b8b",
  }, { musicMood: "stars" }),
  ocean: base("ocean", "Ocean", "Deep water", {
    "--bg": "#04131a", "--bg-elevated": "#0a2230", "--fg": "#d7efe8", "--fg-muted": "#7fa8b0",
    "--accent": "#5ec4c0", "--accent-soft": "rgba(94,196,192,0.16)", "--line": "rgba(215,239,232,0.12)",
    "--glow": "rgba(80,180,200,0.3)", "--panel": "rgba(4,22,32,0.55)", "--danger": "#e09a7a",
  }, { displayFont: "humanist", musicMood: "tide" }),
  forest: base("forest", "Forest", "Canopy light", {
    "--bg": "#0b140e", "--bg-elevated": "#15241a", "--fg": "#e4ecd8", "--fg-muted": "#8ea387",
    "--accent": "#a3c26b", "--accent-soft": "rgba(163,194,107,0.16)", "--line": "rgba(228,236,216,0.12)",
    "--glow": "rgba(120,170,90,0.28)", "--panel": "rgba(10,22,14,0.55)", "--danger": "#d4a28a",
  }, { displayFont: "humanist", musicMood: "canopy" }),
  "desert-dusk": base("desert-dusk", "Desert Dusk", "Heat haze", {
    "--bg": "#1a0f0c", "--bg-elevated": "#2a1712", "--fg": "#f3e2d0", "--fg-muted": "#b58d72",
    "--accent": "#e08a4d", "--accent-soft": "rgba(224,138,77,0.16)", "--line": "rgba(243,226,208,0.12)",
    "--glow": "rgba(230,140,80,0.28)", "--panel": "rgba(28,14,10,0.55)", "--danger": "#d46b6b",
  }, { displayFont: "serif-sharp", musicMood: "heat" }),
  "rain-glass": base("rain-glass", "Rain on Glass", "Grey light", {
    "--bg": "#12151a", "--bg-elevated": "#1c222b", "--fg": "#dce3ec", "--fg-muted": "#8b95a5",
    "--accent": "#8eb0d4", "--accent-soft": "rgba(142,176,212,0.16)", "--line": "rgba(220,227,236,0.12)",
    "--glow": "rgba(150,180,220,0.25)", "--panel": "rgba(16,20,28,0.55)", "--danger": "#c98b8b",
  }, { displayFont: "humanist", bodyFont: "sans", musicMood: "rain" }),
  "tokyo-neon": base("tokyo-neon", "Tokyo Neon", "Wet asphalt neon", {
    "--bg": "#0a0612", "--bg-elevated": "#160d24", "--fg": "#f0e8ff", "--fg-muted": "#9a88b8",
    "--accent": "#ff4fd8", "--accent-soft": "rgba(255,79,216,0.14)", "--line": "rgba(240,232,255,0.12)",
    "--glow": "rgba(80,220,255,0.35)", "--panel": "rgba(12,6,22,0.55)", "--danger": "#ff7a7a",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "ink-paper": base("ink-paper", "Ink & Paper", "Letterpress quiet", {
    /* Warm gallery cream — not arctic cool wash; charcoal ink for meta contrast */
    "--bg": "#f3eee4", "--bg-elevated": "#e9e2d4", "--fg": "#181612", "--fg-muted": "#5a544a",
    "--accent": "#242220", "--accent-soft": "rgba(24,22,18,0.09)", "--line": "rgba(24,22,18,0.16)",
    "--glow": "rgba(24,22,18,0.07)", "--panel": "rgba(243,238,228,0.78)", "--danger": "#8b3a3a",
  }, { displayFont: "serif-sharp", musicMood: "ink" }),
  botanical: base("botanical", "Botanical", "Herbarium light", {
    "--bg": "#142016", "--bg-elevated": "#1e3022", "--fg": "#e9f0df", "--fg-muted": "#93a788",
    "--accent": "#d2c07a", "--accent-soft": "rgba(210,192,122,0.16)", "--line": "rgba(233,240,223,0.12)",
    "--glow": "rgba(150,180,100,0.22)", "--panel": "rgba(18,30,20,0.55)", "--danger": "#c4876e",
  }, { displayFont: "serif-sharp", musicMood: "garden" }),
  aurora: base("aurora", "Aurora", "Northern curtains", {
    "--bg": "#070b14", "--bg-elevated": "#101828", "--fg": "#e7f2ff", "--fg-muted": "#8799b5",
    "--accent": "#6dffb5", "--accent-soft": "rgba(109,255,181,0.14)", "--line": "rgba(231,242,255,0.12)",
    "--glow": "rgba(120,160,255,0.35)", "--panel": "rgba(8,12,24,0.55)", "--danger": "#ff9a9a",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "north" }),
  "candlelit-library": base("candlelit-library", "Candlelit Library", "Amber hush", {
    /* Single-source amber pool; distinct from multi-orb paper-lantern */
    "--bg": "#100c09", "--bg-elevated": "#1c1510", "--fg": "#f4ebdd", "--fg-muted": "#a0907c",
    "--accent": "#e2a65c", "--accent-soft": "rgba(226,166,92,0.16)", "--line": "rgba(244,235,221,0.13)",
    "--glow": "rgba(236,168,72,0.3)", "--panel": "rgba(24,16,10,0.58)", "--danger": "#d07070",
  }, { musicMood: "ember" }),
  brutalist: base("brutalist", "Brutalist Concrete", "Hard daylight", {
    "--bg": "#c8c6c1", "--bg-elevated": "#b7b4ae", "--fg": "#161616", "--fg-muted": "#4a4a46",
    "--accent": "#111111", "--accent-soft": "rgba(0,0,0,0.08)", "--line": "rgba(22,22,22,0.2)",
    "--glow": "rgba(255,255,255,0.35)", "--panel": "rgba(200,198,193,0.7)", "--danger": "#7a2020",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "concrete" }),
  "fog-moor": base("fog-moor", "Fog Moor", "Heather cloud", {
    "--bg": "#1a1d1c", "--bg-elevated": "#262b29", "--fg": "#e4e6df", "--fg-muted": "#929990",
    "--accent": "#b7c4a8", "--accent-soft": "rgba(183,196,168,0.14)", "--line": "rgba(228,230,223,0.12)",
    "--glow": "rgba(180,190,170,0.2)", "--panel": "rgba(24,28,26,0.55)", "--danger": "#c09090",
  }, { displayFont: "serif-sharp", musicMood: "mist" }),
  volcanic: base("volcanic", "Volcanic", "Basalt embers", {
    "--bg": "#100808", "--bg-elevated": "#1e0e0c", "--fg": "#f5e6de", "--fg-muted": "#a88880",
    "--accent": "#ff5a2a", "--accent-soft": "rgba(255,90,42,0.14)", "--line": "rgba(245,230,222,0.12)",
    "--glow": "rgba(255,80,40,0.3)", "--panel": "rgba(18,8,8,0.55)", "--danger": "#ff8080",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "magma" }),
  "arctic-ice": base("arctic-ice", "Arctic Ice", "Fracture light", {
    /* Cool high-key ice — deliberately not cream paper; deep ink for meta contrast */
    "--bg": "#d4e4ee", "--bg-elevated": "#c4d6e4", "--fg": "#0f1c26", "--fg-muted": "#3a5464",
    "--accent": "#2a6880", "--accent-soft": "rgba(42,104,128,0.13)", "--line": "rgba(15,28,38,0.16)",
    "--glow": "rgba(255,255,255,0.62)", "--panel": "rgba(212,228,238,0.76)", "--danger": "#8b3a3a",
  }, { displayFont: "humanist", bodyFont: "sans", musicMood: "glass" }),
  "orchard-dusk": base("orchard-dusk", "Orchard Dusk", "Late fruit", {
    "--bg": "#1a1220", "--bg-elevated": "#281830", "--fg": "#f0e4ef", "--fg-muted": "#a890a4",
    "--accent": "#d98bb0", "--accent-soft": "rgba(217,139,176,0.14)", "--line": "rgba(240,228,239,0.12)",
    "--glow": "rgba(200,120,160,0.25)", "--panel": "rgba(24,16,32,0.55)", "--danger": "#d08080",
  }, { displayFont: "humanist", musicMood: "fruit" }),
  "midnight-jazz": base("midnight-jazz", "Midnight Jazz", "Smoky blue club", {
    "--bg": "#0c1020", "--bg-elevated": "#171d33", "--fg": "#e6e0ff", "--fg-muted": "#8f93b8",
    "--accent": "#7aa2ff", "--accent-soft": "rgba(122,162,255,0.16)", "--line": "rgba(230,224,255,0.12)",
    "--glow": "rgba(255,180,80,0.2)", "--panel": "rgba(12,16,32,0.55)", "--danger": "#ff8a8a",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "coral-reef": base("coral-reef", "Coral Reef", "Warm reef shallows", {
    "--bg": "#071820", "--bg-elevated": "#0f2c38", "--fg": "#dff7f2", "--fg-muted": "#7eb0a8",
    "--accent": "#ff7f6a", "--accent-soft": "rgba(255,127,106,0.16)", "--line": "rgba(223,247,242,0.12)",
    "--glow": "rgba(80,220,200,0.28)", "--panel": "rgba(8,24,32,0.55)", "--danger": "#ff9a9a",
  }, { displayFont: "humanist", musicMood: "tide" }),
  wheatfield: base("wheatfield", "Wheatfield", "Late summer grain", {
    "--bg": "#1c160c", "--bg-elevated": "#2c2212", "--fg": "#f3e6c4", "--fg-muted": "#b5a278",
    "--accent": "#e0b84a", "--accent-soft": "rgba(224,184,74,0.16)", "--line": "rgba(243,230,196,0.12)",
    "--glow": "rgba(224,184,74,0.25)", "--panel": "rgba(28,22,12,0.55)", "--danger": "#d08070",
  }, { displayFont: "serif-sharp", bodyFont: "slab", musicMood: "heat" }),
  mercury: base("mercury", "Mercury", "Liquid metal sheen", {
    "--bg": "#121416", "--bg-elevated": "#1c2024", "--fg": "#e8ecef", "--fg-muted": "#8b949e",
    "--accent": "#c0c8d0", "--accent-soft": "rgba(192,200,208,0.14)", "--line": "rgba(232,236,239,0.12)",
    "--glow": "rgba(200,220,240,0.25)", "--panel": "rgba(18,20,24,0.55)", "--danger": "#d08080",
  }, { displayFont: "mono-lit", bodyFont: "sans", musicMood: "concrete" }),
  machinery: base("machinery", "Machinery", "Industrial pulse", {
    "--bg": "#101214", "--bg-elevated": "#1a1e22", "--fg": "#e4e8ea", "--fg-muted": "#8a9298",
    "--accent": "#ffb000", "--accent-soft": "rgba(255,176,0,0.14)", "--line": "rgba(228,232,234,0.12)",
    "--glow": "rgba(255,176,0,0.2)", "--panel": "rgba(16,18,20,0.55)", "--danger": "#ff6060",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "concrete" }),
  "paper-lantern": base("paper-lantern", "Paper Lantern", "Warm festival glow", {
    /* Festival multi-glow — warmer/peachier than candlelit single pool */
    "--bg": "#1b110e", "--bg-elevated": "#2c1c16", "--fg": "#ffe9d6", "--fg-muted": "#b89a82",
    "--accent": "#ffb478", "--accent-soft": "rgba(255,180,120,0.16)", "--line": "rgba(255,233,214,0.13)",
    "--glow": "rgba(255,168,88,0.32)", "--panel": "rgba(28,18,14,0.56)", "--danger": "#ff8080",
  }, { displayFont: "serif-sharp", musicMood: "ember" }),
  "cinema-red": base("cinema-red", "Cinema Red", "Velvet darkroom", {
    "--bg": "#14080c", "--bg-elevated": "#240e14", "--fg": "#f8e8ec", "--fg-muted": "#b88898",
    "--accent": "#ff3a5c", "--accent-soft": "rgba(255,58,92,0.14)", "--line": "rgba(248,232,236,0.12)",
    "--glow": "rgba(255,60,90,0.25)", "--panel": "rgba(20,8,12,0.55)", "--danger": "#ff8080",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "saffron-dust": base("saffron-dust", "Saffron Dust", "Spice-light air", {
    "--bg": "#1a140c", "--bg-elevated": "#2a2010", "--fg": "#fff0d8", "--fg-muted": "#b8a078",
    "--accent": "#ffb020", "--accent-soft": "rgba(255,176,32,0.16)", "--line": "rgba(255,240,216,0.12)",
    "--glow": "rgba(255,176,32,0.28)", "--panel": "rgba(26,20,12,0.55)", "--danger": "#e07070",
  }, { displayFont: "serif-sharp", musicMood: "heat" }),
  "deep-well": base("deep-well", "Deep Well", "Vertical dark water", {
    "--bg": "#060a10", "--bg-elevated": "#0e1620", "--fg": "#dce6f0", "--fg-muted": "#7a90a8",
    "--accent": "#4a90c8", "--accent-soft": "rgba(74,144,200,0.14)", "--line": "rgba(220,230,240,0.12)",
    "--glow": "rgba(74,144,200,0.28)", "--panel": "rgba(6,10,16,0.55)", "--danger": "#d08080",
  }, { displayFont: "humanist", bodyFont: "sans", musicMood: "tide" }),
};

/** Retired theme ids remapped onto kept cousins (snapshot / stored keys). */
export const THEME_ALIASES: Record<string, ThemeId> = {
  "lilac-storm": "aurora",
  "ember-ash": "volcanic",
  "glacier-split": "arctic-ice",
  "moss-stone": "forest",
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

/** Map aliases → ThemeId, then accept only keys present in THEMES. */
export function resolveThemeId(
  value: string | null | undefined
): ThemeId | null {
  if (!value) return null;
  const mapped = THEME_ALIASES[value] ?? value;
  return mapped in THEMES ? (mapped as ThemeId) : null;
}

/** True only for current ThemeIds (not retired aliases). Prefer resolveThemeId for stored keys. */
export function isThemeId(value: string | null | undefined): value is ThemeId {
  return !!value && value in THEMES;
}
