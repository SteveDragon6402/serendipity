# 03 — Motion / Atmospheres Intake

**Lane:** Motion + generative atmosphere  
**Date:** 2026-12-12  
**Sources:** DESIGN.md §7 + §10; `ThemeCanvas.tsx`; `atmosphere/painters.ts`; Active Theory / Lusion inspo; theme gallery frames

---

## Thesis

Atmosphere is **weather that changes with the book**, not wallpaper and not a WebGL demo reel. Motion is restrained, 60fps, editorial. Chance appears as slow drift, drawn branch ink, and deliberate theme crossfades — never confetti.

---

## Motion language (locked defaults)

| Event | Feel | Spec |
|---|---|---|
| Landing enter | Soft fade/rise | ~0.45s ease-out-expo, stagger ~80ms |
| Branch line | Drawn ink | pathLength 0→1, ~0.7s, radial delay |
| Cover settle | Soft spring | stiffness ~280, damping ~28 — critically damped, no bounce |
| Theme crossfade | Weather change | ~700ms canvas opacity; tokens ~180ms |
| Float | Lift | spring, y 24→0 |
| Fullscreen | Expand | shared `layoutId` cover |
| Cursor field | Breath | low-alpha; off if reduced motion |

`prefers-reduced-motion`: freeze atmosphere to one painted frame; zero path draws; instant theme swap.

---

## Technique doctrine (from refs)

| Ref | Steal |
|---|---|
| Active Theory (`inspo-art-05`) | Volumetric particles; material light; mood without UI copy |
| Lusion / high-contrast (`inspo-art-06`) | Precision timing; scale as drama; monochrome courage |
| TUNDRÄ / Book of Shaders / Shadertoy | FBM, domain warp, caustics, grain dither — abstract fields |
| Codrops rain/glass | Streaks as optics, not emoji drops |

**Refuse:** orbital ellipses, shelf motifs, cartoon moons, neon-sign props, gear clip-art, fish, leaves-as-icons, lightning bolts as stickers.

---

## Implementation map (current)

- `ThemeCanvas` — resize, grain, vignette, pointer, dispatch
- `paintThemeAtmosphere` — per-theme painters (28)
- Shared helpers: `baseWash`, `softOrb`, FBM/hash noise

### CD critique of current painters (interim)

**Working direction:** Distinct techniques are coded (caustics, rain streaks, neon slabs, aurora ribbons, fog sheets, etc.). Good intent.

**Not clearing SOTD yet:**
1. **Dark-wash cousins (F05):** Gallery frames for celestial / ocean / rain-glass / tokyo-neon still read as “dark void + soft orb + accent tint” at arm’s length. Technique must be *readable in a still* — not only when animated.
2. **Orbit ghost (F08/F09):** Celestial still draws a faint circular stroke; atelier copy still says “orbits.” Ban was explicit. Kill both.
3. **`baseWash` homogeneity:** Shared vertical elevated→bg wash makes many themes feel related against multi-design mandate. Light themes (ink-paper, brutalist, arctic-ice) prove divergence works — push that bravery into dark themes too (structure, not just hue).
4. **Soft-orb overuse:** Nebula blobs are the default AI-atmosphere tell. Prefer technique-forward marks (fracture lines, wind strokes, caustic bands, grit slabs) that photograph uniquely.

---

## Theme change feedback (no labels)

Every `+`:
1. Dual-canvas crossfade of field
2. Subtle grain / temperature shift
3. Optional soft audio duck if Sound on
4. ~0.6–0.8s editorial ease — never flash a theme name

---

## Cursor

- Subtle field on empty/tree only.
- Never a branded gimmick cursor shape.
- Pointer must not outrank covers or `+`.

---

## Gallery duty (before any APPROVED)

Full 28 stills in `/atelier` + side-by-side neighbour test. CD will fail any pair that looks like a recolour. Deliverable: `13-theme-gallery-critique.md` (not started as sign-off).

---

## DON'Ts

- No clip-art objects in painters.
- No bounce / overshoot / particle explosions on expand.
- No theme-name toasts.
- No ignoring reduced motion.
- No “demo reel” camera moves that break tree camera restore.
