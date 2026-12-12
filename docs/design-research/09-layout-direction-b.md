# Layout Direction B — *Golden-Angle Constellation Fan*

**Lane:** Structure & Layout Designer B (competing)  
**Repo anchors:** `TreeView.tsx` (`NODE_W`, `layoutChildren`, `siblingGap`, `focusRoot`), `BookFloat.tsx`, `BookFullscreen.tsx`, `DESIGN.md` §6  
**Frozen UX (non-negotiable):** empty centred landing → root book centre → exactly 3 children → `+` expands → pan/zoom canvas → float then fullscreen → theme changes on `+` → **375px must not clip or overlap covers**  
**Rival stance:** Compete with Direction A’s refined symmetric three-up / Optical Well Cascade. B keeps every interaction lock and replaces the **org-chart silhouette** with an asymmetric φ-fan constellation.

---

## 1. Composition thesis — *Golden-Angle Constellation Fan*

**Name:** Golden-Angle Constellation Fan  

Serendipity’s canvas is not a tidy-tree dendrogram and not a polished L–C–R org chart. It is a **literary constellation**: the planted root is a star; each `+` grows **exactly three** sibling stars on a short descending arc whose angles are **not mirror-symmetric**, whose radii are **unequal**, and whose spacing **tightens near the root and opens toward the leaves** (botanical canopy, not uniform reporting bands).

**One sentence:** *Place kinship like chance seed-heads — golden-angle asymmetry, tighter trunk, wider canopy — so covers feel discovered in space, never filed under a boss.*

**Composition rules this thesis locks:**

| Rule | Meaning |
|---|---|
| Constellation, not chart | No dead-centre “CEO” seat with two obedient flanks; rank 0 sits *near* the descending axis (+14°), not on it |
| Always-three φ-fan | Ranks 0/1/2 use fixed angles **+14° / −48° / +86°** (0° = straight down); gaps ≈ 62° / 72° / 134° ≈ golden angle |
| Unequal radii | Rank factors `ρ = 1.00 / 1.12 / 1.28` — farthest match travels farthest |
| Tighter root / wider leaves | `r_base` short at depth 0; `canopyGain` opens each deeper generation |
| Vertical intimacy @ 375 | Mobile **re-composes** (angle scale 0.55 + Y stagger), not merely shrinks a wide three-up |
| Clear-floor spacing | Sibling centre-to-centre ≥ cover width + gutter; never rely on zoom alone to “fix” overlap |
| Void is structure | Landing and tree both treat empty field as the primary layout element |

This direction **replaces** the current slot grammar (`{0, −1, +1}` on a shared Y) inside `layoutChildren`. Interaction model, float/fullscreen contract, and always-3 invariant stay frozen.

---

## 2. Landing grid / optical centre rules

Landing remains a **single centred column** in an otherwise empty viewport. Direction B agrees with A on brand-first hero budget; the optical bias is tuned to the constellation metaphor (seed slightly higher so the first fan has stage-room below).

### Grid

| Token | Value | Notes |
|---|---|---|
| Column | `min(32rem, 100% − 2×gutter)` | Matches typebar width |
| Gutter (desktop) | 24px | `1.5rem` |
| Gutter (≤700) | 18px | `1.1rem` |
| Vertical stack | mark → whisper → typebar | One job: plant |
| Stack gap mark→whisper | 20px | Slightly more air than a tight UI stack — editorial hush |
| Stack gap whisper→typebar | 48px | Breath before input (B: +4 vs A’s 44 — more void) |
| Optical vertical centre | Flex `justify-content: center` with **asymmetric padding** `top 104 / bottom 56` desktop, `top 92 / bottom 44` mobile | Stronger upward bias than A: seed prepares for a descending constellation, not a mid-screen widget |

### Optical centre

