/**
 * Bundled ambient tracks (CC0) and mood → file mapping.
 * Sources and full licence notes: docs/MUSIC_LICENCES.md
 */

export type MusicMood =
  | "stars"
  | "tide"
  | "canopy"
  | "heat"
  | "rain"
  | "neon"
  | "ink"
  | "garden"
  | "north"
  | "ember"
  | "concrete"
  | "mist"
  | "magma"
  | "glass"
  | "fruit";

export interface MusicTrack {
  id: string;
  /** Path under /public */
  src: string;
  title: string;
  artist: string;
  licence: "CC0";
  sourceUrl: string;
}

export const MUSIC_TRACKS: Record<string, MusicTrack> = {
  persistence: {
    id: "persistence",
    src: "/music/persistence.ogg",
    title: "Persistence",
    artist: "James Gargette (cinameng)",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/persistence",
  },
  aquaria: {
    id: "aquaria",
    src: "/music/aquaria.ogg",
    title: "Aquaria",
    artist: "cynicmusic",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/aquaria",
  },
  forest: {
    id: "forest",
    src: "/music/forest.ogg",
    title: "Forest Ambience",
    artist: "TinyWorlds",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/forest-ambience",
  },
  desert: {
    id: "desert",
    src: "/music/desert.ogg",
    title: "Desert Loop (Lo-Fi Remaster)",
    artist: "iamoneabe",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/desert-loop-lo-fi-remaster",
  },
  rain: {
    id: "rain",
    src: "/music/rain.ogg",
    title: "AMB Rain Loop 1",
    artist: "XeonFolf",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/amb-rain-loop-1",
  },
  scifi: {
    id: "scifi",
    src: "/music/scifi.ogg",
    title: "Scifi City – Ambient Loop",
    artist: "TinyWorlds",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/scifi-city-ambient-loop",
  },
  calm: {
    id: "calm",
    src: "/music/calm.ogg",
    title: "Calm Loop",
    artist: "wipics",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/calm-loop",
  },
  ethereal: {
    id: "ethereal",
    src: "/music/ethereal.ogg",
    title: "Ethereal Loop",
    artist: "wipics",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/ethereal-loop",
  },
  overshadow: {
    id: "overshadow",
    src: "/music/overshadow.ogg",
    title: "Overshadow",
    artist: "James Gargette (cinameng)",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/overshadow",
  },
  peaceful: {
    id: "peaceful",
    src: "/music/peaceful.ogg",
    title: "Peaceful Theme",
    artist: "Pebonius",
    licence: "CC0",
    sourceUrl: "https://opengameart.org/content/peaceful-theme",
  },
};

/** Map theme musicMood → track id */
export const MOOD_TO_TRACK: Record<string, keyof typeof MUSIC_TRACKS> = {
  stars: "persistence",
  tide: "aquaria",
  canopy: "forest",
  heat: "desert",
  rain: "rain",
  neon: "scifi",
  ink: "calm",
  garden: "peaceful",
  north: "ethereal",
  ember: "peaceful",
  concrete: "scifi",
  mist: "rain",
  magma: "overshadow",
  glass: "ethereal",
  fruit: "desert",
};

export function trackForMood(mood: string): MusicTrack {
  const id = MOOD_TO_TRACK[mood] ?? "persistence";
  return MUSIC_TRACKS[id];
}
