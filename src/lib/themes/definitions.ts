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
  | "orchard-dusk";

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  description: string;
  /** CSS custom properties applied to :root / data-theme */
  vars: Record<string, string>;
  /** Display + body font stack keys resolved in layout */
  displayFont: "editorial" | "geometric" | "serif-sharp" | "humanist" | "mono-lit";
  bodyFont: "serif" | "sans" | "slab";
  musicMood: "stars" | "tide" | "canopy" | "heat" | "rain" | "neon" | "ink" | "garden" | "north" | "ember" | "concrete" | "mist" | "magma" | "glass" | "fruit";
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  celestial: {
    id: "celestial",
    label: "Celestial",
    description: "Night sky, orbits, quiet constellations",
    displayFont: "editorial",
    bodyFont: "serif",
    musicMood: "stars",
    vars: {
      "--bg": "#07090f",
      "--bg-elevated": "#0e1420",
      "--fg": "#e8e6df",
      "--fg-muted": "#9aa3b5",
      "--accent": "#c9b896",
      "--accent-soft": "rgba(201,184,150,0.18)",
      "--line": "rgba(232,230,223,0.12)",
      "--glow": "rgba(170,190,255,0.35)",
      "--panel": "rgba(10,14,24,0.55)",
      "--danger": "#d48b8b",
    },
  },
  ocean: {
    id: "ocean",
    label: "Ocean",
    description: "Deep water, slow currents, phosphorescence",
    displayFont: "humanist",
    bodyFont: "serif",
    musicMood: "tide",
    vars: {
      "--bg": "#04131a",
      "--bg-elevated": "#0a2230",
      "--fg": "#d7efe8",
      "--fg-muted": "#7fa8b0",
      "--accent": "#5ec4c0",
      "--accent-soft": "rgba(94,196,192,0.16)",
      "--line": "rgba(215,239,232,0.12)",
      "--glow": "rgba(80,180,200,0.3)",
      "--panel": "rgba(4,22,32,0.55)",
      "--danger": "#e09a7a",
    },
  },
  forest: {
    id: "forest",
    label: "Forest",
    description: "Canopy light, moss, breathing green",
    displayFont: "editorial",
    bodyFont: "serif",
    musicMood: "canopy",
    vars: {
      "--bg": "#0b140e",
      "--bg-elevated": "#15241a",
      "--fg": "#e4ecd8",
      "--fg-muted": "#8ea387",
      "--accent": "#a3c26b",
      "--accent-soft": "rgba(163,194,107,0.16)",
      "--line": "rgba(228,236,216,0.12)",
      "--glow": "rgba(120,170,90,0.28)",
      "--panel": "rgba(10,22,14,0.55)",
      "--danger": "#d4a28a",
    },
  },
  "desert-dusk": {
    id: "desert-dusk",
    label: "Desert Dusk",
    description: "Heat haze, terracotta horizon, long shadows",
    displayFont: "serif-sharp",
    bodyFont: "serif",
    musicMood: "heat",
    vars: {
      "--bg": "#1a0f0c",
      "--bg-elevated": "#2a1712",
      "--fg": "#f3e2d0",
      "--fg-muted": "#b58d72",
      "--accent": "#e08a4d",
      "--accent-soft": "rgba(224,138,77,0.16)",
      "--line": "rgba(243,226,208,0.12)",
      "--glow": "rgba(230,140,80,0.28)",
      "--panel": "rgba(28,14,10,0.55)",
      "--danger": "#d46b6b",
    },
  },
  "rain-glass": {
    id: "rain-glass",
    label: "Rain on Glass",
    description: "Grey light, droplets, soft blur",
    displayFont: "humanist",
    bodyFont: "sans",
    musicMood: "rain",
    vars: {
      "--bg": "#12151a",
      "--bg-elevated": "#1c222b",
      "--fg": "#dce3ec",
      "--fg-muted": "#8b95a5",
      "--accent": "#8eb0d4",
      "--accent-soft": "rgba(142,176,212,0.16)",
      "--line": "rgba(220,227,236,0.12)",
      "--glow": "rgba(150,180,220,0.25)",
      "--panel": "rgba(16,20,28,0.55)",
      "--danger": "#c98b8b",
    },
  },
  "tokyo-neon": {
    id: "tokyo-neon",
    label: "Tokyo Neon",
    description: "Night alleys, magenta signage, wet asphalt",
    displayFont: "geometric",
    bodyFont: "sans",
    musicMood: "neon",
    vars: {
      "--bg": "#0a0612",
      "--bg-elevated": "#160d24",
      "--fg": "#f0e8ff",
      "--fg-muted": "#9a88b8",
      "--accent": "#ff4fd8",
      "--accent-soft": "rgba(255,79,216,0.14)",
      "--line": "rgba(240,232,255,0.12)",
      "--glow": "rgba(80,220,255,0.35)",
      "--panel": "rgba(12,6,22,0.55)",
      "--danger": "#ff7a7a",
    },
  },
  "ink-paper": {
    id: "ink-paper",
    label: "Ink & Paper",
    description: "Letterpress quiet, graphite, margins",
    displayFont: "serif-sharp",
    bodyFont: "serif",
    musicMood: "ink",
    vars: {
      "--bg": "#f4efe6",
      "--bg-elevated": "#ebe4d7",
      "--fg": "#1c1a17",
      "--fg-muted": "#6e675c",
      "--accent": "#2a2a2a",
      "--accent-soft": "rgba(28,26,23,0.08)",
      "--line": "rgba(28,26,23,0.14)",
      "--glow": "rgba(28,26,23,0.08)",
      "--panel": "rgba(244,239,230,0.72)",
      "--danger": "#8b3a3a",
    },
  },
  botanical: {
    id: "botanical",
    label: "Botanical",
    description: "Pressed leaves, herbarium light",
    displayFont: "editorial",
    bodyFont: "serif",
    musicMood: "garden",
    vars: {
      "--bg": "#142016",
      "--bg-elevated": "#1e3022",
      "--fg": "#e9f0df",
      "--fg-muted": "#93a788",
      "--accent": "#d2c07a",
      "--accent-soft": "rgba(210,192,122,0.16)",
      "--line": "rgba(233,240,223,0.12)",
      "--glow": "rgba(150,180,100,0.22)",
      "--panel": "rgba(18,30,20,0.55)",
      "--danger": "#c4876e",
    },
  },
  aurora: {
    id: "aurora",
    label: "Aurora",
    description: "Northern curtains, cold colour drift",
    displayFont: "editorial",
    bodyFont: "sans",
    musicMood: "north",
    vars: {
      "--bg": "#070b14",
      "--bg-elevated": "#101828",
      "--fg": "#e7f2ff",
      "--fg-muted": "#8799b5",
      "--accent": "#6dffb5",
      "--accent-soft": "rgba(109,255,181,0.14)",
      "--line": "rgba(231,242,255,0.12)",
      "--glow": "rgba(120,160,255,0.35)",
      "--panel": "rgba(8,12,24,0.55)",
      "--danger": "#ff9a9a",
    },
  },
  "candlelit-library": {
    id: "candlelit-library",
    label: "Candlelit Library",
    description: "Warm shelves, amber pools of light",
    displayFont: "editorial",
    bodyFont: "serif",
    musicMood: "ember",
    vars: {
      "--bg": "#140e09",
      "--bg-elevated": "#24180f",
      "--fg": "#f0e2c8",
      "--fg-muted": "#a89070",
      "--accent": "#e0a45a",
      "--accent-soft": "rgba(224,164,90,0.16)",
      "--line": "rgba(240,226,200,0.12)",
      "--glow": "rgba(230,160,70,0.28)",
      "--panel": "rgba(22,14,8,0.55)",
      "--danger": "#d07070",
    },
  },
  brutalist: {
    id: "brutalist",
    label: "Brutalist Concrete",
    description: "Mass, grid, hard edges, daylight slab",
    displayFont: "geometric",
    bodyFont: "sans",
    musicMood: "concrete",
    vars: {
      "--bg": "#c8c6c1",
      "--bg-elevated": "#b7b4ae",
      "--fg": "#161616",
      "--fg-muted": "#4a4a46",
      "--accent": "#111111",
      "--accent-soft": "rgba(0,0,0,0.08)",
      "--line": "rgba(22,22,22,0.2)",
      "--glow": "rgba(255,255,255,0.35)",
      "--panel": "rgba(200,198,193,0.7)",
      "--danger": "#7a2020",
    },
  },
  "fog-moor": {
    id: "fog-moor",
    label: "Fog Moor",
    description: "Heather, low cloud, distant stone",
    displayFont: "serif-sharp",
    bodyFont: "serif",
    musicMood: "mist",
    vars: {
      "--bg": "#1a1d1c",
      "--bg-elevated": "#262b29",
      "--fg": "#e4e6df",
      "--fg-muted": "#929990",
      "--accent": "#b7c4a8",
      "--accent-soft": "rgba(183,196,168,0.14)",
      "--line": "rgba(228,230,223,0.12)",
      "--glow": "rgba(180,190,170,0.2)",
      "--panel": "rgba(24,28,26,0.55)",
      "--danger": "#c09090",
    },
  },
  volcanic: {
    id: "volcanic",
    label: "Volcanic",
    description: "Basalt, ember veins, pressure",
    displayFont: "geometric",
    bodyFont: "sans",
    musicMood: "magma",
    vars: {
      "--bg": "#100808",
      "--bg-elevated": "#1e0e0c",
      "--fg": "#f5e6de",
      "--fg-muted": "#a88880",
      "--accent": "#ff5a2a",
      "--accent-soft": "rgba(255,90,42,0.14)",
      "--line": "rgba(245,230,222,0.12)",
      "--glow": "rgba(255,80,40,0.3)",
      "--panel": "rgba(18,8,8,0.55)",
      "--danger": "#ff8080",
    },
  },
  "arctic-ice": {
    id: "arctic-ice",
    label: "Arctic Ice",
    description: "Pale blue, fracture lines, thin air",
    displayFont: "humanist",
    bodyFont: "sans",
    musicMood: "glass",
    vars: {
      "--bg": "#dce8ef",
      "--bg-elevated": "#cfdde8",
      "--fg": "#132029",
      "--fg-muted": "#4d6472",
      "--accent": "#2f6f86",
      "--accent-soft": "rgba(47,111,134,0.12)",
      "--line": "rgba(19,32,41,0.14)",
      "--glow": "rgba(255,255,255,0.55)",
      "--panel": "rgba(220,232,239,0.7)",
      "--danger": "#8b3a3a",
    },
  },
  "orchard-dusk": {
    id: "orchard-dusk",
    label: "Orchard Dusk",
    description: "Late fruit, soft violet air, rows of trees",
    displayFont: "editorial",
    bodyFont: "serif",
    musicMood: "fruit",
    vars: {
      "--bg": "#1a1220",
      "--bg-elevated": "#281830",
      "--fg": "#f0e4ef",
      "--fg-muted": "#a890a4",
      "--accent": "#d98bb0",
      "--accent-soft": "rgba(217,139,176,0.14)",
      "--line": "rgba(240,228,239,0.12)",
      "--glow": "rgba(200,120,160,0.25)",
      "--panel": "rgba(24,16,32,0.55)",
      "--danger": "#d08080",
    },
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return !!value && value in THEMES;
}
