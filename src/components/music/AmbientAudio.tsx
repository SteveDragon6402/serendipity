"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/themes/ThemeProvider";
import { THEMES } from "@/lib/themes/definitions";
import { trackForMood } from "@/lib/music/tracks";

const TARGET_VOLUME = 0.35;
const FADE_MS = 700;

/**
 * Theme-mapped ambient loops (CC0 OGG files under /public/music).
 * Off until the user enables Sound; HTMLAudioElement.loop for seamless replay.
 */
export function AmbientAudio() {
  const { soundOn, theme, reducedMotion } = useTheme();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackIdRef = useRef<string | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;
    audioRef.current = audio;

    return () => {
      if (fadeTimerRef.current != null) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
      trackIdRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;

    const clearFade = () => {
      if (fadeTimerRef.current != null) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };

    const fadeTo = (to: number, ms: number) =>
      new Promise<void>((resolve) => {
        clearFade();
        if (ms <= 0 || reducedMotionRef.current) {
          audio.volume = to;
          resolve();
          return;
        }
        const from = audio.volume;
        const started = performance.now();
        fadeTimerRef.current = window.setInterval(() => {
          const t = Math.min(1, (performance.now() - started) / ms);
          audio.volume = from + (to - from) * t;
          if (t >= 1) {
            clearFade();
            resolve();
          }
        }, 32);
      });

    const run = async () => {
      if (!soundOn) {
        await fadeTo(0, FADE_MS);
        if (!cancelled) audio.pause();
        return;
      }

      const mood = THEMES[theme].musicMood;
      const track = trackForMood(mood);
      const sameTrack = trackIdRef.current === track.id;

      try {
        if (!sameTrack) {
          if (!audio.paused && audio.src) {
            await fadeTo(0, FADE_MS / 2);
            if (cancelled) return;
          }
          audio.src = track.src;
          audio.loop = true;
          trackIdRef.current = track.id;
          await audio.play();
          if (cancelled) return;
          await fadeTo(TARGET_VOLUME, FADE_MS);
        } else if (audio.paused) {
          await audio.play();
          if (cancelled) return;
          await fadeTo(TARGET_VOLUME, FADE_MS);
        }
      } catch {
        // Autoplay / decode failures leave playback paused until the next toggle.
      }
    };

    void run();

    return () => {
      cancelled = true;
      clearFade();
    };
  }, [soundOn, theme]);

  return null;
}
