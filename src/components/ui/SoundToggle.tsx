"use client";

import { useTheme } from "@/components/themes/ThemeProvider";
import { Marks } from "@/components/ui/marks";

/**
 * Sound control — word-first labels + aria-pressed (chrome grammar).
 * Appearance (`.sound-toggle*` QUIET RULE / PRESS SLAB) owned by music-UI #3.
 */
export function SoundToggle() {
  const { soundOn, toggleSound } = useTheme();
  return (
    <button
      type="button"
      className="sound-toggle"
      onClick={toggleSound}
      aria-pressed={soundOn}
      aria-label={soundOn ? "Mute ambient sound" : "Enable ambient sound"}
    >
      {soundOn ? Marks.soundOn : Marks.soundOff}
    </button>
  );
}
