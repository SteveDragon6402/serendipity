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
      {soundOn ? "Sound on" : "Sound"}
    </button>
  );
}