- **Brand (Serendipity)** is the hero-level signal; whisper and typebar sit *under* it, never competing above.
- Optical centre of the landing composition = **midpoint of the mark + typebar block**, pushed ~6–8% above true geometric centre (slightly more than A’s 4–6%).
- Safe margins: mark, whisper, and typebar inside a **375 × 667** frame with ≥16px from left/right edges and ≥24px clear of any chrome (sound, theme residue).
- Empty field above/below is intentional atmosphere for `ThemeCanvas` — no helpers, stats, or “how it works.”

---

## 3. Tree geometry

World coordinates: node `(x, y)` is the **cover centre** (current `TreeView` convention). Node footprint:

| | Desktop | ≤700px CSS | ≤480px / 375 logical |
|---|---|---|---|
| Cover (visual) | 112 × 168 | 96 × 144 | 96 × 144 |
| Hit / layout box `NODE_W × NODE_H` | **118 × 210** | 118 × 210 (world) | same world; camera zooms |
| Meta under cover | inside `NODE_H` | same | same |
| Plus control | below meta, outside cover | same | same |

World sizes stay constant; **camera zoom** + **angle scale** handle mobile fit. Do not shrink world clear-floor below §3.2.

### 3.1 Polar replace for flat `levelGap`

Direction A locks a constant `levelGap = 248` and shared sibling Y.  
Direction B **deletes the flat generation band**. Child position is polar from the parent:

```
θ_i = THETA[rank] × angleScale(vw)          // radians after conversion
r_i = r_base(vw) × RHO[rank] × (1 + depth × canopyGain(vw))
x_i = parent.x + r_i · sin(θ_i)
y_i = parent.y + r_i · cos(θ_i) + yStagger(vw, rank)
```

| Token | Desktop | 480–699 | <480 / 375 |
|---|---|---|---|
| `r_base` | **198** | **180** | **168** |
| `canopyGain` | **0.11** | **0.09** | **0.07** |
| `angleScale` | **1.00** | **0.82** | **0.55** |
| `yStagger` rank0/1/2 | 0 / 0 / 0 | 0 / 0 / 0 | **0 / 22 / 44** |

**Why tighter than 248:** rank0’s vertical component at desktop ≈ `198 · cos(14°) ≈ 192` — a **tighter trunk** than A’s 248 band. Rank2 travels farther (`ρ 1.28 → r ≈ 253`) and sits lower-right, so the triad still occupies a generous stage without a corporate baseline.

If QA ever needs more plus/meta clearance under the parent, raise `r_base` to **208** before reintroducing a flat `levelGap` (which would regress to org-chart Y).

### 3.2 Clear-floor & effective sibling gaps

Hard clear-floor (same spirit as A):

```
centreDistance(i, j) ≥ NODE_W + 16  →  ≥ 134
```

Effective “sibling gaps” are **outcomes** of the φ-fan, not inputs:

| Pair (depth 0, desktop) | Approx centre distance |
|---|---|
| rank0 ↔ rank1 | ≈ 213 |
| rank0 ↔ rank2 | ≈ 230 |
| rank1 ↔ rank2 | ≈ 390 |

All clear ≥134. On 375 (angle×0.55, r_base 168), span rank1→rank2 ≈ 241 centres — fits with zoom (see §4).

**Collision escape (layout only):** if a computed pair falls under 134, scale that child’s `ρ` by `1.06` (max twice) — **never** flip back to L–C–R slots.

### 3.3 Fan angles / slot geometry (the rival heart)

| Radial rank | Role | θ (deg, 0° = down) | `ρ` | Intent |
|---|---|---|---|---|
| 0 | Closest match | **+14°** | **1.00** | Near-axis intimacy; slight right bias kills CEO-seat symmetry |
| 1 | Second | **−48°** | **1.12** | Wider left arm; higher settle |
| 2 | Third | **+86°** | **1.28** | Long right limb; φ-ish separation from rank1 (~134°) |

**Implied positions** (parent at origin, depth 0, desktop):

| Child | x | y | Angle from vertical |
|---|---|---|---|
| Rank 0 | **+47.9** | **+192.1** | **+14°** |
| Rank 1 | **−164.8** | **+148.4** | **−48°** |
| Rank 2 | **+252.8** | **+17.7\*** | **+86°** |

