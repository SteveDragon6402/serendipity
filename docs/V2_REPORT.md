# Serendipity — FULL report (a–h)

**Branch:** `cursor/serendipity-indie-recs-dca1`  
**Date:** 2026-12-12  
**CD verdict:** NOT APPROVED (multi-design craft bar; see `docs/design-research/99-CREATIVE_DIRECTOR_VERDICT.md`)

---

## a) Product & architecture

Local **Next.js 15** app for UK indie book recommendations.

- **UI:** branching tree — type a title → centre book → always **3** A/B/C children → `+` expands; pan/zoom canvas; float → fullscreen → back restores camera.
- **Themes:** **28** atmospheres via `ThemeCanvas` painters; theme fits book & rotates on each `+`; no system labels (ORIGIN/BRANCH removed).
- **Data:** SQLite + Drizzle; catalogue ingest + snapshot JSONL; Ollama LLM scoring path (`scripts/score-llm.ts`).
- **Design QA:** `/atelier` (and `/atelier/type`) — not linked from product.

**MULTI-DESIGN:** themes need **not** cohere visually. Each theme is its own world. Only usability locks are shared (interactions, contrast, always-3, float/fullscreen/back, 375px, deliberate transitions).

---

## b) Scoring & recommendations

| Method | Count (approx) |
|---|---|
| `llm` | ~14+ (must-haves rescored; indie batches continuing) |
| `rubric` | ~6776 |

- Rubric path remains fallback; LLM scores against indie/vibe rubric via Ollama (`qwen2.5:7b`).
- Branch expand filters title duplicates (`titleKey`) to avoid self-children.
- Theme-from-vibes profiles drive atmosphere fit.

**Open (F02):** catalogue still rubric-dominant — do not treat discovery as finished.

---

## c) Themes & craft studio

Research + CD process in `docs/design-research/`:

| Doc | Role |
|---|---|
| `00` | Multi-design mandate |
| `01`–`04` | Art / covers / motion / UX |
| `05`–`07` | UI A/B → QUIET RULE + PRESS SLAB |
| `08`–`10` | Layout A/B → Optical Well + constellation accent |
| `11`–`12` | Newsreader + Instrument Sans; typographic icons |
| `13` | Theme gallery critique (not cleared) |
| `14` | Phase 3 multi-role HOLD |
| `99` + log | CD veto / decisions |

**Painter work:** colliding pairs diversified (coral vertical shafts ≠ ocean bands; deep-well rings; moss mottle ≠ fog; ember fall ≠ volcanic; cinema shaft ≠ neon; forest shafts ≠ botanical pollen). Residual wash cousins remain in green/warm/cold families (F05/F11).

---

## d) UI / UX

- Landing: brand-first centred empty state (“Serendipity” hero).
- Tree: Optical Well Cascade mechanics; constellation φ-fan optional on chance/sky themes.
- Covers: real art as heroes; typographic **press plates** when missing (F01 mid-fix: brighter midtones, grain, “Press plate”).
- Float @ 375: CTAs (Bookshop / Open full page) clear — F04 re-verified.
- Motion: restrained; dual-canvas theme crossfade; `prefers-reduced-motion` respected.

---

## e) Catalogue package

- Snapshot: `data/catalogues/serendipity-snapshot.jsonl` (~7.2MB, ~6790 books).
- Scripts: `export-catalogue-snapshot.ts`, `load-catalogue-snapshot.ts`, ingest + enrich helpers.
- Indie + mainstream ingest paths present.

---

## f) Verification evidence

Artifacts under `/opt/cursor/artifacts/`:

- `theme-gallery-<id>.png` × 28 (atelier cycle)
- `tree-desktop-landing|planted|expanded.png`
- `tree-375-planted|expanded|float.png`
- `cover-fallback-plate.png`

Checks: always-3 expand; theme rotation; 375 readability; float footer; no ORIGIN/BRANCH chrome.

---

## g) Known issues / flags

| ID | Status |
|---|---|
| F01 typographic plates | PARTIAL |
| F02 LLM scoring coverage | OPEN |
| F04 375 float footer | FIXED |
| F05/F11 atmosphere cousins | PARTIAL |
| F06 Next.js badge | NOTED |
| F07 CD per-theme sign-off | BLOCKED |
| F08/F09 celestial orbits | FIXED |
| F10 Pushkin inspo CF | OPEN |

---

## h) Next

1. Clear remaining atmosphere cousins + finish press plates → re-gallery.  
2. Continue LLM indie scoring batches until rubric share drops meaningfully.  
3. CD individual theme signatures → flip `99` only when honest.  
4. User clicks **Create PR** on the agent (auto-PR is off).  
5. Optional: short screen recording of atelier theme cycle + plant/expand/float.

---

## Shipped (engineering checklist)

- Branching tree UI (plant / + / pan-zoom / float → fullscreen / back)
- Always-3 with progressive relaxation + title-dupe guard
- 28 multi-design themes + canvas painters
- Newsreader + Instrument Sans; QUIET RULE / PRESS SLAB hooks
- Atelier QA route; design-research studio pack
- Catalogue snapshot tooling; LLM scoring script
