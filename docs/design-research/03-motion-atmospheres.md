# Serendipity — Motion / Generative Background Brief

**Audience:** engineers implementing theme atmospheres in `ThemeCanvas` (+ optional lightweight fragment shaders).  
**Stack constraint:** Next.js React, existing 2D canvas `ThemeCanvas`, `CursorField`, CSS theme tokens, `prefers-reduced-motion`. Prefer 2D canvas or one fullscreen-triangle fragment shader at 60fps.  
**Rule:** each of the 28 themes must read as a *distinct technique*, not a recolour of shared blobs/streaks. Current `paintMood` grouping (ocean≈coral≈deep-well, etc.) is insufficient.

---

## 0. Design principles (steal from studios)

| Studio / source | Steal |
|---|---|
| Active Theory | Fog + light instead of assets; GPU tiers decided up front; atmosphere earns WebGL only when it deepens mood |
| Lusion / Resn | Slow lerp, particle fields as *air*, never busy trails |
| Locomotive | Editorial scroll/enter choreography; restraint |
| Codrops Ambient Canvas (Sean Free) | Offscreen buffer + Simplex noise; aurora rays, swirl fields, coalescing glow — all Canvas2D |
| Book of Shaders (ch. 11–13) | Value/simplex noise → fBm → domain warp → turbulence/ridge |
| ATMOS / Leeroy | Custom grain last; cheap radial blur instead of DoF; palette-driven sky noise |

**Serendipity voice:** atmospheric field only — grain, fog, light, particles. No clip-art objects (no shelves, books, cartoon props). Palette always from CSS tokens (`--bg`, `--accent`, `--glow`).

---

## 1. Technique catalogue (28 themes)

For each theme: **technique name**, **renderer**, **algorithm sketch**, **key params**, **cursor coupling**, **reduced-motion freeze frame**, **refs**.

Shared units unless noted: `t` in seconds, UV in `[0,1]` with aspect correction `p = uv * vec2(aspect,1)`, noise scale in cycles-per-screen.

### 1. `celestial` — Starfield drift + nebula bloom
- **Technique:** Hash-sprinkled pinprick stars (parallax 2 layers) + 2–3 soft fBm nebula blobs; rare slow twinkle via `sin(t*0.8+i)`.
- **Renderer:** Canvas2D (stars as 1px fills) or FS fragment (cheaper for many stars).
- **Params:** `starCount=80..120`, `twinkleAmp=0.35`, `nebulaScale=0.45`, `nebulaSpeed=0.08`, `parallax={near:0.015,far:0.006}`, `glowAlpha=0.28`.
- **Cursor:** subtle warp of nebula center toward cursor (±40px, lerp 0.08).
- **Reduced:** static star field + one nebula; no twinkle.
- **Distinct from aurora:** point lights, not vertical ribbons.

### 2. `ocean` — Tileable caustic nets
- **Technique:** Dave Hoskins / joltz0r iterative caustic: loop `MAX_ITER=4..5` of `i = p + (cos/sin)` feedback; `c += 1/length(...)`; raise to power for bright veins. Tint with `--accent`/`--glow` over deep `--bg`.
- **Renderer:** Prefer lightweight fragment; Canvas2D fallback = 5–7 soft sine bands with domain-warped y (existing) *plus* second layer of intersecting bright arcs.
- **Params:** `maxIter=5`, `timeScale=0.45`, `inten=0.005`, `powBright=6`, `overlayAlpha=0.12`, `bandDepth=0.55` (stronger mid-frame).
- **Cursor:** displace UV by `(cursor-0.5)*0.03` (gentle swell).
- **Reduced:** one static caustic frame.
- **Ref:** Shadertoy `MdlXz8`.

### 3. `forest` — Canopy god-ray dapples
- **Technique:** Vertical shafts from top: noise-modulated width + soft radial dapples drifting under canopy. Not blobs — *shafts* with intermittent occlusion.
- **Renderer:** Canvas2D linear gradients + simplex-offset x; optional fragment for fBm mask.
- **Params:** `shaftCount=7`, `shaftSpeed=0.04`, `dappleScale=1.8`, `dappleAlpha=0.06`, `noiseOctaves=3`, `swayAmp=12px`.
- **Cursor:** shafts lean ±8° toward cursor x.
- **Reduced:** frozen dapples, no sway.
- **Distinct from botanical:** volumetric light shafts, not leaf speckles.

