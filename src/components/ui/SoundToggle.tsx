"use client";

import { useTheme } from "@/components/themes/ThemeProvider";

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
      <span className="sound-toggle__glyph" aria-hidden>
        {soundOn ? "♪" : "♯"}
      </span>
      <span>{soundOn ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
