# Serendipity — Design Direction

> North star: *A quiet constellation of books — discovered by feel, never by label — in atmospheres that behave like weather, not wallpaper.*

This document is the single source of truth for visual, motion, and interaction craft. Interaction features are frozen; only look, feel, and atmosphere evolve here.

## Multi-design system (Aryan correction)

Serendipity is **not** one visual brand stretched across 28 skins. It is a **MULTI-DESIGN** system:

- Each theme is its **own visual world** — own palette, atmosphere technique, and, when it serves the mood, own type treatment and UI chrome styling.
- **Bold divergence between themes is welcome.** Themes are not required to look related.
- What every theme must be: exceptionally designed on its own terms — intentional, crafted, no clip-art, no defaults, nothing generic.
- What must stay shared: **usability only** — interaction patterns, legibility/contrast, always-3 tree mechanics, float → fullscreen → back, 375px behaviour, deliberate theme transitions.

Each theme is judged **individually** against a world-class bar, not against consistency with its neighbours. Parallel design briefs (not a Creative Director gatekeeper) own craft slices; the design-system lead integrates.

---

## 1. Concept & essence

Serendipity is a **literary instrument**, not a recommendation dashboard. The empty state may open like a private press catalogue in a dark room — but once themes shift, the product may feel like an entirely different exhibition each time.

Once a book is planted, covers become the only heroes. Branches are fine root/constellation lines. Themes are **complete design worlds that belong to the book** — felt as light, grain, fog, water, heat, paper, neon, concrete — never announced as UI labels, never illustrated with clip-art objects.

**Chance** appears as: restrained cursor fields, slow atmospheric drift, branch lines that draw themselves, and deliberate theme transitions on every `+`. Never as confetti, never as random clip-art moons.

### Emotional keywords
celestial · literary · hush · discovery · chance · tactile · editorial · void · craft · warmth-through-restraint

### Anti-keywords (refuse)
dashboard · wireframe · clip-art · stock-gradient · AI-purple · comic · skeuomorphic-shelf · system-label · glassmorphism-soup · Inter-default

---

## 2. Principles

1. **Brand first.** On landing, “Serendipity” is the hero. Nothing outranks it.
2. **Covers are objects.** Real art with edge light and depth; elegant typographic plates when missing — never grey boxes.
3. **Atmosphere, not illustration.** Shader/canvas fields only. No literal bookshelves, moons, trees-as-icons, neon signs drawn as props.
4. **One job per surface.** Landing = plant. Tree = navigate. Float = decide. Fullscreen = read.
5. **No system language.** Never show ORIGIN, BRANCH A/B/C, theme names, radial ranks.
6. **Restrained motion.** Delightful, 60fps, `prefers-reduced-motion` freezes fields and shortens springs.
7. **Every element deliberate.** If it looks default, it is wrong.
8. **Themes are ideas, not recolours.** Each of the 28 moods has a distinct technique — and may carry its own type/UI accent language.
9. **Multi-design over false consistency.** Do not sand themes into one look. Judge each world on its own craft.

---

## 3. References (synthesised)

