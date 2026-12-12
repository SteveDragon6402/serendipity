# 04 — UX / Interaction Intake

**Lane:** UX interaction (synthesised from `inspo-ux-brief.md` + DESIGN.md + TreeApp contracts)  
**Date:** 2026-12-12  
**Scope:** Fixed interaction model only. No new features.

---

## Fixed model (non-negotiable)

| State | Behavior |
|---|---|
| Empty | Nearly empty; centred wordmark + type bar |
| Plant | First book centre; **exactly 3** branches |
| Expand | `+` grows **exactly 3** children; theme changes every `+` |
| Canvas | Pan/zoom; click → float → fullscreen; Esc/back restores camera |
| Motion | Restrained; desktop + **375px** |

Functional regressions in always-3, theme-fit, float/back, or 375 framing = **automatic reject**, regardless of beauty.

---

## Landing (brand-first)

**Hero budget only:** wordmark · one whisper sentence · type bar · atmosphere.  

Disallowed in first viewport: stats, tours, theme labels, ORIGIN/BRANCH pills, secondary CTAs, mascots.

**Brand test:** Remove SOUND / marks → still Serendipity.

**375:** centred stack; type bar ≥44px hit; wordmark remains largest text.

**Plant transition:** dissolve landing → root settles → three lines draw → three children settle → camera frames cluster. Critically damped. Reduced-motion: crossfade, no path draw.

---

## Tree spatial rules

Baseline (`TREE_LAYOUT`): node ≈ 118×210; level gap ≈ 248; sibling gap ≈ 168 / 152 / 138.

1. Sibling gap clears cover width — no overlapping covers.
2. Level gap > sibling gap.
3. Downward growth only (v1).
4. Centre-weighted fidelity (closest match near axis).
5. Hairline connectors; no node chrome except cover, title/author, `+`.

### Camera

| Viewport | Rule |
|---|---|
| Desktop | Fit root+3 with ~12–16% padding; soft-pan on expand |
| ~700 | Same, tighter padding |
| 375 | All 3 children fully visible; ≥16px side inset; never leave system-framed nodes clipped |

Zoom: pointer/pinch anchored; range ~0.45–2.5. Prefer camera restore over minimap (v1).

---

## Float vs fullscreen IA

**Float = peek/decide:** cover, title, author, publisher, short blurb (≤~260), optional one-line why (plain sentence, not tag pill), buy secondary, **Open full page** primary. Close/Esc/backdrop.

**Not in float:** full vibe radar, long synopsis, theme chips, ORIGIN/BRANCH, sibling comparison tables.

**Fullscreen = linger:** hero cover, full description, feel/traits, stronger buy, Back/Esc → **exact prior camera**.

**Transition:** shared `layoutId` cover; tree dimmed under float; state preserved under fullscreen. Mobile: bottom-sheet peek OK; button alternatives to drag (WCAG 2.5.7). Footer (buy + open) outside scroll (F04 re-verify).

---

## Expand / theme feedback (no labels)

Expand: `+` fades → paths draw → three covers settle (centre first) → camera eases.  

Theme: atmosphere-only crossfade. **Never** announce theme names in product UI.

---

## Mobile 375 hard rules

1. No clipped nodes after system framing.  
2. No overlapping covers — shrink scale before collapsing gaps.  
3. Three children fit one horizontal row post-plant.  
4. Reachable CTAs; SOUND ≥44×44.  
5. Gesture ownership: pan empty canvas; pinch zoom; tap cover float; tap `+` expand.  
6. Safe areas on fixed chrome.  

Evidence: `visual-rework-mobile-tree-final` shows correct triad fit direction; keep re-checking after layout A/B.

---

## Cursor / affordance

| Context | Feedback |
|---|---|
| Pan ready / dragging | default → grabbing |
| Cover / `+` | pointer + soft emphasize |
| Type bar | text |
| Atmosphere | never pointer |

`+` must be visible without hover (touch). Custom dust field stays subordinate.

---

## Research anchors (from UX brief)

Infinite canvas orientation (cursor-anchored zoom, restore); constellation calm (The Fibre); empty-state as activation (one action); modeless overlay → full page; expandable bottom sheet with button alternatives; Tidwell pointer affordance.

---

## Parked extras (do not build)

Minimap, breadcrumbs, semantic zoom, multi-select, share deep-links, coach marks, collapse subtree, theme-name long-press, collaborative cursors, radial layouts.

---

## DON'Ts (CD will veto)

1. Invent features beyond fixed model.  
2. ORIGIN / BRANCH / theme pills / toasts.  
3. Dashboard filters / stats / card grids.  
4. Cards or badges in empty hero.  
5. Bounce / explode on expand.  
6. Reset camera on Esc (must restore).  
7. Clip new nodes on mobile.  
8. Overlap covers.  
9. Hover-only discovery of `+`.  
10. Ignore `prefers-reduced-motion`.