\*Rank2’s y is still below the parent (cos86° > 0 → +17.7); it is a low-right constellation limb, not an upward orbit. **Downward-only invariant holds:** all children have `y > parent.y`.

`side` for legacy consumers: `sign(sin θ)` (or 0 if `|sin θ| < 0.08`). **Placement does not use `side`.**

Edges: keep S-curve grammar (`pull = min(90, |Δx|×0.22 + 36)`), attachments ≈ cover bottom → cover top (`y+92` → `y−96`). Asymmetric endpoints already break org-chart elbows — do not add labels or rank colours.

### 3.4 How depth reads

1. **Polar cascade** — each generation descends on its own φ-fan from its parent (not a shared horizontal shelf).  
2. **Wider canopy** — `r_i` grows with `depth × canopyGain` (0.11 desktop).  
3. **Edge length / pull** — longer |Δx| ⇒ longer cubic; branches feel like reaching roots.  
4. **Camera** — user pans into deeper clusters; we do **not** auto-zoom-to-fit the whole tree.

Vs A: A signals depth mainly by widening a **flat** triad (`k = 0.08` on siblingGap). B signals depth by opening a **polar canopy** — silhouette change, not just row width.

### 3.5 Root vertical bias

On plant / initial focus (`focusRoot`):

| Viewport | Zoom | Root screen Y |
|---|---|---|
| ≥480px | `1.0` (or bbox fit if triad wider than pad) | **18%** of viewport height |
| <480px (375) | `clamp(0.55, (vw−32)/triadWidth, 0.78)` | **12%** of viewport height |

Where `triadWidth = (max child.x − min child.x) + NODE_W` — **must** use laid φ positions, not A’s `siblingGap × 2.6` (wrong under asymmetry).

World root stays near `(0, 0)`; bias is a **camera** concern.

---

## 4. Camera

### Framing

| Mode | Desktop (≥700) | 375 / <480 |
|---|---|---|
| Initial (root only) | zoom 1; root at 50% X, **18%** Y | zoom ~0.55–0.78; root at 50% X, **12%** Y |
| After first triad (≤4 nodes) | Fit AABB of root+3 with ~14% pad; keep root in upper optical third | Prioritize full cover visibility; ≥16px side inset |
| Deep tree | **Do not** global fit | Same |

### Pan

- Drag empty canvas (not `[data-node]` / `[data-plus]`).  
- **Inertia: yes, lighter than A** — Direction B recommends a short coast (**140–220ms** ease-out, velocity clamped). Constellations drift; they do not skate. Current code is 1:1 drag — coast is an upgrade, not a blocker.  
- No rubber-band bounds on the infinite world.

### Zoom

| Limit | Value | Notes |
|---|---|---|
| Min | **0.45** | Slightly higher than A’s 0.40 — covers stay tactile as heroes |
| Max | **2.10** | Inspect cover art |
| Step | ×0.92 / ×1.08 per wheel tick | Cursor-anchored (current) |

### Reframe on expand?

**No automatic full reframe** when `+` grows a deep node — same mental-map rule as A, with a constellation-flavoured nudge:

| Event | Camera behaviour |
|---|---|
| Plant root / first triad (node count ≤ 4) | **Yes — `focusRoot`** using φ AABB |
| Expand deeper node | **No hard jump.** Soft pan if new triad AABB is >30% outside viewport (B: slightly earlier nudge than A’s 35% — asymmetric limbs clip sooner) |
| Close float / fullscreen | **Restore** prior camera (frozen UX) |
| Theme change on `+` | Camera unchanged; atmosphere only |

---

## 5. Float composition (cover vs type measure)

Float remains the **only card**. Direction B keeps A’s shell numbers where they already serve covers-as-heroes; optical balance tips slightly more cover-forward (constellation object primacy).

### Shell

| Spec | Value |
|---|---|
| Max width | **640px** |
| Max height | `min(86vh, 760px)` |
| Padding | 28 × 24 px (desktop) |
| Structure | scroll body + **pinned footer** (buy + “Open full page”) |
| Placement | Viewport-centred with 20px inset |