### Publishing identities
| Reference | Steal |
|---|---|
| [Fitzcarraldo Editions](https://fitzcarraldoeditions.com) / [Fonts In Use](https://fontsinuse.com/uses/50700/fitzcarraldo-editions-book-series) | Uniform typographic courage; IKB discipline; democracy of covers; French-flap quiet |
| Faber & Faber identity | Literary serif authority; British press restraint |
| Penguin Modern Classics | Colour-blocked series systems; covers as series objects |
| NYRB / Pushkin / Semiotext(e) | Flat colour + type; intellectual cool; no decorative noise |
| Charco / Galley Beggar / Daunt | Indie UK texture; covers as primary marketing |

### Design-forward digital
| Reference | Steal |
|---|---|
| [Obys Design Books](https://www.awwwards.com/obys-design-books.html) | Tactile book objects; reduce visual noise when everything is visible |
| [Miranda Paper Portfolio](https://www.awwwards.com/inspiration/miranda-paper-portfolio-horizontal-slider-navigation) | Editorial empty space; magazine microcopy restraint |
| [KIM SEUNGHYUK — Project Constellations](https://www.awwwards.com/inspiration/project-constellations-scroll-scrubbing-kim-seunghyuk) | Constellation spatial metaphor |
| Locomotive / Active Theory / Lusion / Resn | Atmospheric WebGL as mood, not demo reel |
| Are.na / Readymag / Godly.website | Curated emptiness; portfolio-grade hierarchy |
| TUNDRÄ aurora write-up / Book of Shaders / Shadertoy | FBM, domain warp, caustics, grain dither |

Research agent briefs (Phase 1) are archived under `/opt/cursor/artifacts/inspo-*` and folded into §§4–9.

---

## 4. Type system

**Usability lock (every theme):** same roles, sizes, hierarchy; UI chrome always **Instrument Sans**.  
**Multi-design display/body:** each theme resolves a distinctive OFL pair via `THEME_FACE_OVERRIDES` in `src/lib/themes/typography.ts` (roles remain fallback buckets).

### Role fallbacks (when no override)

| Token | Face (OFL / `next/font`) |
|---|---|
| `editorial` | Newsreader |
| `serif-sharp` | Fraunces |
| `humanist` | Instrument Serif |
| `geometric` | Space Grotesk |
| `mono-lit` | IBM Plex Mono |
| `bodyFont: serif` | Literata |
| `bodyFont: sans` | Instrument Sans |
| `bodyFont: slab` | Bitter |
| UI (locked) | Instrument Sans |

### Per-theme faces (all OFL · `next/font/google`)

| Theme | Display | Body |
|---|---|---|
| celestial | Newsreader | Literata |
| ocean | Libre Baskerville | Source Serif 4 |
| forest | Spectral | Literata |
| desert-dusk | Fraunces | Source Serif 4 |
| rain-glass | Bodoni Moda | Instrument Sans |
| tokyo-neon | Syne | Space Grotesk |
| ink-paper | EB Garamond | Literata |
| botanical | Young Serif | Literata |
| aurora | Unbounded | Space Grotesk |
| candlelit-library | Instrument Serif | Newsreader |
| brutalist | Archivo | IBM Plex Sans |
| fog-moor | Lora | Source Serif 4 |
| volcanic | Oswald | Space Grotesk |
| arctic-ice | Alegreya Sans | Instrument Sans |
| orchard-dusk | Playfair Display | Literata |
| midnight-jazz | Bricolage Grotesque | IBM Plex Sans |
| coral-reef | Petrona | Literata |
| wheatfield | Bitter | Bitter |
| mercury | IBM Plex Mono | IBM Plex Sans |
| machinery | Chakra Petch | IBM Plex Sans |
| paper-lantern | Gilda Display | Literata |
| cinema-red | Barlow Condensed | DM Sans |
| saffron-dust | Alegreya | Source Serif 4 |
| deep-well | Crimson Pro | Instrument Sans |

Default empty-state stacks: Newsreader display + Literata body + Instrument Sans UI. Specimens: `/atelier/type`. Optical weight/tracking overrides via `--display-weight` / `--display-tracking` / `--title-tracking`.

**Architecture:** `src/lib/themes/typography.ts` registries (`FONT_FACES`, role maps, `THEME_FACE_OVERRIDES`). ThemeProvider applies resolved stacks. Face loads live in `layout.tsx` only — not painters.

No Inter, Roboto, Arial as primary. UI chrome languages: **QUIET RULE** vs **PRESS SLAB** (`07-ui-direction-chosen.md`).

**Extras proposed (not building):** per-theme italic quote faces; Fontshare General Sans self-host; Klim/Commercial Type purchase for a future “press” tier.

---

## 5. Colour system

### Tokens (per theme)
`--bg` · `--bg-elevated` · `--fg` · `--fg-muted` · `--accent` · `--accent-soft` · `--line` · `--glow` · `--panel` · `--danger`

### Rules
- Covers cast their own colour; UI never fights the cover.
- Light themes (`ink-paper`, `brutalist`, `arctic-ice`) invert shadow language (softer, cooler drop shadows).
- Accent is for branch lines, plus hover, and pooled light — not for large fills.
- No stock purple→indigo hero gradients. Lilac Storm is a *weather* idea, not “AI purple.”

Exact hex + rationale live in **§10 Theme specs**.

---

## 6. Spacing & layout

Scale: `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96`.

**Default geometry (Optical Well Cascade — `10-layout-direction-chosen.md`, clear-floor raised 2026-12-13):**
- Landing: vertically centred with slight upward optical bias; generous void above/below type bar.
- Tree: root in upper optical third; children fan **down only**; footprint = cover + meta + `+`; `levelGap` = footprint + ~56–64px connector corridor (runtime `treeMetrics()` ≈ 320–340 desktop); sibling base 176 / 160 / 148; clear-floor ≥ cover width + 16px; rank-2 stretch 1.28; depth spread factor prefer 0.08 (fall back 0.05 if collisions). **Zero overlaps** desktop + 375.
- Camera: `focusRoot` on plant/first triad; no hard auto-reframe on every deep expand; Esc/back restores prior camera; 375 zoom fits triad (~0.52–0.78).
- Float: max 640px; cover | type; footer (buy + open) outside scroll.
- Fullscreen: ~980px; cover column + reading column → stack ≤700.

**Theme accent (gated):** Golden-Angle Constellation Fan may apply on `celestial` / `aurora` / `lilac-storm` / `mercury` only after 375 clear-floor proof — never as the product default.

---

## 7. Motion language

Tokens live in `src/components/tree/motion.ts`. Hover micro-motion stays quiet (node lift −2px, `+` scale 1.05) — no bounce balloons, no new interaction patterns.

| Event | Feel | Spec |
|---|---|---|
| Landing enter | Soft fade/rise | `tweenLand` 0.45s ease-out-expo, stagger 80ms via `branchDelay` |
| Branch line | Drawn ink | pathLength 0→1, `tweenBranch` 0.7s, radial delay |
| Cover settle | Spring soft | `springSettle` stiffness 280, damping 34 (near-critical) |
| Theme crossfade | Weather change | 700ms canvas opacity; tokens at 180ms (`THEME_*_MS`) |
| Float | Lift | `springFloat`, y 24→0 |
| Fullscreen | Expand | shared layoutId cover + `springExpand` |
| Cursor field | Breath | low-alpha particles; disabled if reduced motion |

`prefers-reduced-motion`: freeze atmosphere to a single painted frame; zero path draws (paths appear fully inked); springs/tweens duration 0; instant theme swap; cover perspective tween off.

---

## 8. Covers, branches, cursor, iconography

### Covers
- Perspective hint (~2° Y) on tree; flatten on hover/float/hero.
- Sheen (soft-light) + spine edge gradient.
- Fallback: typographic **press plate** (series system), not a dark slab — title optically dominant; thin rule; micro “Serendipity” press mark; author; optional initials secondary. Material grain / ink contrast required. Never `#888` slab. CD flag **F01** until specimens clear.

### Branches
- Hairline (~0.85px) accent-mixed stroke; soft glow via drop-shadow.
- S-curves (root/constellation), not orthogonal elbows.
- No arrowheads, no labels.

### Cursor
- Subtle field only on empty/tree; never a branded gimmick cursor shape.

### Iconography
- Only: `→` submit, `+` expand, `←` back, text “Sound”. No icon packs.

---

## 9. Explicit DON'Ts

- No ORIGIN / BRANCH A/B/C / theme name pills / radial ranks in UI.
- No clip-art shelves, moons, books-as-props, cartoon rain drops.
- No default shadcn/MUI look; no multi-layer neon glow stacks.
- No stock purple-on-white; no cream+#terracotta cliché as the *default* brand (ink-paper may use cream as one of 28 moods).
- No cards in the hero; float panel is the only interaction card.
- No new features in this pass (extras listed at end of report only).

---

## 10. Theme specs (28)

Each theme: **mood** · **vibe region** · **references** · **palette** · **technique** · **motion/cursor** · **type/cover/branch adapt** · **why**.

### 10.1 `celestial`
- **Mood:** Quiet night vault; wonder without kitsch — deliberate quiet pole, not empty default.
- **Vibes:** lucid_strange↑, calm_charged↓, light_dark mid-high.
- **Refs:** Active Theory night fields; Fitzcarraldo hush; Shadertoy starfields (no cartoon orbits).
- **Palette:** bg `#06080e` (void) · elevated `#0c121c` · fg `#e8e6df` · muted `#9aa3b5` · accent `#c9b896` (starlight metal) · glow `rgba(150,170,255,0.32)`.
- **Technique:** Cool vault gradient + soft dust-lane darkeners; indigo/violet/blue FBM nebula blooms; dense far/near pinprick starfield; sparse metal guide glints. **No** orbital ellipses, moons, star stickers, constellation drawings, or “orbits” copy.
- **Motion/cursor:** Slow nebula drift + restrained twinkle; cursor lifts local hush glow. Reduced-motion freezes a readable starfield + nebula still.
- **Adapt:** Branch lines cool-silver; covers keep warm paper sheen.
- **Why:** Default empty-state — discovery as looking up. Distinct from aurora (points ≠ curtains) and jazz (void ≠ club haze).

### 10.2 `ocean`
- **Mood:** Open-sea pressure; cool tide under surface light.
- **Vibes:** calm↑, languid↑, warm_cold cold.
- **Refs:** Dave Hoskins / joltz0r caustic nets; Lusion water pieces.
- **Palette:** `#031820` / `#0a2a38` / `#d5f2ec` / `#6f9ea8` / accent `#3ecfc4` / cyan glow.
- **Technique:** Iterative caustic net (stacked trig feedback veins) + horizontal swell arcs; abyss floor glow. Cool cyan only — no rings, shafts, or warm coral.
- **Motion/cursor:** Net phase drifts (`timeScale≈0.45`); cursor adds gentle UV swell. Reduced: frozen caustic frame.
- **Why:** Translated/coastal cool literary fiction.

### 10.3 `forest`
- **Mood:** Canopy dapples; chlorophyll hush.
- **Refs:** Book of Shaders noise; forest light photography (not trees drawn).
- **Palette:** `#08110b` / `#142218` / `#e6edd9` / `#8aa182` / `#9ec45e`.
- **Technique:** Seven volumetric god-ray shafts with turbulence occlusion + sparse soft light dapples; deep understory for title contrast. No tree/leaf iconography.
- **Motion/cursor:** Shafts sway slowly; lean toward cursor x.
- **Why:** Ecology, essays, pastoral literary.

### 10.4 `desert-dusk`
- **Mood:** Heat haze at blue hour; layered dunes.
- **Palette:** `#160e0b` / `#2a1712` / `#f6e6d4` / `#b58d72` / `#e08a4d` + cool blue-hour sky wash.
- **Technique:** Blue-hour sky gradient → layered dune silhouettes + mirage shear bands + rising heat shimmer columns. **No sun disk / sun icon.**
- **Why:** Hot, propulsive, arid narratives.

### 10.5 `rain-glass`
- **Mood:** Fogged cool pane; daylight grey (light world — not a dark-water twin).
- **Refs:** BigWings Heartfelt technique (inspiration only); film still wet glass.
- **Palette:** `#b8c4d0` / `#cdd6e0` / `#121820` / `#3e4e5e` / accent `#2a4a6a` / white glow.
- **Technique:** Frost veils + stick–slide droplet trails with bead tips + condensation grit. Cursor clears local fog.
- **Motion/cursor:** Trails fall with sawtooth stick/slide; reduced: static fog + ~12 frozen beads.
- **Why:** Melancholy contemporary realism.

### 10.6 `tokyo-neon`
- **Mood:** Wet asphalt neon bleed — hot magenta/cyan pillars on cool black (not purple soup).
- **Palette:** `#06080c` / `#0e1218` / `#eef4f8` / `#7a8a9a` / `#ff2ec8` + cyan glow `#00e6ff`.
- **Technique:** Horizontal wet scanlines + 3 vertical neon pillars with chroma-bleed twins + elongated puddle speculars. No neon-sign drawings.
- **Why:** Charged, urban, strange.

### 10.7 `ink-paper`
- **Mood:** Letterpress quiet; gallery daylight.
- **Refs:** Fitzcarraldo cream nonfiction; paper grain close-ups.
- **Palette:** `#f3eee4` / `#e9e2d4` / `#181612` / `#5a544a` / `#242220`.
- **Technique:** Warm cream paper plane + soft print corner burn + letterpress fibre grain + domain-warped ink blot with slow bleed tendrils. **≠** arctic cool wash.
- **Adapt:** Darker cover shadows; branch lines charcoal; muted meta stays ≥WCAG-ish on cream.
- **Why:** Severe lucid essays / plain prose.

### 10.8 `botanical`
- **Mood:** Herbarium light; pressed specimen calm.
- **Palette:** `#161f17` / `#223024` / `#eaf1e0` / `#96aa8a` / `#d4bc6e`.
- **Technique:** Crafty sparse pollen (~48 motes, Brownian rise) + gold specimen-table wash + soft canopy veil — never sparkle spam or vine/leaf drawings.
- **Motion/cursor:** Slow upward drift; gentle attract within 200px.
- **Why:** Nature writing, quiet gardens.

### 10.9 `aurora`
- **Mood:** Northern curtains — hush chance of light sheets, not neon architecture.
- **Refs:** TUNDRÄ aurora FBM+domain-warp; Crucible Corona; Codrops Ambient Aurora.
- **Palette:** `#050a12` / `#0c1624` / `#e7f2ff` / `#8799b5` / accent `#5dffb0` · glow `rgba(160,110,255,0.34)` (violet).
- **Technique:** Cold horizon wash + filled domain-warped curtain sheets (crown green/teal → violet tips) with bright spines; fine vertical filaments. Curtain geometry must read at thumbnail and at reduced-motion still — never as nebula blobs or jazz shafts.
- **Motion/cursor:** Soft lateral wave + pointer pull on curtains; local accent bloom under cursor.
- **Why:** Strange, airy, luminous books.

### 10.10 `candlelit-library`
- **Mood:** Amber hush; single pool of warm light.
- **Palette:** `#100c09` / `#1c1510` / `#f4ebdd` / `#a0907c` / `#e2a65c`.
- **Technique:** Floor-weighted single breathing amber radial with 1/f flicker + sparse dust motes — **no** shelves, candle PNGs, or multi-orb festival field (**≠** `paper-lantern`).
- **Why:** Intimate literary fiction.

### 10.11 `brutalist`
- **Mood:** Hard daylight on board-form concrete. PRESS SLAB chrome.
- **Palette:** `#cfcbc4` / `#bbb6ae` / `#0e0e0e` / `#3f3f3c` / `#0a0a0a`.
- **Technique:** Knife-edge daylight wash + vertical formwork ribs + aggregate grit + hard shadow massing + plinth rule. Almost anti-atmosphere; high ink contrast.
- **Why:** Severe, plain, architectural prose.

### 10.12 `fog-moor`
- **Mood:** Heather cloud; distance erased.
- **Palette:** `#1c1f1e` / `#282e2c` / `#e6e8e1` / `#949b93` / `#aeb9ad`.
- **Technique:** Four quiet horizontal fog sheets (cool grey-sage, not chlorophyll shafts) + soft mid veil; cursor clears a hole. Quieter than forest — not a recolour.
- **Motion/cursor:** Layered advect; fog-clear hole under pointer.
- **Why:** Gothic, rural, withheld.

### 10.13 `volcanic`
- **Mood:** Basalt; underlit magma.
- **Palette:** `#0a0505` / `#1a0c0a` / `#f7ebe4` / `#a88880` / `#ff4a1a`.
- **Technique:** Turbulent basalt mottling + pulsing magma crack network + bottom-weighted lava glow + sparse rising sparks. **≠ saffron-dust** (cracks/floor heat, not airborne spice).
- **Why:** Charged, severe, catastrophic.

### 10.14 `arctic-ice`
- **Mood:** Fracture light on pale ice.
- **Palette:** `#d4e4ee` / `#c4d6e4` / `#0f1c26` / `#3a5464` / `#2a6880`.
- **Technique:** Cool high-key ice shelf + ~62° crystalline diagonals + ridge noise + hash frost sparkles — **no** snowflake icons; deliberately **≠** warm `ink-paper` cream.
- **Adapt:** Soft/cool drop language on light field; tree meta charcoal-teal contrast.
- **Why:** Lucid, distant, crystalline structure.

### 10.15 `orchard-dusk`
- **Mood:** Late fruit; violet air.
- **Palette:** `#18101e` / `#26162e` / `#f2e6f0` / `#ab92a7` / `#db8ab2`.
- **Technique:** Breathing rose/violet fruit-bloom radials + slow downward petal ellipses (~28) — dusk fall, not green spore rise.
- **Motion/cursor:** Swirl centre tracks pointer; blooms breathe.
- **Why:** Tender, intimate, dusk narratives.

### 10.16 `midnight-jazz`
- **Mood:** Smoky blue club; brass warmth at the floor edge — nocturnal chance, not neon street.
- **Palette:** `#0a0e1c` / `#141a2e` / `#ebe6ff` / `#8f93b8` / accent `#8aabff` · glow `rgba(255,186,92,0.26)` (brass).
- **Technique:** Soft ceiling light shafts (organic cones — **not** tokyo neon slabs or signage); curling smoke ribbons; warm brass floor ellipses + rim motes. Reduced-motion keeps shafts + smoke wash + amber orbs readable.
- **Motion/cursor:** Shaft breath + smoke curl; mid spotlight tracks pointer lightly.
- **Why:** Rhythmic, nocturnal, stylish. Distinct from celestial void and aurora curtains.

### 10.17 `coral-reef`
- **Mood:** Warm shallow reef; living colour under cool water.
- **Palette:** `#0a1c22` / `#143640` / `#e8fff6` / `#7eb8a6` / accent `#ff6b55` / turquoise glow.
- **Technique:** Dual-hue caustic nets (coral + cyan, out of phase, upper-weighted, freq↑) + warm fleck clusters + biolume motes. No vertical shafts (≠ forest), no cool-only ocean net.
- **Motion/cursor:** Dual phase drift; motes attract to cursor. Reduced: static warm caustic + sparse motes.
- **Why:** Lush translated fiction; warm-strange.

### 10.18 `wheatfield`
- **Mood:** Late summer grain; wind; light heat pole.
- **Palette:** `#ebe0b8` / `#ddd0a0` / `#2a2210` / `#6a5c38` / `#a67c1a` (light straw — dark UI on luminous field).
- **Technique:** Pale sky wash + dense short golden grain strokes with shared wind phase + horizontal wind-wave bands. **No stalk/head illustrations.**
- **Why:** Pastoral, languid, golden hour.

### 10.19 `mercury`
- **Mood:** Liquid metal sheen. PRESS SLAB chrome.
- **Palette:** `#0e1012` / `#1a1e22` / `#f0f4f6` / `#8a949c` / `#d4dce4`.
- **Technique:** Brushed-metal grade + ridge-noise valleys + sharp anisotropic diagonal bands + quicksilver ripples + cursor-led specular lobe. Edge burn for die contrast.
- **Why:** Cool modernism; lucid-severe.

### ~~10.20 `ember-ash`~~ — CUT (2026-12-12)
Wash cousin of `volcanic`. Alias → `volcanic`.

### ~~10.21 `lilac-storm`~~ — CUT (2026-12-12)
Purple-front wash cousin of `aurora` / celestial. Alias → `aurora`.

### 10.22 `machinery`
- **Mood:** Industrial pulse; measured. PRESS SLAB chrome.
- **Palette:** `#0c0e10` / `#161a1e` / `#e8ecee` / `#8a9298` / `#ffb400`.
- **Technique:** 48px timing grid + faint hatch + HUD tick row + amber rectangular status pulses + oscilloscope scan rule. Never gear/cog drawings.
- **Why:** Systems, essays on labour/tech.

### 10.23 `paper-lantern`
- **Mood:** Warm festival glow through paper.
- **Palette:** `#1b110e` / `#2c1c16` / `#ffe9d6` / `#b89a82` / `#ffb478`.
- **Technique:** Soft multilobed warm festival orbs (bob + additive bloom) + paper grain speckles — **no** lantern outlines/disks/clip-art; **≠** candlelit single pool.
- **Why:** Tender communal warmth.

### ~~10.24 `glacier-split`~~ — CUT (2026-12-12)
Fracture cousin of `arctic-ice` / `deep-well`. Alias → `arctic-ice`.

### ~~10.25 `moss-stone`~~ — CUT (2026-12-12)
Green wash cousin of `forest` / `botanical`. Alias → `forest`.

### 10.26 `cinema-red`
- **Mood:** Velvet darkroom; projector bleed. Monochrome scarlet (≠ tokyo dual-hue).
- **Palette:** `#10060a` / `#1e0a10` / `#f8e8ec` / `#a87888` / `#ff2850`.
- **Technique:** Crafted volumetric beam cone from booth lamp → screen wash; film-gate flicker; dust motes along shaft only; heavy velvet vignette. No film-reel drawings.
- **Why:** Dramatic, narrative, charged intimacy.

### 10.27 `saffron-dust`
- **Mood:** Spice-light air; suspended ochre dust.
- **Palette:** `#1c150c` / `#2e2412` / `#fff4e0` / `#b8a078` / `#ffb018`.
- **Technique:** Upper-left volumetric spice cone + dense Brownian gold/ochre particulate (no crack network). **≠ volcanic.**
- **Why:** Sensory, ornate-leaning, heat.

### 10.28 `deep-well`
- **Mood:** Looking down a well; aperture into ink abyss.
- **Palette:** `#04060c` / `#0a1018` / `#dce8f4` / `#6e849c` / accent `#5aa0d8` / pale aperture glow.
- **Technique:** Bright circular mouth + narrow vertical column + concentric rings descending into black + shaft vignette. Vertical descent silhouette — not open-sea caustics.
- **Motion/cursor:** Rings descend slowly; cursor shifts aperture; bubbles shy away. Reduced: static aperture + one ring.
- **Why:** Introspective, deep, submerged psyche.

---

## 11. Implementation map

- `src/lib/themes/atmosphere/` — shared noise + per-theme painters
- `src/components/themes/ThemeCanvas.tsx` — thin host (resize, grain, vignette, dispatch)
- `src/lib/themes/definitions.ts` — tokens only
- `DESIGN.md` — this file; update when a theme is rebuilt

### Critique checklist (per theme screenshot)
- [ ] Distinct from neighbours at a glance (not a recolour)
- [ ] No literal objects
- [ ] Covers readable; branch lines visible but quiet
- [ ] Light themes still editorial
- [ ] Reduced-motion: still frame OK
- [ ] 375px: no clip-art compensation issues

---

## 12. Theme count & aliases (2026-12-12 redesign)

**Kept: 24.** Cut 4 wash cousins that failed the contact-sheet test: `ember-ash`, `lilac-storm`, `glacier-split`, `moss-stone`.

| Cut | Alias target |
|---|---|
| ember-ash | volcanic |
| lilac-storm | aurora |
| glacier-split | arctic-ice |
| moss-stone | forest |

Raised bar: each kept theme must be recognisable at thumbnail size with its own technique (not a recolour). Judge in the **real tree** (mainstream centre → 3 indie branches), not static atelier.

## 13. Extras proposed (not building now)

- Optional subtle cover tilt on pointer
- Saved “trail” of previous themes as a private history (no UI chrome)
- Prefetch next-branch covers
- Printable constellation export
- Constellation φ-fan accent (still gated F14–F16)
