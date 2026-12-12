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
| 2026-12-12 | Type: default pairing + optional per-theme optical overrides | Pending typography specialist | Allow theme-level display/UI shifts if licensed & legible | OPEN — brief in `11-typography.md` (Newsreader + Instrument Sans) |
| 2026-12-12 | UI chrome may restyle per theme | Competing UI A/B | Default language + theme tokens for controls; no one chrome for all | ADOPTED via `07` |
| 2026-12-12 | No theme-name UI; no ORIGIN/BRANCH | Aryan trash critique | Removed from TreeApp / BookDeepView | ADOPTED |
| 2026-12-12 | Covers as tactile objects + typographic plates | Wireframe brown rectangles | BookCover component | ADOPTED — fallbacks still flagged as weak |
| 2026-12-12 | Atelier route `/atelier` for theme QA only | “No new features” | Allowed as design tool, not linked from product | ADOPTED |
| 2026-12-12 | CD intake briefs 01–04 synthesised from inspo + DESIGN | — | Art / covers / motion / UX intake locked as studio baseline | ADOPTED |
| 2026-12-12 | Interim verdict NOT APPROVED until gallery + Phase 3 | — | Written to `99-CREATIVE_DIRECTOR_VERDICT.md` | ADOPTED |
| 2026-12-12 | Celestial “orbits” language banned in copy + painters | Residual arc + definitions/profiles copy | Kill stroke; rewrite mood lines to nebula/starfield only | FIXED |
| 2026-12-12 | Type: Newsreader + Instrument Sans | Specialist Optical Codex | Adopted; specimens at `/atelier/type` | ADOPTED |
| 2026-12-12 | UI hybrid QUIET RULE + PRESS SLAB | A vs B | See `07-ui-direction-chosen.md` | ADOPTED |
| 2026-12-12 | Layout: Optical Well Cascade + constellation accent | A vs B (Golden-Angle Fan) | Mechanics = A; chance/sky themes may use B offsets via flag — `10` | ADOPTED |
| 2026-12-12 | Icons = typographic marks | Icon specialist | No library | ADOPTED |

---

## Flags (must fix — not waive)

| ID | Severity | Flag | Owner | Fix | Re-check |
|---|---|---|---|---|---|
| F01 | HIGH | Typographic fallback covers still read as dark slabs | Graphic | Stronger plate recipe + specimens (see `02`) | OPEN |
| F02 | HIGH | Many books still `scoring_method=rubric` (pre-LLM) | Scoring | Resume LLM score batches | OPEN |
| F03 | MED | Snapshot export path missing `data/catalogues/serendipity-snapshot.jsonl` | Ingest | Create dir + fix async end + re-export (7.2MB, 6790 books) | FIXED |
| F04 | MED | Mobile float footer previously overlapped buy links | UX/UI | Footer section outside scroll | OPEN — re-verify |
| F05 | MED | Theme atmospheres risk “dark wash + accent recolour” / soft-orb cousins | Motion | Distinct techniques for colliding pairs (coral/deep-well/moss/ember/cinema/forest/botanical/paper-lantern) | OPEN — re-gallery |
| F06 | LOW | Next.js dev badge overlaps mobile demos | Env | Ignore in prod; note in report | NOTED |
| F07 | HIGH | Creative Director has NOT signed off any screen yet | CD | Await specialist briefs + gallery + Phase 3 | BLOCKED |
| F08 | HIGH | Celestial still described as “Night sky, orbits” in definitions/profiles | Motion / content | Rewrite to starfield/nebula; no orbit language | FIXED |
| F09 | HIGH | Celestial painter residual circular stroke (orbit ghost) | Motion | Remove arc; re-shot gallery | FIXED |
| F10 | MED | Pushkin Press inspo capture failed (Cloudflare interstitial) | Research | Re-harvest Pushkin identity later | OPEN |
| F11 | MED | Shared `baseWash` + softOrb overuse flattens multi-design promise | Motion | Diversified colliding pairs; more themes still share wash | PARTIAL |
| F12 | MED | QUIET RULE brief (`05`) under-specified vs PRESS SLAB (`06`) | UI | Equalize control-state token table before build | OPEN |
| F13 | MED | PRESS SLAB mocks invent commerce IA + skeuomorphic book | UI | Do not ship mock copy / fake 3D books / buy matrix | OPEN |
| F14 | MED | Constellation layout accent needs A-grade acceptance checklist | Layout | Spec + stills before coding theme flag | OPEN |
| F15 | MED | Depth spread `k=0.08` unproven at depth-3 cousins | Layout | QA or revert to 0.05 | OPEN |
| F16 | MED | Golden-angle φ-fan mobile re-compose unproven at 375 | Layout | Still + overlap QA before theme accent ON | OPEN |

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
| UI direction A vs B | Specialists 05 vs 06 | **PENDING** — CD writes `07-ui-direction-chosen.md` when both exist |
| Layout direction A vs B | Specialists 08 vs 09 | **PENDING** — CD writes `10-layout-direction-chosen.md` when both exist |
| Celestial “orbits” nostalgia vs atmosphere ban | definitions/profiles vs DESIGN §10.1 | **Ban wins.** Copy + painter stroke must go (F08/F09) |

---

## Intake status

| Doc | Status |
|---|---|
| `01-art-direction.md` | WRITTEN (CD) |
| `02-graphic-type-covers.md` | WRITTEN (CD) |
| `03-motion-atmospheres.md` | WRITTEN (CD) |
| `04-ux-interaction.md` | WRITTEN (CD) |
| `05` / `06` → `07` | **CHOSEN** — hybrid |
| `08` / `09` → `10` | **CHOSEN** — Well lock + φ-fan accent |
| `11` typography | **ADOPTED** — Newsreader + Instrument Sans |
| `12` icons | **ADOPTED** — typographic / no library |
| `99` verdict | NOT APPROVED (interim) |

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

## Intake — completed specialist agents (2026-12-12 late)

| Agent | Deliverable | CD action |
|---|---|---|
| [UX interaction research](bc-d5e9db03-d8ed-5cd6-80b5-2f48878a8a13) | Full UX brief + refs | Replaced thin `04-ux-interaction.md` with artifact brief; adopt spatial/float IA rules |
| [Motion shader research](bc-cd6447ac-165e-50f4-ba26-defa01a3e7e0) | 28 distinct techniques + JSON | Replace grouped painters; priority colliding pairs |
| [Layout Direction A](bc-9cff6b2a-e6cf-5bd2-bddd-16d0f6109adb) | Optical Well Cascade | Already chosen as mechanics lock (`10`) |
| [UI Direction B](bc-2d64d9fe-104b-5079-be53-94501b9e37cf) | PRESS SLAB | Already hybrid-adopted (`07`) |
| [Icon specialist](bc-fc8166be-c1f4-5c43-b903-e116ce4479b8) | Typographic marks | Already adopted (`12`) |

**Flag raised by motion:** current painters still share paths (coral→ocean, moss→fog). F05/F11 OPEN — implement distinct techniques next.