### Cover vs type

**Desktop / wide float (≥700):** two-column grid `auto 1fr`, gap **24px** (B: +2 vs A — more air between object and type).

| Region | Measure |
|---|---|
| Cover | **156 × 234** (2:3), left column, top-aligned — B slightly larger hero than A’s 148×222 |
| Type column | Remaining width (~640 − 32 pad − 156 − 24 ≈ **428px**) |
| Title measure | Full type column; clamp 1.6–2.1rem Cormorant |
| Blurb | ≤ ~260 chars displayed |
| Why line | Same measure, muted italic |

**≤700 / 375:** single column — cover first (max-width **148px**), then type. Cover remains a tactile object above copy; do not stretch cover full-bleed.

**Optical balance:** cover mass should outweigh the first two title lines — object first, copy second. Long blurbs scroll; cover + title stay in first paint.

---

## 6. Fullscreen grid

Fullscreen = **read**. Cover is a constellation-scale hero; type gets a proper measure.

### Shell

| Spec | Value |
|---|---|
| Content max | **980px** centred |
| Page pad | 24px sides; 24 top; 64 bottom |
| Back row | 32px tall rhythm; 32px margin below |

### Grid

| Breakpoint | Grid |
|---|---|
| ≥701px | `minmax(0, 1fr) minmax(0, 1.35fr)`, gap **48px**, align start — B: slightly stronger cover column than A’s 0.9/1.4 |
| ≤700px | **1 column**; cover then main |

### Columns

| Column | Role | Spec |
|---|---|---|
| Cover | Hero object | width `min(320px, 74vw)`, aspect 2:3; sticky `top: 24` if viewport height ≥ 800 |
| Main | Reading | Title clamp 2.4–3.6rem; description **max-width 36rem (~576px)**; vibe bars full main column; traits wrap |

Buy CTAs stay under traits in the reading column — binary grid **object | text**, never a dashboard third column.

---

## 7. Responsive breakpoints and what changes

| Breakpoint | Width | What changes |
|---|---|---|
| Desktop | ≥700 | Full φ angles; `r_base` 198; canopyGain 0.11; float 2-col; fs 2-col; focus Y 18% |
| Tablet-ish | 480–699 | angleScale 0.82; `r_base` 180; float stacks; fs stacks; tree cover CSS 96×144 |
| Phone | <480 (design target **375**) | angleScale **0.55**; Y stagger 0/22/44; `r_base` **168**; focusRoot zoom 0.55–0.78; focus Y **12%**; landing gutters 18 |
| Short height | `<600` vh | Float max-height 86vh; footer pinned; float pad 16; **no** change to polar world math |

**What does *not* change across breakpoints:** always-3 children, downward-only (`y_child > y_parent`), NODE world box, zoom max 2.10, float max 640, fs max 980, clear-floor ≥134, no system labels.

**375 acceptance checklist:**

- [ ] Three sibling covers fully visible after plant (no horizontal clip of cover art)  
- [ ] No two covers overlap (including 2° perspective overhang)  
- [ ] Titles may truncate; covers must not  
- [ ] Plus targets ≥44×44 CSS px hit area  
- [ ] Float footer never covers buy links  
- [ ] Fullscreen cover not cropped by safe areas  
- [ ] Triad reads as a **descending cascade**, not a squeezed org-chart row  

---

## 8. Numeric spec table (px)