### 4. `desert-dusk` — Heat-haze mirage bands
- **Technique:** Horizontal displacement bands: sample a low-freq noise strip, shear columns by `sin(y*k + t)*amp`; warm ground bloom rising from bottom 40%.
- **Renderer:** Canvas2D: draw wash → apply vertical slice offsets via `drawImage` strips OR fragment UV warp `uv.x += 0.004*sin(uv.y*40 + t*2)`.
- **Params:** `warpAmp=0.004`, `warpFreq=38`, `warpSpeed=1.8`, `groundGlowH=0.42`, `shimmerAlpha=0.09`, `noiseScale=2.2`.
- **Cursor:** amplify warp within 180px of cursor.
- **Reduced:** static warm gradient + soft horizon glow, no warp.

### 5. `rain-glass` — Stick–slide droplet trails on fogged glass
- **Technique:** Inspired by BigWings Heartfelt (do **not** copy NC-licensed code verbatim): grid cells with one drop each; sawtooth stick/slide; trail clears fog; static condensation layer; mild UV refraction via finite differences.
- **Renderer:** Fragment preferred; Canvas2D: elongated teardrops + trails + frosted veil.
- **Params:** `rainAmount=0.55`, `grid=vec2(6,1)*2`, `dropSpeed=0.75`, `staticDensity=40`, `fogAlpha=0.35`, `trailBlur=3..5`, `timeScale=0.2`.
- **Cursor:** `rainAmount` ↑ near cursor; local fog clear radius 120px.
- **Reduced:** static fogged glass + 8–12 static droplets (no fall).
- **Ref:** Shadertoy `ltffzl` (technique inspiration only).

### 6. `tokyo-neon` — Wet-asphalt neon scanlines + chroma bleed
- **Technique:** Horizontal scanlines (1–2px, low alpha) + 2–3 vertical neon blooms with chromatic offset (±1–2px R/B); sparse specular “puddle” ellipses reflecting accent.
- **Renderer:** Canvas2D compositing `lighter` for blooms; optional CRT-lite fragment.
- **Params:** `scanlineGap=3`, `scanAlpha=0.06`, `bloomCount=3`, `bloomSpeed=0.035`, `chromaPx=1.5`, `pulseHz=0.15`, `puddleCount=4`.
- **Cursor:** neon bloom follows cursor with lag 0.1; scanlines intensify under cursor.
- **Reduced:** static neon washes, no pulse/scan animation.
- **Distinct from cinema-red / midnight-jazz:** electric dual-hue (magenta+cyan), scan structure.

### 7. `ink-paper` — Letterpress paper grain + slow ink bleed
- **Technique:** Warm paper base; animated film grain (multiply); occasional soft ink blot that expands then settles via domain-warped fBm threshold (multiply blend like print).
- **Renderer:** Canvas2D grain tile + radial blot OR OGL ink-field pattern (noise→warp→threshold→multiply→grain).
- **Params:** `grainAlpha=0.09`, `grainTile=128`, `bleedSpeed=0.06`, `bleedDensity=0.04`, `fbmOctaves=4`, `warpStrength=2.8`, `inkMultiply=0.92`.
- **Cursor:** micro ink speckles spawn near cursor (cap 3 concurrent).
- **Reduced:** static paper + grain, no bleed animation.
- **Ref:** Book of Shaders domain warp; Frontend Design Basics ink-field pipeline.

### 8. `botanical` — Herbarium spore drift / pollen field
- **Technique:** Sparse organic particles with Brownian + slow upward drift; soft green-gold soft-light washes; occasional petal-scale elliptical flakes (abstract, not leaf drawings).
- **Renderer:** Canvas2D particles (typed Float32Array, Codrops style).
- **Params:** `count=42`, `rise=0.008`, `brownian=0.012`, `size={0.6..2.4}`, `washAlpha=0.05`, `noiseSteer=0.35`.
- **Cursor:** gentle attract within 200px (reuse CursorField coupling).
- **Reduced:** static speckles, no drift.
- **Distinct from forest:** particulate pollen, not light shafts.

