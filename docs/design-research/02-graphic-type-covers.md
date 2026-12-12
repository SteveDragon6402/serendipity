# 02 — Graphic / Type Covers Intake

**Lane:** Graphic design — covers as objects + typographic plates  
**Date:** 2026-12-12  
**Sources:** DESIGN.md §8; `BookCover.tsx`; Fitzcarraldo / NYRB / Charco inspo; product tree artifacts

---

## Thesis

Covers are **physical objects in a quiet room**, not thumbnails in a list. Real publisher art wins whenever present. When missing, the fallback must feel like a **press plate** (series system), never a grey box or AI mush gradient.

---

## What good covers look like (from inspo)

### Fitzcarraldo (`inspo-art-01`, type specimen)
- Uniform courage: same format language across titles.
- International Klein Blue as material, not decoration.
- Type carries authority; no illustration clutter.
- **Steal for Serendipity fallbacks:** democratic plate geometry; severe hierarchy; paper tactility; press mark as whisper.

### NYRB Classics (`inspo-art-02`)
- Full-bleed art + signature title box (series template).
- Eclectic artworks unified by *system*, not sameness of image.
- **Steal:** template discipline for missing-cover plates (rule + title + author + micro press), while real covers stay untouched.

### Charco (`inspo-art-03`)
- Covers as merchandise heroes; colour blocks; translation-press confidence.
- **Steal:** let cover chroma dominate UI; never fight with accent fills.

### Digital tree proof (`visual-rework-desktop-tree-3levels-final`)
- Real Fitzcarraldo whites + Rooney sardine + Charco hands prove the product: **covers are the brand.**
- Hairline connectors subordinate. Correct.

---

## Shipped object recipe (keep / raise)

| Element | Spec | Status |
|---|---|---|
| Perspective | ~2° Y on tree; flatten hover/float/hero | Keep |
| Sheen | Soft-light overlay | Keep — tune per light themes |
| Spine edge | Gradient edge light | Keep |
| Real image | Prefer publisher art; fail on tiny/broken | Keep |
| Fallback plate | Dual radial + linear from title hue; initials; thin rule; “Serendipity” press; title + author | **FAIL bar** — still reads as dark slab (F01) |

### Current fallback critique (hard)
`BookCover` typographic plate uses dark HSL washes (`hsl … 17% / 11% / 8%`) + large initials. At tree scale this reads as **generic dark rectangle with letters**, not a letterpress object. Would not earn indie-press respect.

**Raise the recipe (directive to Graphic):**
1. Higher key or paper-ink contrast options (not always void-dark).
2. Optical title sizing that fills the plate like a real series (not tiny text under giant initials).
3. Grain / ink bleed / letterpress edge — material, not CSS card.
4. Initials optional or secondary; title is the hero of the plate.
5. Specimen sheet of 12 fallbacks at tree + float sizes before CD re-check.

---

## Type on covers vs UI type

- **On real covers:** never redraw publisher type.
- **On fallbacks:** use display face (default Cormorant) with press restraint; track titles carefully; avoid Outfit on the plate body.
- **Under multi-design:** a theme *may* shift plate paper colour / ink colour to match its room (ink-paper cream plate vs celestial night plate) — document per theme if used.

---

## Branch graphics (adjacent)

- Hairline (~0.85px) accent-mixed stroke; soft glow via drop-shadow only.
- S-curves (root/constellation), not orthogonal elbows.
- No arrowheads, no labels, no flowing-data dashes.

---

## DON'Ts

- No `#888` slabs / `/cover-fallback.svg` as visible end state.
- No clip-art books, shelves, moons as cover substitutes.
- No multi-layer neon glow stacks on cover chrome.
- No cards framing covers on the tree.
- No system stamps (ORIGIN, score ranks) on cover faces.

---

## Acceptance for F01 clear

CD will clear fallbacks only when a blind test against Fitzcarraldo/NYRB empty-state courage does not embarrass the plate at 118×210 and at float size.