| Token | Desktop | 480–699 | <480 / 375 |
|---|---|---|---|
| Landing column | 512 (32rem) | min(512, 100%−36) | min(512, 100%−36) |
| Landing pad Y (top/bottom) | **104 / 56** | **92 / 44** | **92 / 44** |
| Landing pad X | 24 | 18 | 18 |
| Landing mark→whisper / whisper→type | 20 / 48 | 20 / 48 | 20 / 48 |
| Typebar width | 512 | fluid | fluid |
| `NODE_W` / `NODE_H` (world) | 118 / 210 | 118 / 210 | 118 / 210 |
| Tree cover CSS | 112 × 168 | 96 × 144 | 96 × 144 |
| Geometry model | **polar φ-fan** | polar | polar + Y stagger |
| `r_base` | **198** | **180** | **168** |
| `ρ` rank0/1/2 | 1.00 / 1.12 / 1.28 | same | same |
| `θ°` rank0/1/2 | +14 / −48 / +86 | ×0.82 | ×0.55 |
| `canopyGain` | 0.11 | 0.09 | 0.07 |
| Y stagger | 0 | 0 | 0 / 22 / 44 |
| Clear-floor (centre gap) | ≥134 | ≥134 | ≥134 |
| Triad fit | AABB width + NODE_W | same | same |
| Focus root Y bias | **18%** vh | **18%** vh | **12%** vh |
| Focus root zoom | 1.0 (or AABB) | 1.0 | 0.55–0.78 |
| Zoom min / max | **0.45** / 2.10 | same | same |
| Pan inertia | **140–220ms** coast | same | same |
| Soft reframe threshold | **30%** AABB outside | same | same |
| Edge attach (from centre) | +92 / −96 | same | same |
| Float max W / H | 640 / min(86vh,760) | same | same |
| Float cover | **156 × 234** | ≤148 W stacked | ≤148 W stacked |
| Float type measure | ~428 | full card − pad | full card − pad |
| Float gap (cover/type) | **24** | 16 stacked | 16 |
| FS max W | 980 | 980 | fluid |
| FS grid | **1fr / 1.35fr**, gap **48** | 1 col | 1 col |
| FS cover | min(**320**, 74vw) | same | same |
| FS desc measure | 576 (36rem) | full | full |
| Scale system (DESIGN §6) | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 | — | — |

---

## 9. References

### Constellation / spatial UIs
- **KIM SEUNGHYUK — Project Constellations** — spatial metaphor without HUD; relative position carries meaning.  
- **The Fibre constellation** — calm relation web; recentre on click, not org hierarchy.  
- **Kinopio** — gentle asymmetric clusters; B is the stricter always-3 cousin.  
- **Phyllotaxis / Vogel spiral** — golden angle ≈ 137.5° as nature’s non-overlapping packing; we truncate to three expressive slots.

### Infinite canvas
- **Figma** pan/zoom grammar — cursor-anchored zoom, drag empty space.  
- **Freeform / Muse** — soft inertia without hard walls.  
- Reject **hierarchy-chart** widgets (Vamos / org-chart libraries) as silhouette anti-references.

### Editorial / publishing layout
- **Fitzcarraldo Editions** — object primacy, quiet margins.  
- **Obys Design Books** — tactile book objects; reduce chrome when everything visible.  
- Literary product pages (NYRB / Pushkin) — cover + measure binary grid.

Direction B synthesises: *canvas grammar from spatial tools, placement poetry from golden-angle / constellation UIs, cover/type measures from literary pages* — and **explicitly refuses** tidy-tree / org-chart silhouette even when that silhouette is “cleaned up.”

---

## 10. Risks — overlap & crowding at depth 3

### Overlap

| Risk | Why | Mitigation |
|---|---|---|
| Sibling cover collision | polar radii too tight | Hard clear-floor ≥134; ρ bump ×1.06 |
| Rank2 “falls off” reading | +86° / ρ 1.28 looks detached | Cap θ₂ at 86°; keep y_child > y_parent; edges must draw |
| Meta text collision | Titles wider than cover | Truncate meta CSS; asymmetry already separates limbs |
| Perspective overhang | `rotateY(~2deg)` | Clear-floor as cover+6px |
| Plus vs child crown | tighter r_base than A’s 248 | Rank0 y≈192; if plus collides, `r_base → 208` |
| Branch vs cover | Edge endpoints | Keep attach offsets; stroke ≤1.5px |

### Crowding at depth 3

At parent depth 3, desktop `canopy = 1 + 3×0.11 = 1.33` → rank2 r ≈ 253×1.33 ≈ **337**. Fans open faster than A’s flat spread — cousin pressure is real.

