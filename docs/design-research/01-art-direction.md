# 01 — Art Direction Intake

**Lane:** Art direction (CD synthesis from DESIGN.md + `/opt/cursor/artifacts/inspo-*` + live product)  
**Date:** 2026-12-12  
**Mandate:** Multi-design. Each theme is its own exhibition. Usability locks only.

---

## North star (locked)

*A quiet constellation of books — discovered by feel, never by label — in atmospheres that behave like weather, not wallpaper.*

Serendipity is a **literary instrument**, not a discovery dashboard. Empty state may feel like a private-press catalogue in a dark room; planted states may feel like entirely different rooms. Themes diverge boldly. Craft never drops.

---

## What we steal (prior art)

| Source | Artifact | Steal | Refuse |
|---|---|---|---|
| Fitzcarraldo Editions | `inspo-art-01`, `inspo-type-fitzcarraldo` | IKB courage; paper grain as material; democracy of covers; Albertus-adjacent serenity; hero = type + colour field | Sale banners, utility chrome density, any “Shop Now” retail noise in product UI |
| NYRB Classics | `inspo-art-02` | Series discipline; covers as primary objects; oxblood/white/black contrast; quiet filter chrome | Catalogue grids as the product metaphor; wishlist floating FABs |
| Charco Press | `inspo-art-03` | Forest hush; cream-on-deep-green; covers as tactile merchandise; indie UK warmth | Lifestyle flat-lays as hero; multi-CTA button stacks in first viewport |
| Pushkin Press | `inspo-art-04` | *(Capture failed — Cloudflare interstitial)* | Treat as **gap**: re-harvest later; do not invent Pushkin from memory |
| Active Theory | `inspo-art-05` | Atmosphere as volume (particles, material light); mood without UI explanation | Demo-reel chrome logos; “browser not supported” theatricality as product pattern |
| Lusion / high-contrast digital | `inspo-art-06` | Radical scale contrast; binary discipline; loading as typography | Oversized progress as permanent chrome |

Digital spatial refs (from DESIGN.md §3): Obys tactile books; Miranda editorial void; Kim Seunghyuk constellation scrub; Locomotive / Resn atmospheric WebGL as mood.

---

## Emotional register

**Yes:** celestial · literary · hush · discovery · chance · tactile · editorial · void · craft · warmth-through-restraint  

**No:** dashboard · wireframe · clip-art · stock-gradient · AI-purple · comic · skeuomorphic-shelf · system-label · glassmorphism-soup · Inter-default

---

## Composition rules (cross-theme usability)

1. **Brand first on empty.** “Serendipity” is the hero. After removing SOUND / studio marks, the viewport must still read as this product.
2. **Covers are the only heroes once planted.** Atmosphere supports; never competes with cover art.
3. **Atmosphere = weather.** Shader/canvas fields. No shelves, moons, trees-as-icons, neon-sign props, emoji rain.
4. **One job per surface.** Landing = plant. Tree = navigate. Float = decide. Fullscreen = read.
5. **No system language in product UI.** No ORIGIN / BRANCH / theme-name pills / radial ranks. (Atelier may label themes for QA only.)
6. **Multi-design over false family.** Do not sand 28 moods into one look. Judge each world alone at SOTD bar.

---

## Current product read (CD, not signed)

- Landing (`visual-rework-desktop-landing-final`): Correct emptiness budget — wordmark, whisper, type bar, celestial field. Promising; not yet SOTD-signed (grain/glow still generic-nebula adjacent).
- Tree (`visual-rework-desktop-tree-3levels-final`): Covers carry the room; hairline branches OK; theme field must prove distinctness beyond dark teal wash.
- Light themes (`ink-paper`, `brutalist` gallery): Correct divergence direction — paper/concrete daylight vs void. Keep pushing technique, not just invert tokens.
- Celestial atelier copy still says **“orbits”** (`definitions.ts` / `profiles.ts`) — **regressive** vs orbital ban. Fix language + kill residual arc stroke in painter.

---

## CD directives to specialists

- Art/motion: 28 *ideas*, not 28 recolours. If two gallery frames are indistinguishable at arm’s length → fail.
- Graphic: fallback plates must earn Fitzcarraldo/NYRB respect — current dark HSL slabs do not (F01).
- UI/Layout A/B: propose a *default* language **and** per-theme override hooks. Reject any brief that forces one chrome for all moods.
- Never trade always-3 / theme-fit / float→back / 375px for prettier frames.

---

## Open art flags

| ID | Issue |
|---|---|
| F01 | Typographic fallback covers = dark slabs |
| F05 | Dark-wash cousins across several atmospheres |
| F08 | Celestial still marketed as “orbits” |
| F09 | Celestial painter residual circular stroke (orbit ghost) |
