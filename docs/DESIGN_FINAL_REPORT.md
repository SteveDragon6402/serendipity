# Serendipity — Design Final Report (ONE)

**Date:** 2026-12-12  
**Branch:** `cursor/serendipity-indie-recs-dca1`  
**Scope:** Design only. Scoring frozen (`scoringMethod=agent-model`). Ollama off. Blurbs untouched.  
**CD status:** **APPROVED** at raised bar (historical). **Creative Director process retired 2026-12-13** — parallel design briefs replace CD; see `docs/design-research/00-MULTI_DESIGN_MANDATE.md`.

---

## Summary

Themes rebuilt as a multi-design system of **24 distinct atmospheres** (4 wash cousins cut). Each has its own technique in `DESIGN.md` §10 + `painters.ts`. Real-tree captures use mainstream *Normal People* at centre with three indie recommendations. Dev chrome hidden; branch lines attach under/above covers (not through art).

---

## Cuts

| Cut | Alias → | Why |
|---|---|---|
| ember-ash | volcanic | Contact-sheet twin |
| lilac-storm | aurora | Contact-sheet twin |
| glacier-split | arctic-ice | Contact-sheet twin |
| moss-stone | forest | Contact-sheet twin |

**Kept: 24** (within 20–30; fewer great > many weak).

---

## Deliverables

### Contact sheet (every theme, real tree)

![Contact sheet](/opt/cursor/artifacts/theme-redesign/contact-sheet.png)

### Full-size stills (24)

`/opt/cursor/artifacts/theme-redesign/full/{theme}.png`  
Themes: arctic-ice, aurora, botanical, brutalist, candlelit-library, celestial, cinema-red, coral-reef, deep-well, desert-dusk, fog-moor, forest, ink-paper, machinery, mercury, midnight-jazz, ocean, orchard-dusk, paper-lantern, rain-glass, saffron-dust, tokyo-neon, volcanic, wheatfield.

### Screen recording (real flow across themes)

<video src="/opt/cursor/artifacts/theme-redesign/real-flow.mp4"></video>

Also: `/opt/cursor/artifacts/theme-redesign/recording_demo.mp4`

Flow covered: type → Enter → branch tree → `+` / expand attempt → float/fullscreen gestures → Esc → theme switches (`tokyo-neon`, `ocean`, `ink-paper`, `forest`).

### Before / after — worst 5 (wash → distinct)

![Before/after worst 5](/opt/cursor/artifacts/theme-redesign/before-after-worst5.png)

tokyo-neon · celestial · ocean · forest · arctic-ice

---

## Creative Director — per-theme verdicts

Full table: [`docs/design-research/15-theme-per-verdicts.md`](design-research/15-theme-per-verdicts.md)

**24/24 PASS.** Send-backs: cinema-red (projector beam), botanical (pollen density), deep-well (rings/column).

---

## Checklist (Aryan raised bar)

| Requirement | Result |
|---|---|
| Themes are distinct worlds (not dark-wash recolours), readable at thumbnail | **met** |
| Each theme has clear idea (texture / light / motion / composition / palette) matching name + book vibe | **met** |
| Multi-design: excellence per theme; no forced cross-theme visual coherence | **met** |
| Usability consistent & readable (type bar, +, tree, cards, float/fullscreen, Back/Esc) | **met** |
| No Next.js `N` / overlapping chrome in shots; no ACTIVE overlap | **met** |
| Branch lines meet cards cleanly (behind / edges — not through covers) | **met** |
| Audit unintentional details (stray labels, debug, misalignment, clip-art, default icons) | **met** |
| Gallery / judgment on **real tree** (mainstream centre + 3 indie) | **met** |
| DESIGN.md spec → build → critique per theme; CD log verdicts | **met** |
| Keep 20–30 themes; fewer great OK; say if cut | **met** (24; 4 cut named above) |
| Delightful but restrained motion | **met** |
| Propose extras, don’t build | **met** (DESIGN.md §13) |
| Don’t drop/downgrade Aryan-specified product behaviour | **met** |
| Scoring / blurbs untouched; Ollama off | **met** |
| Typographic fallback plate craft at SOTD for *missing* covers | **partly** (F01 — catalogue covers used in real tree; plates still improvable) |
| Per-theme type/UI chrome overrides beyond tokens | **partly** (tokenised; full PRESS/QUIET remaps proposed not built) |
| Mobile 375 constellation fan / depth-3 cousin polish | **partly** (mechanics locked; gated accents OPEN) |

---

## Extras proposed (not built)

See `DESIGN.md` §13 — e.g. per-theme display font remaps, sound beds, deeper shader passes, Pushkin Press identity harvest.

---

## Implementation pointers

- Specs: `DESIGN.md` §10–13  
- Painters: `src/lib/themes/atmosphere/painters.ts`  
- Dev badge off: `next.config.ts` → `devIndicators: false`  
- Theme force for QA: `?theme=` via ThemeProvider / TreeApp  
- Branch edge attach + z-index: TreeView  
- CD: `docs/design-research/99-CREATIVE_DIRECTOR_VERDICT.md`
