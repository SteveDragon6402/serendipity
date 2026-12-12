"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/themes/ThemeProvider";
import { THEMES } from "@/lib/themes/definitions";

/**
 * Generative ambient audio via Web Audio API.
 * Fully original synthesis — no copyrighted samples.
 * Remains silent until the user enables sound.
 */
export function AmbientAudio() {
  const { soundOn, theme, reducedMotion } = useTheme();
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{
    master: GainNode;
    oscA: OscillatorNode;
    oscB: OscillatorNode;
    noise: AudioBufferSourceNode;
    noiseGain: GainNode;
    filter: BiquadFilterNode;
  } | null>(null);

  useEffect(() => {
    if (!soundOn) {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
        nodesRef.current = null;
      }
      return;
    }

    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 600;

    oscA.type = "sine";
    oscB.type = "triangle";
    oscA.frequency.value = 110;
    oscB.frequency.value = 164.5;

    const gainA = ctx.createGain();
    const gainB = ctx.createGain();
    gainA.gain.value = 0.03;
    gainB.gain.value = 0.02;
    oscA.connect(gainA).connect(filter);
    oscB.connect(gainB).connect(filter);
    filter.connect(master);

    // soft noise bed
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 800;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.015;
    noise.connect(noiseFilter).connect(noiseGain).connect(master);

    oscA.start();
    oscB.start();
    noise.start();

    master.gain.exponentialRampToValueAtTime(0.7, ctx.currentTime + 1.2);
    nodesRef.current = { master, oscA, oscB, noise, noiseGain, filter };

    return () => {
      void ctx.close();
      ctxRef.current = null;
      nodesRef.current = null;
    };
  }, [soundOn]);

  useEffect(() => {
    const nodes = nodesRef.current;
    const ctx = ctxRef.current;
    if (!nodes || !ctx || !soundOn) return;

    const mood = THEMES[theme].musicMood;
    const map: Record<string, { a: number; b: number; cut: number; noise: number }> = {
      stars: { a: 98, b: 147, cut: 520, noise: 0.012 },
      tide: { a: 82, b: 123, cut: 480, noise: 0.02 },
      canopy: { a: 110, b: 146, cut: 700, noise: 0.018 },
      heat: { a: 73, b: 110, cut: 400, noise: 0.01 },
      rain: { a: 90, b: 135, cut: 900, noise: 0.028 },
      neon: { a: 130, b: 196, cut: 1200, noise: 0.016 },
      ink: { a: 100, b: 150, cut: 450, noise: 0.008 },
      garden: { a: 120, b: 180, cut: 750, noise: 0.014 },
      north: { a: 140, b: 210, cut: 1000, noise: 0.015 },
      ember: { a: 85, b: 128, cut: 380, noise: 0.011 },
      concrete: { a: 60, b: 90, cut: 300, noise: 0.02 },
      mist: { a: 95, b: 142, cut: 550, noise: 0.022 },
      magma: { a: 55, b: 82, cut: 350, noise: 0.017 },
      glass: { a: 160, b: 240, cut: 1400, noise: 0.01 },
      fruit: { a: 115, b: 172, cut: 680, noise: 0.013 },
    };
    const m = map[mood] || map.stars;
    const now = ctx.currentTime;
    const glide = reducedMotion ? 0.05 : 1.4;
    nodes.oscA.frequency.linearRampToValueAtTime(m.a, now + glide);
    nodes.oscB.frequency.linearRampToValueAtTime(m.b, now + glide);
    nodes.filter.frequency.linearRampToValueAtTime(m.cut, now + glide);
    nodes.noiseGain.gain.linearRampToValueAtTime(m.noise, now + glide);
  }, [theme, soundOn, reducedMotion]);

  return null;
}
