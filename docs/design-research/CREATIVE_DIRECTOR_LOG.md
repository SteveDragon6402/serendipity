# Creative Director Log — Serendipity

**Role:** Owns vision, veto, and final sign-off across a **MULTI-DESIGN** system.  
**Bar (per theme):** Would *this* theme earn an Awwwards SOTD on its own? Would a serious art director respect its craft? If no → send back. Themes are **not** judged on looking like each other.  
**Cross-theme coherence (ONLY):** interaction patterns, legibility/contrast, always-3 tree mechanics, float → fullscreen → back, 375px behaviour, deliberate theme transitions.  
**NOT required:** shared palette, shared type treatment, shared UI chrome styling, or a single “brand look” across all 28 moods. Bold divergence between themes is welcome — even encouraged — when intentional.

**Product constraints (non-negotiable, every theme):** type → centre book → exactly 3 branches → `+` expands; float → fullscreen → back restores camera; theme fits book & changes every `+`; no system labels; restrained motion; desktop + 375px; no clip-art / defaults / generic AI slop.

---

## Mandate correction (Aryan, 2026-12-12)

> Serendipity is a MULTI-DESIGN system. The 20–30 themes do NOT need to be coherent with each other. Each theme can have its own distinct visual world (palette, atmosphere, and even type treatment and UI styling if that serves the mood). Bold divergence is welcome. What every theme MUST be is exceptionally well designed on its own terms. CD judges each theme as its own design against a world-class bar, not on consistency with the others. Only core usability holds across themes. Theme transitions should still feel deliberate.

**Implication for specialists:** UI A/B, layout A/B, type, and icons may define a *default* language AND per-theme overrides. Motion must deliver 28 distinct ideas (not recolours). Reject any brief that forces all themes into one look.

---

## Running decisions

| When (UTC) | Decision | Source conflict | Resolution | Status |
|---|---|---|---|---|
| 2026-12-12 | North star (product feel) | — | *Quiet constellation of books — discovered by feel, never by label — atmospheres as weather, not wallpaper.* | ADOPTED |
| 2026-12-12 | **MULTI-DESIGN themes** | Earlier “one coherent product” CD brief | Superseded: judge each theme alone; usability-only cross-theme lock | ADOPTED |
| 2026-12-12 | Atmosphere = canvas painters, no clip-art | Prior v2 had orbit ellipses / shelf motifs | ThemeCanvas rebuilt; orbital ellipses banned in celestial | ADOPTED — pending gallery critique |
| 2026-12-12 | Type: default pairing + optional per-theme optical overrides | Pending typography specialist | Allow theme-level display/UI shifts if licensed & legible | OPEN — awaiting type brief |
| 2026-12-12 | UI chrome may restyle per theme | Competing UI A/B | Default language + theme tokens for controls; no one chrome for all | OPEN — awaiting UI pick |
| 2026-12-12 | No theme-name UI; no ORIGIN/BRANCH | Aryan trash critique | Removed from TreeApp / BookDeepView | ADOPTED |
| 2026-12-12 | Covers as tactile objects + typographic plates | Wireframe brown rectangles | BookCover component | ADOPTED — fallbacks still flagged as weak |
| 2026-12-12 | Atelier route `/atelier` for theme QA only | “No new features” | Allowed as design tool, not linked from product | ADOPTED |

---

## Flags (must fix — not waive)

| ID | Severity | Flag | Owner | Fix | Re-check |
|---|---|---|---|---|---|
| F01 | HIGH | Typographic fallback covers still read as dark slabs | Graphic | Stronger plate recipe + specimens | OPEN |
| F02 | HIGH | Many books still `scoring_method=rubric` (pre-LLM) | Scoring | Resume LLM score batches | OPEN |
| F03 | MED | Snapshot export path missing `data/catalogues/serendipity-snapshot.jsonl` | Ingest | Create dir + fix async end + re-export (7.2MB, 6790 books) | FIXED |
| F04 | MED | Mobile float footer previously overlapped buy links | UX/UI | Footer section outside scroll | OPEN — re-verify |
| F05 | MED | Theme atmospheres risk “dark wash + accent recolour” | Motion | Per-theme distinct painters in atmosphere/ | OPEN — gallery |
| F06 | LOW | Next.js dev badge overlaps mobile demos | Env | Ignore in prod; note in report | NOTED |
| F07 | HIGH | Creative Director has NOT signed off any screen yet | CD | Await specialist briefs + gallery + Phase 3 | BLOCKED |

---

## Specialist roster (this studio)

| Lane | Agents | Deliverable path |
|---|---|---|
| Art direction | 1 | `docs/design-research/01-art-direction.md` |
| Graphic / covers | 1 | `docs/design-research/02-graphic-type-covers.md` |
| Motion / generative | 1 | `docs/design-research/03-motion-atmospheres.md` |
| UX / interaction | 1 | `docs/design-research/04-ux-interaction.md` |
| General UI A | competing | `docs/design-research/05-ui-direction-a.md` |
| General UI B | competing | `docs/design-research/06-ui-direction-b.md` |
| UI pick | CD | `docs/design-research/07-ui-direction-chosen.md` |
| Layout A | competing | `docs/design-research/08-layout-direction-a.md` |
| Layout B | competing | `docs/design-research/09-layout-direction-b.md` |
| Layout pick | CD | `docs/design-research/10-layout-direction-chosen.md` |
| Typography | 1 | `docs/design-research/11-typography.md` |
| Icons | 1 | `docs/design-research/12-icons.md` |
| Theme gallery critique | CD + motion | `docs/design-research/13-theme-gallery-critique.md` |
| Phase 3 reviews | multi-role | `docs/design-research/14-phase3-reviews.md` |
| Final verdict | CD | `docs/design-research/99-CREATIVE_DIRECTOR_VERDICT.md` |

---

## Conflicts log

| Conflict | Parties | Resolution |
|---|---|---|
| One coherent brand look vs multi-design worlds | Earlier CD brief vs Aryan 2026-12-12 | **Multi-design wins.** Per-theme SOTD bar; usability-only lock across themes. Documented in `00-MULTI_DESIGN_MANDATE.md`, DESIGN.md, this log, verdict. |
| Site-wide single type pairing vs per-theme optical shifts | DESIGN.md §4 interim vs multi-design | Default pairing + optional per-theme role remaps via `displayFont`/`bodyFont` tokens in ThemeProvider |

---

## Sign-off checklist (CD)

### Cross-theme usability (must hold everywhere)
- [ ] Landing / tree / float / fullscreen / back identical *mechanics* on desktop + 375
- [ ] Functional: always-3, theme-fit, no system labels
- [ ] Legibility & contrast OK on every theme (including light ones)
- [ ] Theme transitions deliberate (not a hard cut glitch)

### Per-theme craft (each signed individually)
- [ ] Each of 28 themes: SOTD-bar craft on its own terms (may diverge boldly)
- [ ] No clip-art, no defaults, nothing generic/AI-made in any theme
- [ ] Type/UI overrides per theme (if any) are intentional & documented
- [ ] Default type + icon systems licensed; specimens approved
- [ ] No rubber-stamp: known issues listed honestly

**Current verdict: NOT APPROVED.** Studio still in research + rebuild. Nothing ships until this flips.
