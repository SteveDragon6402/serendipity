# Creative Director Log — Serendipity

> **RETIRED (2026-12-13).** Creative Director process fully retired — no half-dead CD gate. Historical decisions below remain useful context. New work uses parallel design briefs (`internal/design-briefs/00-INDEX.md`) integrated by the design-system lead. Do not open new CD log rows.

**Role (historical):** Owned vision, veto, and final sign-off across a **MULTI-DESIGN** system.  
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
| 2026-12-12 | Type: default pairing + optional per-theme optical overrides | Pending typography specialist | Allow theme-level display/UI shifts if licensed & legible | OPEN — brief in `11-typography.md` (Newsreader + Instrument Sans) |
| 2026-12-12 | UI chrome may restyle per theme | Competing UI A/B | Default language + theme tokens for controls; no one chrome for all | OPEN — awaiting UI pick |
| 2026-12-12 | No theme-name UI; no ORIGIN/BRANCH | Aryan trash critique | Removed from TreeApp / BookDeepView | ADOPTED |
| 2026-12-12 | Covers as tactile objects + typographic plates | Wireframe brown rectangles | BookCover component | ADOPTED — fallbacks still flagged as weak |
| 2026-12-12 | Atelier route `/atelier` for theme QA only | “No new features” | Allowed as design tool, not linked from product | ADOPTED |
| 2026-12-12 | CD intake briefs 01–04 synthesised from inspo + DESIGN | — | Art / covers / motion / UX intake locked as studio baseline | ADOPTED |
| 2026-12-12 | Interim verdict NOT APPROVED until gallery + Phase 3 | — | Written to `99-CREATIVE_DIRECTOR_VERDICT.md` | ADOPTED |
| 2026-12-12 | Celestial “orbits” language banned in copy + painters | Residual arc + definitions/profiles copy | Kill stroke; rewrite mood lines to nebula/starfield only | FIXED |
| 2026-12-12 | Type: Newsreader + Instrument Sans | Specialist Optical Codex | Adopted; specimens at `/atelier/type` | ADOPTED |
| 2026-12-12 | UI hybrid QUIET RULE + PRESS SLAB | A vs B | See `07-ui-direction-chosen.md` | ADOPTED |
| 2026-12-12 | Layout Well + constellation accent | A vs B | See `10-layout-direction-chosen.md` | ADOPTED |
| 2026-12-12 | Icons = typographic marks | Icon specialist | No library | ADOPTED |

---

## Flags (must fix — not waive)

| ID | Severity | Flag | Owner | Fix | Re-check |
|---|---|---|---|---|---|
| F01 | MED | Typographic fallback covers approaching press-object | Graphic | Deckle + colophon + grain; atelier `?plates=1` re-shot | PARTIAL — improved; SOTD bar still open |
| F02 | HIGH | Many books still `scoring_method=rubric` (pre-LLM) | Scoring | 50-shard LLM pipeline (`run-score-shards`) | OPEN — indie shards running |
| F03 | MED | Snapshot export path missing `data/catalogues/serendipity-snapshot.jsonl` | Ingest | Create dir + fix async end + re-export (7.2MB, 6790 books) | FIXED |
| F04 | MED | Mobile float footer previously overlapped buy links | UX/UI | Footer section outside scroll | FIXED — re-verified in tree-375-float |
| F05 | MED | Theme atmospheres risk “dark wash + accent recolour” / soft-orb cousins | Motion | 24 distinct painters + 4 cuts; contact-sheet re-pass | FIXED — see `15` / `99` |
| F06 | LOW | Next.js dev badge overlaps mobile demos | Env | `devIndicators: false`; atelier token bottom-right | FIXED |
| F07 | HIGH | Creative Director has NOT signed off any screen yet | CD | Per-theme chrome+type sheet `15-theme-ui-signoff.md` | CLEARED — celestial CONDITIONAL as quiet pole |
| F08 | HIGH | Celestial still described as “Night sky, orbits” in definitions/profiles | Motion / content | Rewrite to starfield/nebula; no orbit language | FIXED |
| F09 | HIGH | Celestial painter residual circular stroke (orbit ghost) | Motion | Remove arc; re-shot gallery | FIXED |
| F10 | MED | Pushkin Press inspo capture failed (Cloudflare interstitial) | Research | Re-harvest Pushkin identity later | OPEN |
| F11 | MED | Shared `baseWash` + softOrb overuse flattens multi-design promise | Motion | Distinct signatures per theme (neon slabs, dunes, ice, paper, beam…) | FIXED |
| F14 | MED | Constellation (B) accent needs 375 proof before theme flag ON | Layout | Gated in `10` | OPEN |
| F15 | MED | Well depth spread k=0.08 needs depth-3 cousin QA | Layout | Prefer 0.08; fall back 0.05 | OPEN |
| F16 | MED | φ-fan mobile re-compose must keep three covers unclipped | Layout | Gate in `10` | OPEN |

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
| UI direction A vs B | Specialists 05 vs 06 | **Hybrid.** QUIET RULE default + PRESS SLAB on press themes (`07`) |
| Layout direction A vs B | Specialists 08 vs 09 | **A mechanics + B accent.** Optical Well + φ-fan optional (`10`) |
| Celestial “orbits” nostalgia vs atmosphere ban | definitions/profiles vs DESIGN §10.1 | **Ban wins.** Copy + painter stroke must go (F08/F09) |

