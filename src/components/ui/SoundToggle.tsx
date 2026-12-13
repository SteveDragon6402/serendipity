"use client";

import { useTheme } from "@/components/themes/ThemeProvider";

/**
 * Ambient sound control — word-first, no speaker glyph.
 * Appearance (QUIET RULE underline / PRESS SLAB seal) lives in `.sound-toggle`
 * CSS; chrome brief owns surrounding control grammar.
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
      {soundOn ? "Sound on" : "Sound"}
    </button>
  );
}
