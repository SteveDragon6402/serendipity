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
  ocean: base("ocean", "Ocean", "Open-sea caustics", {
    "--bg": "#031820", "--bg-elevated": "#0a2a38", "--fg": "#d5f2ec", "--fg-muted": "#6f9ea8",
    "--accent": "#3ecfc4", "--accent-soft": "rgba(62,207,196,0.16)", "--line": "rgba(213,242,236,0.13)",
    "--glow": "rgba(70,210,230,0.34)", "--panel": "rgba(3,24,32,0.58)", "--danger": "#e09a7a",
  }, { displayFont: "humanist", musicMood: "tide" }),
  forest: base("forest", "Forest", "Canopy light", {
    "--bg": "#08110b", "--bg-elevated": "#142218", "--fg": "#e6edd9", "--fg-muted": "#8aa182",
    "--accent": "#9ec45e", "--accent-soft": "rgba(158,196,94,0.16)", "--line": "rgba(230,237,217,0.13)",
    "--glow": "rgba(110,168,78,0.3)", "--panel": "rgba(8,20,12,0.58)", "--danger": "#d4a28a",
  }, { displayFont: "humanist", musicMood: "canopy" }),
  "desert-dusk": base("desert-dusk", "Desert Dusk", "Heat haze", {
    "--bg": "#1a0f0c", "--bg-elevated": "#2a1712", "--fg": "#f3e2d0", "--fg-muted": "#b58d72",
    "--accent": "#e08a4d", "--accent-soft": "rgba(224,138,77,0.16)", "--line": "rgba(243,226,208,0.12)",
    "--glow": "rgba(230,140,80,0.28)", "--panel": "rgba(28,14,10,0.55)", "--danger": "#d46b6b",
  }, { displayFont: "serif-sharp", musicMood: "heat" }),
  "rain-glass": base("rain-glass", "Rain on Glass", "Fogged cool pane", {
    "--bg": "#b8c4d0", "--bg-elevated": "#cdd6e0", "--fg": "#121820", "--fg-muted": "#3e4e5e",
    "--accent": "#2a4a6a", "--accent-soft": "rgba(42,74,106,0.14)", "--line": "rgba(18,24,32,0.2)",
    "--glow": "rgba(255,255,255,0.5)", "--panel": "rgba(200,210,222,0.78)", "--danger": "#8b3a3a",
  }, { displayFont: "humanist", bodyFont: "sans", musicMood: "rain" }),
  "tokyo-neon": base("tokyo-neon", "Tokyo Neon", "Wet asphalt neon", {
    /* Asphalt black + hot magenta/cyan — not purple→indigo soup */
    "--bg": "#06080c", "--bg-elevated": "#0e1218", "--fg": "#eef4f8", "--fg-muted": "#7a8a9a",
    "--accent": "#ff2ec8", "--accent-soft": "rgba(255,46,200,0.14)", "--line": "rgba(238,244,248,0.14)",
    "--glow": "rgba(0,230,255,0.42)", "--panel": "rgba(6,8,12,0.62)", "--danger": "#ff6a6a",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "ink-paper": base("ink-paper", "Ink & Paper", "Letterpress quiet", {
    /* Warm gallery cream — not arctic cool wash; charcoal ink for meta contrast */
    "--bg": "#f3eee4", "--bg-elevated": "#e9e2d4", "--fg": "#181612", "--fg-muted": "#5a544a",
    "--accent": "#242220", "--accent-soft": "rgba(24,22,18,0.09)", "--line": "rgba(24,22,18,0.16)",
    "--glow": "rgba(24,22,18,0.07)", "--panel": "rgba(243,238,228,0.78)", "--danger": "#8b3a3a",
  }, { displayFont: "serif-sharp", musicMood: "ink" }),
  botanical: base("botanical", "Botanical", "Herbarium light", {
    "--bg": "#161f17", "--bg-elevated": "#223024", "--fg": "#eaf1e0", "--fg-muted": "#96aa8a",
    "--accent": "#d4bc6e", "--accent-soft": "rgba(212,188,110,0.16)", "--line": "rgba(234,241,224,0.12)",
    "--glow": "rgba(168,186,108,0.2)", "--panel": "rgba(20,32,22,0.56)", "--danger": "#c4876e",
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
    /* PRESS SLAB daylight — high ink-on-concrete contrast */
    "--bg": "#cfcbc4", "--bg-elevated": "#bbb6ae", "--fg": "#0e0e0e", "--fg-muted": "#3f3f3c",
    "--accent": "#0a0a0a", "--accent-soft": "rgba(0,0,0,0.1)", "--line": "rgba(14,14,14,0.28)",
    "--glow": "rgba(255,255,255,0.42)", "--panel": "rgba(207,203,196,0.78)", "--danger": "#7a2020",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "concrete" }),
  "fog-moor": base("fog-moor", "Fog Moor", "Heather cloud", {
    "--bg": "#1c1f1e", "--bg-elevated": "#282e2c", "--fg": "#e6e8e1", "--fg-muted": "#949b93",
    "--accent": "#aeb9ad", "--accent-soft": "rgba(174,185,173,0.14)", "--line": "rgba(230,232,225,0.12)",
    "--glow": "rgba(188,196,186,0.18)", "--panel": "rgba(26,30,28,0.58)", "--danger": "#c09090",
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
    "--bg": "#18101e", "--bg-elevated": "#26162e", "--fg": "#f2e6f0", "--fg-muted": "#ab92a7",
    "--accent": "#db8ab2", "--accent-soft": "rgba(219,138,178,0.14)", "--line": "rgba(242,230,240,0.12)",
    "--glow": "rgba(196,110,158,0.26)", "--panel": "rgba(22,14,30,0.58)", "--danger": "#d08080",
  }, { displayFont: "humanist", musicMood: "fruit" }),
  "midnight-jazz": base("midnight-jazz", "Midnight Jazz", "Smoky blue club", {
    "--bg": "#0c1020", "--bg-elevated": "#171d33", "--fg": "#e6e0ff", "--fg-muted": "#8f93b8",
    "--accent": "#7aa2ff", "--accent-soft": "rgba(122,162,255,0.16)", "--line": "rgba(230,224,255,0.12)",
    "--glow": "rgba(255,180,80,0.2)", "--panel": "rgba(12,16,32,0.55)", "--danger": "#ff8a8a",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "coral-reef": base("coral-reef", "Coral Reef", "Warm shallow dual caustics", {
    "--bg": "#0a1c22", "--bg-elevated": "#143640", "--fg": "#e8fff6", "--fg-muted": "#7eb8a6",
    "--accent": "#ff6b55", "--accent-soft": "rgba(255,107,85,0.16)", "--line": "rgba(232,255,246,0.13)",
    "--glow": "rgba(50,230,210,0.32)", "--panel": "rgba(10,28,34,0.55)", "--danger": "#ff9a9a",
  }, { displayFont: "humanist", musicMood: "tide" }),
  wheatfield: base("wheatfield", "Wheatfield", "Late summer grain", {
    "--bg": "#1c160c", "--bg-elevated": "#2c2212", "--fg": "#f3e6c4", "--fg-muted": "#b5a278",
    "--accent": "#e0b84a", "--accent-soft": "rgba(224,184,74,0.16)", "--line": "rgba(243,230,196,0.12)",
    "--glow": "rgba(224,184,74,0.25)", "--panel": "rgba(28,22,12,0.55)", "--danger": "#d08070",
  }, { displayFont: "serif-sharp", bodyFont: "slab", musicMood: "heat" }),
  mercury: base("mercury", "Mercury", "Liquid metal sheen", {
    /* PRESS SLAB — cooler metal, brighter silver for chrome dies */
    "--bg": "#0e1012", "--bg-elevated": "#1a1e22", "--fg": "#f0f4f6", "--fg-muted": "#8a949c",
    "--accent": "#d4dce4", "--accent-soft": "rgba(212,220,228,0.16)", "--line": "rgba(240,244,246,0.16)",
    "--glow": "rgba(220,235,255,0.35)", "--panel": "rgba(14,16,18,0.62)", "--danger": "#d08080",
  }, { displayFont: "mono-lit", bodyFont: "sans", musicMood: "concrete" }),
  machinery: base("machinery", "Machinery", "Industrial pulse", {
    /* PRESS SLAB — amber status on graphite; measured, not steampunk */
    "--bg": "#0c0e10", "--bg-elevated": "#161a1e", "--fg": "#e8ecee", "--fg-muted": "#8a9298",
    "--accent": "#ffb400", "--accent-soft": "rgba(255,180,0,0.16)", "--line": "rgba(232,236,238,0.16)",
    "--glow": "rgba(255,180,0,0.28)", "--panel": "rgba(12,14,16,0.62)", "--danger": "#ff6060",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "concrete" }),
  "paper-lantern": base("paper-lantern", "Paper Lantern", "Warm festival glow", {
    /* Festival multi-glow — warmer/peachier than candlelit single pool */
    "--bg": "#1b110e", "--bg-elevated": "#2c1c16", "--fg": "#ffe9d6", "--fg-muted": "#b89a82",
    "--accent": "#ffb478", "--accent-soft": "rgba(255,180,120,0.16)", "--line": "rgba(255,233,214,0.13)",
    "--glow": "rgba(255,168,88,0.32)", "--panel": "rgba(28,18,14,0.56)", "--danger": "#ff8080",
  }, { displayFont: "serif-sharp", musicMood: "ember" }),
  "cinema-red": base("cinema-red", "Cinema Red", "Velvet darkroom", {
    /* Velvet booth — monochrome scarlet, no cyan bleed */
    "--bg": "#10060a", "--bg-elevated": "#1e0a10", "--fg": "#f8e8ec", "--fg-muted": "#a87888",
    "--accent": "#ff2850", "--accent-soft": "rgba(255,40,80,0.16)", "--line": "rgba(248,232,236,0.14)",
    "--glow": "rgba(255,50,80,0.32)", "--panel": "rgba(16,6,10,0.62)", "--danger": "#ff8080",
  }, { displayFont: "geometric", bodyFont: "sans", musicMood: "neon" }),
  "saffron-dust": base("saffron-dust", "Saffron Dust", "Spice-light air", {
    "--bg": "#1a140c", "--bg-elevated": "#2a2010", "--fg": "#fff0d8", "--fg-muted": "#b8a078",
    "--accent": "#ffb020", "--accent-soft": "rgba(255,176,32,0.16)", "--line": "rgba(255,240,216,0.12)",
    "--glow": "rgba(255,176,32,0.28)", "--panel": "rgba(26,20,12,0.55)", "--danger": "#e07070",
  }, { displayFont: "serif-sharp", musicMood: "heat" }),
  "deep-well": base("deep-well", "Deep Well", "Abyss aperture descent", {
    "--bg": "#04060c", "--bg-elevated": "#0a1018", "--fg": "#dce8f4", "--fg-muted": "#6e849c",
    "--accent": "#5aa0d8", "--accent-soft": "rgba(90,160,216,0.14)", "--line": "rgba(220,232,244,0.12)",
    "--glow": "rgba(140,190,240,0.3)", "--panel": "rgba(4,6,12,0.6)", "--danger": "#d08080",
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