### 9. `aurora` — Vertical ribbon curtains (Codrops/nimitz family)
- **Technique:** Vertical rays along x, y-centered; offset by simplex(x,t); soft vertical gradient; offscreen blur then composite. Color ramp: green crown → teal → magenta tips.
- **Renderer:** Canvas2D offscreen blur (Codrops Demo #1) or fragment ribbon integrate.
- **Params:** `rayCount=14`, `noiseScale=0.0025`, `noiseSpeed=0.12`, `blurPx=8`, `alpha=0.45`, `heightBand=[0.15,0.85]`, `colorStops=3`.
- **Cursor:** local ribbon brightness + slight x-pull.
- **Reduced:** 3 soft static curtains.
- **Ref:** Shadertoy nimitz Auroras `XtGGRt`; Codrops Ambient Aurora.

### 10. `candlelit-library` — Flickering pooled amber light
- **Technique:** Single (or dual) radial light pool with 1/f flicker on radius + intensity; warm falloff; very sparse dust motes drifting through cone.
- **Renderer:** Canvas2D radial gradients; flicker via `r *= 1 + 0.04*sin(t*8)+0.02*sin(t*19)`.
- **Params:** `baseRadius=0.42*min(w,h)`, `flickerFast=8`, `flickerSlow=1.7`, `flickerAmp=0.05`, `moteCount=18`, `vignetteStrong=0.55`.
- **Cursor:** pool center eases toward cursor (max offset 60px).
- **Reduced:** steady warm pool, no flicker/motes.
- **Distinct from paper-lantern:** single intimate pool + flicker, not multi-glow orbs.

### 11. `brutalist` — Hard daylight slab / concrete grain
- **Technique:** Near-static hard directional wash (top-left), high-contrast concrete value-noise grain, occasional sharp shadow edge sliding very slowly. Cool, architectural, *not* soft fog.
- **Renderer:** Canvas2D + CSS-friendly grain overlay; noise as multiply.
- **Params:** `grainAlpha=0.14`, `noiseScale=6.5`, `edgeAngle=-18deg`, `edgeSpeed=0.008`, `washContrast=0.22`, `highlightAlpha=0.12`.
- **Cursor:** micro normal-map style highlight near cursor (cheap radial dodge).
- **Reduced:** static concrete grain + hard wash.

### 12. `fog-moor` — Layered volumetric fog sheets
- **Technique:** 3–5 horizontal mist banks; each layer = stretched fBm, different speed/alpha/y; far layers paler/slower. Optional soft holes (pointer clears).
- **Renderer:** Canvas2D stacked linear+noise washes OR WebGL layered fog (shadcn Fog pattern).
- **Params:** `layers=4`, `speeds=[0.015,0.028,0.04,0.055]`, `density=1.2`, `heightBand=0.55`, `noiseScale=1.1`, `grain=0.08`, `clearRadius=140`.
- **Cursor:** clear soft hole; slight advect of sheets.
- **Reduced:** one static mist photograph-like wash.
- **Ref:** layered fog React/WebGL patterns; lighthouse-in-fog beam×fog multiply idea.

### 13. `volcanic` — Basalt ember rise + heat distortion
- **Technique:** Embers as Gaussian sprites rising with sway (glslop bonfire pattern, simplified to 2D); bottom lava glow; mild UV heat warp above glow.
- **Renderer:** Canvas2D particles + bottom radial; optional fragment warp.
- **Params:** `emberCount=36`, `riseLife=3.5..7s`, `sway=0.3`, `hotColor→coolColor` lerp by life, `glowH=0.35`, `warpAmp=0.003`, `warpSpeed=1.2`.
- **Cursor:** embers slightly attract; glow brightens near cursor x.
- **Reduced:** static bottom glow + 8 frozen embers.
- **Ref:** XT95 flame `MdX3zr` (mood); ember sprite logic from volumetric fire writeups.

### 14. `arctic-ice` — Crystalline diagonals + frost sparkle
- **Technique:** Sparse diagonal fracture lines (SDF thin lines) with slow shimmer; micro ice sparkles (hash flashes); cold top-light.
- **Renderer:** Canvas2D strokes + sparkles.
- **Params:** `lineCount=10`, `angle=62deg`, `shimmerSpeed=0.1`, `lineAlpha=0.07`, `sparkleCount=40`, `sparkleDuty=0.08`, `noiseScale=3`.
- **Cursor:** local refraction shimmer (alpha bump).
- **Reduced:** static fractures, no sparkle.
- **Distinct from glacier-split:** light crystalline lattice on pale ground, not deep blue crevasse.

### 15. `orchard-dusk` — Soft fruit-fall dust / violet-rose pollen haze
- **Technique:** Slow downward “petals” (soft ellipses) + dual-tone haze (rose/violet) with very low-speed noise swirl (Codrops swirl lite).
- **Renderer:** Canvas2D.
- **Params:** `flakeCount=28`, `fall=0.01`, `swirlSteps=6`, `noiseSteer=0.5`, `hazeAlpha=0.08`, `size={2..7}`.
- **Cursor:** swirl center tracks cursor.
- **Reduced:** static haze + few flakes.
- **Distinct from botanical:** dusk fall + pink haze, not green spore rise.

### 16. `midnight-jazz` — Cigarette-smoke ribbons + warm rim light
- **Technique:** Long curling smoke plumes via simplex flow field (Codrops Swirl) with low particle count, heavy blur/trail; amber rim glow bottom-left; cool blue fill.
- **Renderer:** Canvas2D offscreen trail composite.
- **Params:** `particles=90`, `noiseSteps=8`, `speed=0.35`, `trailFade=0.08`, `blurPx=6`, `rimAlpha=0.1`, `blueFill=0.15`.
- **Cursor:** flow angle bias toward cursor.
- **Reduced:** soft static smoke wash + rim.
- **Distinct from tokyo-neon:** organic smoke, no scanlines; amber+indigo club light.

### 17. `coral-reef` — Warm shallow caustics + biolume motes
- **Technique:** Caustics like ocean but warmer palette, higher frequency, shallower (stronger top third); cyan/coral dual caustic layers out of phase; floating biolume dots.
- **Renderer:** Fragment caustic + Canvas motes, or dual Canvas sine nets.
- **Params:** `maxIter=5`, `timeScale=0.55`, `freqBoost=1.35`, `layerPhase=1.7`, `moteCount=24`, `coralTintMix=0.4`.
- **Cursor:** caustic UV nudge; motes attract.
- **Reduced:** static warm caustic frame.
- **Distinct from ocean:** warmer, busier, dual-hue, upper-weighted.

### 18. `wheatfield` — Wind-driven grain wave field
- **Technique:** Horizontal wind streaks / wheat-head noise: many thin vertical stems implied by short golden strokes oscillating with shared wind phase `sin(x*k + t*wind)`.
- **Renderer:** Canvas2D strokes (performant: ~120 strokes, not thousands).
- **Params:** `stemCount=140`, `windSpeed=1.1`, `windAmp=10px`, `noiseScale=0.8`, `goldAlpha=0.1`, `horizonGlow=0.2`.
- **Cursor:** local wind amp increase.
- **Reduced:** static gold field texture.
- **Anti-pattern:** do not draw literal wheat stalks as icons.

### 19. `mercury` — Liquid metal sheen / anisotropic highlight
- **Technique:** Domain-warped silver fBm with moving specular lobe; horizontal flow; high-contrast metallic grade (cool highlights, dark valleys).
- **Renderer:** Fragment preferred (cheap); Canvas2D soft bands + sliding specular ellipse.
- **Params:** `warpStrength=3.0`, `flowSpeed=0.2`, `specSharp=18`, `specAlpha=0.2`, `noiseScale=1.4`, `metalContrast=0.35`.
- **Cursor:** specular lobe follows cursor (primary interaction).
- **Reduced:** static brushed-metal gradient.
- **Ref:** Shadertoy interactive liquid metal `3tGXz3` (inspiration).

### 20. `ember-ash` — Cooling ash fall + residual glow
- **Technique:** Opposite of volcanic rise: ash flakes fall slowly, grey-orange; ground residual glow dims over a long sine; occasional dying spark.
- **Renderer:** Canvas2D.
- **Params:** `ashCount=50`, `fall=0.014`, `sway=0.025`, `glowPulse=0.05Hz`, `glowAlpha=0.12`, `sparkChance=0.002/frame`.
- **Cursor:** ash swirls aside from cursor (repel).
- **Reduced:** static ash speckles + dull glow.
- **Distinct from volcanic:** falling ash, cooler, quieter.

### 21. `lilac-storm` — Stormfront sheets + distant lightning veil
- **Technique:** Diagonal weather fronts (thick fog bands at ~25°) drifting; rare soft lightning flash = full-frame lilac multiply for 1–3 frames + afterglow decay; never literal bolt drawings.
- **Renderer:** Canvas2D.
- **Params:** `frontCount=3`, `drift=0.03`, `angle=25deg`, `flashInterval=8..14s`, `flashDecay=0.6s`, `veilAlpha=0.1`, `noiseScale=1.3`.
- **Cursor:** fronts warp around cursor.
- **Reduced:** static lilac storm wash, no flashes.

### 22. `machinery` — Industrial pulse / gear-adjacent timing grid
- **Technique:** Abstract: slow rotating polar ticks or radial “scanner” arc; amber status blips; faint isometric hatch noise — **not** literal gears/cogs.
- **Renderer:** Canvas2D.
- **Params:** `pulsePeriod=2.4s`, `arcSpan=40deg`, `blipCount=5`, `hatchAlpha=0.05`, `amberFlash=0.08`, `gridScale=48px`.
- **Cursor:** scanner bias toward cursor angle.
- **Reduced:** static hatch + one amber indicator.

### 23. `paper-lantern` — Multi-orb warm festival glow
- **Technique:** 3–5 soft floating lantern orbs (radial gradients) with slow bob; warm additive glow; paper grain; no lantern geometry outlines.
- **Renderer:** Canvas2D `lighter` composite.
- **Params:** `orbCount=4`, `bobAmp=14px`, `bobSpeed=0.35`, `orbRadius={80..160}`, `addAlpha=0.14`, `grain=0.06`.
- **Cursor:** nearest orb eases toward cursor.
- **Reduced:** static orbs.
- **Distinct from candlelit:** multiple floating glows, festival warmth.

### 24. `glacier-split` — Deep crevasse blue + fracture light
- **Technique:** Vertical/angled deep blue clefts (thick dark bands) with bright ice-edge highlights; slow inner glow breathing; crystalline spark along edges.
- **Renderer:** Canvas2D gradients + edge strokes.
- **Params:** `cleftCount=3`, `cleftWidth={40..120}`, `edgeAlpha=0.15`, `breathPeriod=6s`, `depthTint=#041018`, `sparkAlongEdge=12`.
- **Cursor:** highlight slides along nearest cleft edge.
- **Reduced:** static cleft composition.
- **Distinct from arctic-ice:** dark deep splits, not pale lattice.

### 25. `moss-stone` — Damp stone mottling + seepage
- **Technique:** Multifractal mottled green-grey patches (fBm absolute/turbulence); slow dark seepage drips (vertical soft streaks); wet specular dots.
- **Renderer:** Canvas2D noise patches or fragment fBm.
- **Params:** `mottleScale=2.6`, `octaves=5`, `seepageCount=6`, `seepSpeed=0.02`, `wetSpecks=20`, `alpha=0.12`.
- **Cursor:** wet speckles congregate near cursor.
- **Reduced:** static mottling.

### 26. `cinema-red` — Velvet darkroom / projector dust shaft
- **Technique:** Deep red radial falloff; single volumetric light shaft (projector) with dust motes drifting *along* the shaft; film gate flicker (very subtle exposure pulse).
- **Renderer:** Canvas2D.
- **Params:** `shaftAngle=-28deg`, `shaftWidth=0.18`, `dustCount=40`, `dustSpeed=0.02`, `gateFlicker=0.02 amp @ 24Hz-ish smoothed`, `redBloom=0.2`.
- **Cursor:** shaft aim subtly toward cursor.
- **Reduced:** static red shaft + dust.
- **Distinct from tokyo-neon:** monochrome red cinema, no cyan/scanlines.

### 27. `saffron-dust` — Spice particulate suspension
- **Technique:** Dense fine dust in volumetric light from upper-left; Brownian gold particles; warm haze; occasional swirl burst.
- **Renderer:** Canvas2D (many tiny points — keep ≤200, use Float32Array).
- **Params:** `dust=180`, `brownian=0.02`, `lightDir=(-0.4,-0.7)`, `hazeAlpha=0.1`, `swirlInterval=5s`, `size={0.4..1.4}`.
- **Cursor:** local vortex.
- **Reduced:** static dust photograph look.

### 28. `deep-well` — Vertical dark-water descent
- **Technique:** Strong vertical gradient (light ring near top, abyss below); slow descending caustic-ish rings; rare rising bubble motes; vignette heavy.
- **Renderer:** Canvas2D.
- **Params:** `ringCount=4`, `descend=0.025`, `bubbleCount=16`, `bubbleRise=0.03`, `abyssStart=0.35`, `vignette=0.65`, `ringAlpha=0.07`.
- **Cursor:** rings warp toward cursor x; bubbles shy away.
- **Reduced:** static well gradient + one ring.
- **Distinct from ocean:** vertical descent, top aperture, not open sea caustics.

---

## 2. Shared infrastructure recommendations

### 2.1 Noise
- Ship one shared **simplex/value noise** module (JS for Canvas; GLSL for FS). Prefer simplex for fields (Book of Shaders / Gustavson).
- Build **fBm** helper: `octaves=3..5`, `lacunarity=2.0`, `gain=0.5`.
- Variants used by themes:
  - `fbm` — clouds, fog, mercury
  - `turbulence = fbm(abs(n))` — moss, volcanic heat
  - `ridge` — glacier edges, ice
  - `domainWarp(p)` — ink-paper, mercury, coral (IQ-style nested fBm)

### 2.2 Grain overlay
- Keep existing 128×128 tile pattern approach; per-theme `grainAlpha` in `{0.04..0.14}`.
- Animate grain only for filmic themes (cinema-red, midnight-jazz, ink-paper) via tile offset or hash-in-time; others can use static tile (cheaper).
- Apply **last** before vignette (or after vignette at half strength) — ATMOS: grain is essential aesthetic glue.
- Optional CSS-only fallback: `filter` + SVG turbulence for reduced-GPU paths (not primary).

### 2.3 Vignette
- Shared radial vignette; theme params: `centerY` (0.38–0.5), `inner`, `outer`, `strength` (0.35–0.65).
- Light themes (ink-paper, arctic-ice, brutalist): invert or use soft *white* edge burn carefully — prefer darkening via `--bg` multiply still, just weaker.

### 2.4 Cursor displacement
- Existing `CursorField` stays as particle magnet dust.
- ThemeCanvas should accept shared `cursor: {x,y,sx,sy}` (smoothed) and apply **theme-specific** coupling (see catalogue) with max displacement caps so UI text never warps.
- Cap: UV warp ≤ 0.01–0.04; world offset ≤ 60px for light pools.

### 2.5 Architecture sketch
```
ThemeCanvas
  ├─ resize (dpr ≤ 2; optional quality scale 0.75 on low FPS)
  ├─ read CSS tokens
  ├─ NoiseLib / GrainTile / Vignette (shared)
  ├─ techniques[themeId].draw(ctx|gl, params, cursor, t)
  └─ prefers-reduced-motion → draw once + cancel raf
```
- Prefer **plugin map** `Record<ThemeId, Technique>` over giant switch with shared cases.
- Optional: one WebGL context for shader techniques; Canvas2D for particle/stroke techniques. Do not mount Three.js for backgrounds.

### 2.6 Performance helpers (Codrops)
- Offscreen canvas for blur/glow techniques (aurora, jazz smoke).
- `Float32Array` particle props, not heavy objects.
- Pause when `document.hidden` or offscreen (`IntersectionObserver`).
- Target ≤ ~2–3ms GPU/CPU for background on mid laptop.

---

## 3. Motion language (UI × atmosphere)

Existing tokens in `src/components/tree/motion.ts` are correct — keep editorial, critically damped springs. Atmosphere should sync emotionally, not fight them.

| Moment | Behavior | Timing |
|---|---|---|
| **Theme enter/exit** | Crossfade atmospheres: outgoing fades opacity 1→0 while incoming 0→1; optional 8–12px vertical drift of grain field. Do **not** hard-cut. CSS vars already swap; canvas should lerp palette 200–400ms or redraw with `globalAlpha` dual-buffer. | `tweenTheme` 0.7s, `easeEditorial` |
| **Branch path draw** | Keep `pathLength` 0→1 with `tweenBranch` 0.78s + radial stagger. Atmosphere: slight grain breath (alpha ±0.02) when a branch completes — once. | stagger via `branchDelay` |
| **Cover settle** | `springSettle` (stiffness 210 / damp 30). Atmosphere holds still; no parallax fight. Optional micro vignette deepen 5% on settle complete. | spring |
| **Float open** | `springFloat`; backdrop fade `tweenFade` 0.32s. Dim ThemeCanvas to ~70% opacity under float (CSS). CursorField already off in fullscreen. | spring + fade |
| **Expand / fullscreen** | `springExpand` weightier. Atmosphere can slowly zoom noise scale 1.0→1.04 over 1s (barely perceptible). | spring |
| **Theme technique tempo** | All field speeds in catalogue are **slow** (period often 5–20s). If it feels like a screensaver screensaver, halve speed. | — |

**Delight, restrained:** one micro-acknowledgement per user action max (branch complete grain breath OR cover settle vignette — not both stacked).

---

## 4. Named references (8+)

1. **Codrops — Ambient Canvas Backgrounds** (Sean Free, Canvas2D + Simplex): https://tympanus.net/codrops/2018/12/13/ambient-canvas-backgrounds/
2. **Book of Shaders — Noise**: https://thebookofshaders.com/11/
3. **Book of Shaders — fBm / domain warp**: https://thebookofshaders.com/13/
4. **Shadertoy — Tileable Water Caustic** (Dave Hoskins) `MdlXz8`: https://www.shadertoy.com/view/MdlXz8
5. **Shadertoy — Heartfelt** (BigWings) `ltffzl` — rain-on-glass *technique inspiration*; CC BY-NC-SA → reimplement, don’t paste: https://www.shadertoy.com/view/ltffzl
6. **Shadertoy — Auroras** (nimitz) `XtGGRt`: https://www.shadertoy.com/view/XtGGRt
7. **Shadertoy — Flame** (XT95) `MdX3zr`: https://www.shadertoy.com/view/MdX3zr
8. **Shadertoy — Star Nest** `XlfGRj`: https://www.shadertoy.com/view/XlfGRj
9. **Shadertoy — Neon Road** `WllSDM`: https://www.shadertoy.com/view/WllSDM
10. **Shadertoy — Interactive Liquid Metal** `3tGXz3`: https://www.shadertoy.com/view/3tGXz3
11. **Shadertoy — Domain Warping** (IQ) `4s23zz`: https://www.shadertoy.com/view/4s23zz
12. **Active Theory**: https://activetheory.net — fog/light over assets
13. **Lusion**: https://lusion.co — grading, restraint
14. **Locomotive**: https://locomotive.ca — editorial motion
15. **Resn**: https://resn.co.nz — atmospheric particles
16. **Frontend Design Basics — shader background**: https://frontenddesignbasics.vercel.app/docs/how-to/shader-background
17. **mattdesl gl-vignette-background**: https://github.com/mattdesl/gl-vignette-background
18. **Awwwards ATMOS case study** (grain + radial blur): https://www.awwwards.com/case-study-atmos.html

---

## 5. Performance budget & reduced-motion

### Budget
| Metric | Target |
|---|---|
| Background frame cost | ≤ 2.5ms desktop, ≤ 4ms mid mobile |
| DPR | `min(devicePixelRatio, 2)`; drop to 1 if FPS < 50 for 1s |
| Particles | ≤ 200 total across ThemeCanvas + CursorField |
| Shader iterations | caustic `MAX_ITER≤5`; fBm octaves ≤5; no raymarch in prod themes |
| Dual canvas | ThemeCanvas + CursorField OK; avoid third full-screen loop |
| Visibility | pause on `document.hidden`; IntersectionObserver |
| Memory | one 128px grain tile; optional one offscreen buffer ≤ viewport |

### Quality ladder
1. **High:** full technique + grain + cursor coupling  
2. **Medium:** technique at half particle/iter count, static grain  
3. **Low / reduced-motion:** single static frame of technique + grain + vignette  

### `prefers-reduced-motion`
Already wired in `ThemeProvider` / `ThemeCanvas` (`t` frozen, raf cancelled after one paint). Per technique:
- Freeze to a **readable** still that still signals mood (not empty flat color).
- Disable CursorField (already).
- Disable lightning flashes, heat warp, scanline scroll, ember rise.
- Keep static grain + vignette for print feel.

---

## 6. Anti-patterns (do not ship)

- **Clip-art orbits** / planet rings / cartoon moons for celestial  
- **Stock purple-to-indigo AI gradients** (especially lilac-storm — use weather fronts, not generic purple blob)  
- **Literal bookshelves, books, candles, lantern frames, wheat icons, gears, coral drawings**  
- **Busy particle trails** that compete with tree UI  
- **Recolour-only themes** — if two themes share the same draw path with different CSS vars, they are not done  
- **Glow spam / multi-layer drop shadows**  
- **Rounded-full neon pills as atmosphere**  
- **Copying NC-licensed Shadertoy sources** into the repo (Heartfelt) — reimplement the idea  
- **Three.js full scene** for a background behind a reading app  
- **Motion that exceeds UI motion** — atmosphere always slower/quieter than branch/cover springs  

---

## 7. Implementation order (suggested)

1. Extract shared `noise`, `grain`, `vignette`, cursor uniforms.  
2. Refactor `paintMood` → per-id technique modules (even if some temporarily thin).  
3. Prioritize techniques that currently collide: ocean / coral-reef / deep-well; rain-glass vs fog-moor; volcanic vs ember-ash; arctic-ice vs glacier-split; tokyo-neon vs cinema-red vs midnight-jazz; candlelit vs paper-lantern; forest vs botanical vs moss-stone.  
4. Add FPS watchdog + reduced-motion stills.  
5. Tune speeds against live tree UI so atmosphere never upstages covers.

---

## 8. Quick param defaults table

| Theme ID | Speed | Density | Noise scale | Grain α | Notes |
|---|---|---|---|---|---|
| celestial | 0.08 | stars 100 | nebula 0.45 | 0.06 | twinkle slow |
| ocean | 0.45 | caustic med | — | 0.07 | MAX_ITER 5 |
| forest | 0.04 | 7 shafts | 1.8 | 0.07 | dapples |
| desert-dusk | 1.8 | warp | 2.2 | 0.08 | heat shear |
| rain-glass | 0.2 | rain 0.55 | — | 0.05 | fog 0.35 |
| tokyo-neon | 0.035 | 3 blooms | — | 0.06 | scanlines |
| ink-paper | 0.06 | bleed 0.04 | warp 2.8 | 0.09 | multiply ink |
| botanical | 0.008 | 42 | 0.35 | 0.06 | pollen |
| aurora | 0.12 | 14 rays | 0.0025 | 0.05 | blur 8 |
| candlelit-library | flicker | 1 pool | — | 0.07 | dust 18 |
| brutalist | 0.008 | high grain | 6.5 | 0.14 | hard edge |
| fog-moor | 0.015–0.055 | 4 layers | 1.1 | 0.08 | sheets |
| volcanic | rise | 36 embers | — | 0.07 | bottom glow |
| arctic-ice | 0.1 | 10 lines | 3 | 0.05 | sparkle |
| orchard-dusk | 0.01 | 28 | swirl 6 | 0.06 | fall |
| midnight-jazz | 0.35 | 90 | steps 8 | 0.07 | smoke trail |
| coral-reef | 0.55 | dual | 1.35× | 0.06 | warm |
| wheatfield | 1.1 | 140 | 0.8 | 0.07 | wind |
| mercury | 0.2 | — | 1.4 | 0.05 | specular |
| ember-ash | 0.014 | 50 | — | 0.08 | fall |
| lilac-storm | 0.03 | 3 fronts | 1.3 | 0.07 | rare flash |
| machinery | 2.4s pulse | hatch | 48px | 0.06 | scanner |
| paper-lantern | 0.35 | 4 orbs | — | 0.06 | bob |
| glacier-split | 6s breath | 3 clefts | — | 0.05 | deep blue |
| moss-stone | 0.02 | seepage 6 | 2.6 | 0.08 | mottle |
| cinema-red | 0.02 | dust 40 | — | 0.09 | shaft |
| saffron-dust | brownian | 180 | — | 0.07 | spice |
| deep-well | 0.025 | 4 rings | — | 0.06 | abyss |

---

*Brief generated for Serendipity motion system. Existing code touchpoints: `ThemeCanvas.tsx`, `CursorField.tsx`, `ThemeProvider.tsx`, `definitions.ts`, `motion.ts`.*
