# 10 — Layout Direction Chosen (Creative Director)

**Date:** 2026-12-12  
**Status:** ADOPTED as geometry lock + optional theme accent — **not** a ship sign-off  
**Briefs:** `08-layout-direction-a.md` (Optical Well Cascade) · `09-layout-direction-b.md` (Golden-Angle Constellation Fan)  
**Mandate:** Multi-design accents OK; always-3 / 375 / float→back mechanics locked

---

## Decision: **A as cross-theme lock · B as deliberate theme accent only**

B is now a serious competing geometry (φ-fan, unequal radii, mobile re-compose) — not a stub. That raises its craft ceiling **and** its regression risk. CD still locks A for product mechanics; B ships only behind a gated theme flag after 375 clear-floor proof.

### Adopt from A — Optical Well Cascade (non-negotiable usability)

| Token / rule | Value |
|---|---|
| Composition | Seed high; fan **down only**; void as structure |
| `levelGap` | **footprint + corridor** (foundation 2026-12-13: ~320–340 desktop; was 248 and collided) |
| `siblingGap` base | 176 / 160 / **148** (<480) |
| Clear-floor | centre gap ≥ **cover width + 16**; full node footprint includes meta + `+` — hard |
| Depth spread `k` | Prefer **0.08**; fall back to 0.05 if cousin collisions |
| Rank-2 stretch | **1.28** |
| Root optical Y | 20% desktop / **14%** on 375 |
| Mobile zoom | fit triad width, clamp ~0.55–0.78 |
| Camera | `focusRoot` on plant/first triad; **no** auto-reframe on every deep expand; soft pan nudge if new triad >35% offscreen; Esc restores camera |
| Float | max 640; cover\|type; footer pinned (buy + open) |
| Fullscreen | max ~980; object \| text binary grid → stack ≤700 |

**Why A wins as lock:** Proven against current `TreeView` grammar; QA-able tables; lowest risk to always-3 + 375. Org-chart silhouette is a real aesthetic tell — mitigated by branch S-curves, cover primacy, and optional B accents — not by gambling the default geometry.

### Adopt from B — Golden-Angle Constellation Fan (theme accent, gated)

| Eligible themes (initial) | Accent |
|---|---|
| `celestial`, `aurora`, `lilac-storm`, `mercury` | φ-fan angles / unequal radii / canopy gain from `09` |

**Hard gates before any constellation theme ships:**
1. Deterministic from `radialRank` only — never random jitter.
2. Clear-floor holds at 375 after φ-fan + mobile angle scale 0.55 + Y stagger.
3. Still frame vs Optical Well reads as *chance*, not *broken layout*.
4. Document angles/ρ in theme §10 adapt line.
5. Camera restore + always-3 unchanged.

All other themes: Optical Well.

---

## Rejected ideas (explicit)

1. **B as default layout** — φ-fan is design-forward but unproven on 375 cousin trees; default must not risk overlap regressions.
2. Fully random / jittered placement.
3. Sideways or upward branches that break reading gravity.
4. Auto-fit / hard zoom jump on every `+`.
5. Minimap / org-chart chrome.
6. Shrinking sibling gaps below clear-floor.
7. Shipping B accents without a numeric acceptance checklist equal to A’s risk tables.

---

## Conditions / flags

| ID | Note |
|---|---|
| F04 | Re-verify float footer outside scroll on 375 |
| F14 | B accent needs implementation checklist + stills before theme flag ON |
| F15 | Well `k=0.08` must pass depth-3 cousin QA or revert to 0.05 |
| F16 | φ-fan mobile re-compose must prove three covers unclipped at 375 |

**CD:** Geometry direction adopted. Surfaces still **NOT APPROVED** until gallery + Phase 3.