| Risk | Mitigation |
|---|---|
| Cousin AABB overlap | Accept **pan to resolve** (same as A); no global reflow in v1 |
| Triad wider than 375 | angleScale 0.55 + Y stagger + focusRoot AABB zoom floor 0.55 |
| Auto-zoom temptation | Forbidden on deep expand; preserves constellation mental map |
| `canopyGain` too aggressive | If gallery shows collisions, fall back to **0.08** before touching angles |
| CD prefers safer A | Fair — B’s payoff is silhouette-level, not incremental |

### QA gates (layout sign-off)

1. Plant → first triad on 375: three covers fully visible, no overlap, cascade (not flat row) readable.  
2. Expand a child of a child: camera does not jump-zoom; soft pan only if >30% outside.  
3. Float at 375: footer visible; cover ≤148 wide.  
4. Fullscreen at 375: single column, hero cover not clipped.  
5. Depth-3 desktop: no two covers share pixels; silhouette still asymmetric (blur test: not L–C–R).  
6. **Silhouette test:** blur covers 8px — must not read as org chart.

---

## 11. Why B is more design-forward (vs A / org chart)

| Axis | Direction A — Optical Well Cascade | **Direction B — Golden-Angle Constellation** |
|---|---|---|
| Silhouette | Refined three-up; rank0 on centre line | φ-fan; rank0 off-axis (+14°) |
| Sibling Y | Shared generation band (248) | Polar y from r·cosθ (+ mobile stagger) |
| Depth signal | Wider flat spread (`k=0.08`) | Canopy radii (`canopyGain`) |
| Mobile | Scaled three-up + zoom | **Re-composed** vertical intimacy |
| Metaphor | Quiet well / gravity cascade | Chance seed-head / constellation |
| Risk | Low | Medium (framing AABB) |
| Design-forward payoff | Incremental craft on familiar grammar | Silhouette-level break from SaaS trees |

A wins on familiarity and QA predictability. **B wins when the product must feel like discovery weather** — DESIGN.md’s *quiet constellation* — rather than a beautiful reporting structure. Averaging A+B into a “slightly crooked three-up” destroys both theses; CD should pick one silhouette.

---

## Relation to current code

| Area | Today (typical) | Direction B |
|---|---|---|
| Placement model | `y = parent.y + levelGap`; `x = side × spread` | **Polar φ-fan** (`θ`, `ρ`, `r_base`) |
| `levelGap` | 248 (A keeps) | **Retired** as placement input; verticals emerge from `r·cosθ` |
| `siblingGap` | 138 / 152 / 168 | Retired as placement input; clear-floor still ≥134 |
| Depth multiplier | `1 + depth×0.05` (A wants 0.08) | **`canopyGain` 0.11 / 0.09 / 0.07** on radius |
| Rank-2 treatment | stretch 1.28 on +x | `ρ=1.28` at **+86°** |
| `focusRoot` | `gap×2.6` width assumption | **AABB of laid children** |
| Focus Y | 20% / 14% (A) | **18% / 12%** |
| Zoom limits | 0.4–2.1 | **0.45–2.1** |
| Reframe on deep expand | Only ≤4 nodes | Codify + soft pan at **30%** outside |
| Pan inertia | None | Light coast **140–220ms** |
| Float / FS | 640 / 980 | Keep shells; cover **156×234** float; FS cover column slightly stronger |

---

## Handoff

- Competing brief: Layout Direction A → `08-layout-direction-a.md` (*Optical Well Cascade*)  
- CD pick → `10-layout-direction-chosen.md`  
- Implementation touchpoints: rewrite `layoutChildren` + `TREE_LAYOUT` tokens (`rBase`, `rho`, `thetaDeg`, `canopyGain`, `angleScale`); update `focusRoot` to φ AABB; float/fs cover measures in CSS as specified  

**Status:** Proposal only — not CD-approved. Frozen UX mechanics unchanged; geometry deliberately rivals the org-chart three-up.

---

*— Structure & Layout Designer B*