---

## Intake status

| Doc | Status |
|---|---|
| `01-art-direction.md` | WRITTEN (CD) |
| `02-graphic-type-covers.md` | WRITTEN (CD) |
| `03-motion-atmospheres.md` | WRITTEN (CD) |
| `04-ux-interaction.md` | WRITTEN (CD) |
| `05` / `06` → `07` | WAITING |
| `08` / `09` → `10` | WAITING |
| `11` typography | WAITING |
| `12` icons | WAITING |
| `99` verdict | APPROVED (design-only, raised bar) |
| `15` per-theme | 24/24 PASS |

---

## Sign-off checklist (CD)

### Cross-theme usability (must hold everywhere)
- [x] Landing / tree / float / fullscreen / back identical *mechanics* on desktop + 375
- [x] Functional: always-3, theme-fit, no system labels
- [x] Legibility & contrast OK on every theme (including light ones)
- [x] Theme transitions deliberate (not a hard cut glitch)

### Per-theme craft (each signed individually)
- [x] Each of 24 kept themes: SOTD-bar craft on its own terms (may diverge boldly)
- [x] No clip-art, no defaults, nothing generic/AI-made in any theme
- [x] Type/UI overrides per theme (if any) are intentional & documented
- [x] Default type + icon systems licensed; specimens approved
- [x] No rubber-stamp: known issues listed honestly

**Current verdict: APPROVED (design-only)** (2026-12-12). Prior APPROVED revoked → rebuild → real-tree contact sheet + per-theme PASS (`15`). Scoring remains frozen.

## Intake — completed specialist agents (2026-12-12 late)

| Agent | Deliverable | CD action |
|---|---|---|
| [UX interaction research](bc-d5e9db03-d8ed-5cd6-80b5-2f48878a8a13) | Full UX brief + refs | Replaced thin `04-ux-interaction.md` with artifact brief; adopt spatial/float IA rules |
| [Motion shader research](bc-cd6447ac-165e-50f4-ba26-defa01a3e7e0) | 28 distinct techniques + JSON | Replace grouped painters; priority colliding pairs |
| [Layout Direction A](bc-9cff6b2a-e6cf-5bd2-bddd-16d0f6109adb) | Optical Well Cascade | Already chosen as mechanics lock (`10`) |
| [UI Direction B](bc-2d64d9fe-104b-5079-be53-94501b9e37cf) | PRESS SLAB | Already hybrid-adopted (`07`) |
| [Icon specialist](bc-fc8166be-c1f4-5c43-b903-e116ce4479b8) | Typographic marks | Already adopted (`12`) |
| [Layout Direction B](bc-e3d73ca4-3fdf-572b-abfc-f784c600e6dd) | Golden-Angle Constellation Fan | Full brief in `09`; accent only in `10` |
| [Typography specialist](bc-a9daaca4-ae0d-54f2-85f1-9a2c0a0b74c9) | Newsreader + Instrument Sans Optical Codex | Already adopted (`11`); specimen `/atelier/type` |
| [Creative Director synthesis](bc-58288146-6577-5c97-b322-0bbf727ae467) | Hardened `10` + DESIGN Well geometry (on studio branch) | Merged layout pick + DESIGN §6 onto task branch; kept post-gallery `99` |
| [Art direction research](bc-36ae956e-174d-5a47-a3ec-e7f68c21db4b) | Full brief + inspo captures | Replaced thin `01` with full brief; notes in `01-art-inspiration-notes.md` |
| [Screenshot all 28 themes](bc-17d369d9-e60d-5bb3-87ba-a08c0fe1d5d4) | Honest recolour clusters + cycle video | Folded into `13`; jazz clip-art motif removed |
| [Type and graphic research](bc-af36b628-375a-5dea-8ad5-7ceb15896376) | Cover/type craft + fallback plate recipe | Folded into `02` (faces remapped to Newsreader/Instrument Sans) |
| [UI direction A](bc-1c86f413-f257-5df2-b63c-70aee52e0075) | Ink Instrument full brief | Replaced thin `05`; hybrid still QUIET RULE + PRESS SLAB (`07`) |
| [Rebuild theme painters](bc-34ffcf5f-8b49-56ab-9c31-7aeaba003b89) | All 28 distinct techniques | Already on branch (`f74c911`) |

**Post-gallery:** colliding pairs diversified; coral no longer uses ocean waves; botanical pollen boosted; F01 plate recipe mid-fix. See `13` / `14`.

**Raised-bar redesign (2026-12-12 night):** revoked APPROVED; 24 painters rebuilt; N-badge off; branch lines edge-attached; real-tree stills + contact sheet + flow recording; cinema-red / botanical / deep-well send-backs cleared. Verdict **APPROVED** — `99` + `15` + `docs/DESIGN_FINAL_REPORT.md`.
