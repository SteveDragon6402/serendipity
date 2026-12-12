# Layout Direction A — *Optical Well Cascade*

**Lane:** Structure & Layout Designer A (competing)  
**Repo anchors:** `TreeView.tsx` (`NODE_W`, `layoutChildren`, `siblingGap`, `focusRoot`), `BookFloat.tsx`, `BookFullscreen.tsx`, `DESIGN.md` §6  
**Frozen UX (non-negotiable):** empty centred landing → root book centre → exactly 3 children fan downward → `+` expands → pan/zoom canvas → float then fullscreen → theme changes on `+` → **375px must not clip or overlap covers**

---

## 1. Composition thesis — *Optical Well Cascade*

**Name:** Optical Well Cascade  

Serendipity’s canvas is not a flat map and not a radial star chart. It is a **quiet well**: the planted root sits in the **upper optical third**, and each expansion pours three covers **downward into open air**, never sideways into the chrome or off-screen. Depth reads as gravity + fade of density, not as a dendrogram or org chart.

**One sentence:** *Centre the seed high enough that the fan always has a stage below it; space siblings so covers never kiss; let the camera hold the well, not chase every leaf.*

**Composition rules this thesis locks:**

| Rule | Meaning |
|---|---|
| Seed high | Root optical centre ≈ 18–22% from top on desktop, ≈ 12–16% on 375 |
| Fan down only | Children always `y > parent.y`; no upward / side-orbit placements |
| Always-three triad | Rank 0 on the parent’s vertical axis; ranks 1/2 mirrored L/R with a slight asymmetric stretch so C doesn’t collide with B’s meta |
| Clear-floor spacing | Sibling centre-to-centre ≥ cover width + gutter; never rely on zoom alone to “fix” overlap |
| Void is structure | Landing and tree both treat empty field as the primary layout element |

This direction **refines** the current `TreeView` geometry (levelGap 248, siblingGap 138–168, fan slots `{0, −1, +1}` with C stretch) into an explicit, QA-able system rather than inventing a competing interaction model.

---

## 2. Landing grid / optical centre rules

Landing is a **single centred column** in an otherwise empty viewport. No side rails, no hero media inset, no secondary modules in the first viewport.

### Grid

| Token | Value | Notes |
|---|---|---|
| Column | `min(32rem, 100% − 2×gutter)` | Matches typebar width |
| Gutter (desktop) | 24px | `1.5rem` |
| Gutter (≤700) | 18px | `1.1rem` |
| Vertical stack | mark → whisper → typebar | One job: plant |
| Stack gap mark→whisper | 18px | Tight brand block |
| Stack gap whisper→typebar | 44px | Breath before input |
| Optical vertical centre | Flex `justify-content: center` with **asymmetric padding** `top 96 / bottom 64` desktop, `top 88 / bottom 48` mobile | Slight upward bias so the mark sits above geometric mid — same “well” logic as the tree |

### Optical centre

- **Brand (Serendipity)** is the hero-level signal; whisper and typebar sit *under* it, never competing above.
- Optical centre of the landing composition = **midpoint of the mark + typebar block**, not the geometric viewport centre. The asymmetric padding above pushes that block ~4–6% above true centre.
- Safe margins: keep mark, whisper, and typebar inside a **375 × 667** frame with ≥16px from left/right edges and ≥24px clear of any chrome (sound, theme residue).
- Empty field above/below is intentional atmosphere real estate for `ThemeCanvas` — do not fill it with helpers, stats, or “how it works.”

---

## 3. Tree geometry

World coordinates: node `(x, y)` is the **cover centre** (current `TreeView` convention). Node footprint:

| | Desktop | ≤700px CSS | ≤480px / 375 logical |
|---|---|---|---|
| Cover (visual) | 112 × 168 | 96 × 144 | 96 × 144 |
| Hit / layout box `NODE_W × NODE_H` | **118 × 210** | 118 × 210 (world) | same world; camera zooms |
| Meta under cover | inside `NODE_H` | same | same |
| Plus control | below meta, outside cover | same | same |

World sizes stay constant; **camera zoom** handles mobile fit. Do not shrink world sibling gaps below the clear-floor (see risks).

### 3.1 `levelGap`

| Depth transition | `levelGap` (world px) |
|---|---|
| parent → child (all depths) | **248** |

Constant vertical rhythm. Depth is signalled by **sibling spread growth** and **edge pull**, not by stretching levels (which would push generations off a 375 frame too fast).

Optional micro-bias (Direction A preference): keep 248 locked; if QA shows plus/meta collision with next row, raise to **256** rather than shrink covers.

### 3.2 `siblingGap` formula by depth

Base gaps (viewport-aware, matching current intent):

```
baseGap(vw) =
  vw < 480  → 138
  vw < 700  → 152
  else      → 168
```

Depth-aware spread used in `layoutChildren`:

```
spread(parent) = baseGap(vw) × (1 + parent.depth × k)
```

**Direction A chooses `k = 0.08`** (slightly stronger than today’s `0.05`) so depth *reads* without waiting for deep trees, while remaining below the crowding cliff at depth 3 (see §10).

| Parent depth | Multiplier | spread @168 | spread @138 |
|---|---|---|---|
| 0 (root’s children) | 1.00 | 168 | 138 |
| 1 | 1.08 | 181 | 149 |
| 2 | 1.16 | 195 | 160 |
| 3 | 1.24 | 208 | 171 |

**Clear-floor (hard):** `spread ≥ NODE_W + 16` → ≥ **134**. Mobile base 138 already clears; never drop base below 134.

### 3.3 Fan angles / slot geometry

Slots (unchanged semantic):

| Radial rank | Role | Side | Horizontal offset |
|---|---|---|---|
| 0 | Closest match | 0 (centre line) | `0` |
| 1 | Second | −1 (left) | `−1 × spread` |
| 2 | Third | +1 (right) | `+1 × spread × 1.28` |

The **1.28 stretch on rank 2** is Direction A’s asymmetry: it prevents the right-hand title meta from colliding with the centre child’s meta on narrow zooms, and gives the triad a slight “handedness” so it doesn’t read as a rigid isosceles gadget.

**Implied fan angles** (from parent centre to child centre, with `levelGap = 248`):

| Child | Offset x @ depth0 / 168 | Angle from vertical |
|---|---|---|
| A (rank 0) | 0 | **0°** |
| B (rank 1) | −168 | **≈ −34°** |
| C (rank 2) | +215 | **≈ +41°** |

Angles soften as `levelGap` dominates; they steepen only if sibling spread grows faster than level gap. At depth 3 / 208px spread, B ≈ −40°, C ≈ +47° — still a downward fan, not a flat shelf.

Edges: keep the current S-curve (`pull = min(90, |Δx|×0.22 + 36)`), attachments ≈ cover bottom → cover top (`y+92` → `y−96` relative to centres).

### 3.4 How depth reads

1. **Vertical cascade** — each generation +248 world px down.  
2. **Wider triad** — spread grows with `depth × 0.08`.  
3. **Edge length / pull** — longer horizontal travel ⇒ longer cubic; branches feel more “reaching.”  
4. **Camera** — user pans into deeper wells; we do **not** auto-zoom-to-fit the whole tree (that collapses depth into a postage stamp).

### 3.5 Root vertical bias

On plant / initial focus (`focusRoot`):

| Viewport | Zoom | Root screen Y |
|---|---|---|
| ≥480px | `1.0` | **20%** of viewport height (`rect.height * 0.20`) |
| <480px (375) | `clamp(0.55, (vw−24)/needed, 0.78)` | **14%** of viewport height |

Where `needed = siblingGap() × 2.6` (fits three siblings + padding into width).

World root placement: keep root near world origin `(0, 0)` (or current plant coords); **bias is entirely a camera concern**, so expand layout math stays simple.

---

## 4. Camera

### Framing

| Mode | Desktop (≥700) | 375 / <480 |
|---|---|---|
| Initial (root only) | zoom 1; root at 50% X, 20% Y | zoom ~0.55–0.78; root at 50% X, 14% Y |
| After first triad (≤4 nodes) | Same focusRoot — triad should sit fully in frame with ≥12px cover margin | Same; prioritize horizontal fit of 3 covers |
| Deep tree | **Do not** global fit | Same |

### Pan

- Drag empty canvas (not `[data-node]` / `[data-plus]`).  
- **Inertia: yes, light** — Direction A recommends a short coast (~180–280ms ease-out, velocity clamped) so the well feels physical; current code is 1:1 drag with no coast — treat inertia as an upgrade, not a blocker.  
- No rubber-band bounds on the infinite world; optional soft “home” affordance later, not in v1 layout.

### Zoom

| Limit | Value | Notes |
|---|---|---|
| Min | **0.40** | Keep covers recognisable; below this meta fails |
| Max | **2.10** | Inspect cover art |
| Step | ×0.92 / ×1.08 per wheel tick | Cursor-anchored (current) |

### Reframe on expand?

**No automatic full reframe** when `+` grows a deep node.

| Event | Camera behaviour |
|---|---|
| Plant root / first triad (node count ≤ 4) | **Yes — `focusRoot`** |
| Expand deeper node | **No hard jump.** Optional soft nudge: if the new triad’s AABB is >35% outside the viewport, ease pan (not zoom) so the parent stays visible and ≥2 of 3 children enter frame |
| Close float / fullscreen | **Restore** prior camera (frozen UX) |
| Theme change on `+` | Camera unchanged; atmosphere only |

Rationale: auto-fit on every expand destroys the user’s mental map and flattens depth. The Optical Well wants the reader to **descend**, not to have the map recomposed under them.

---

## 5. Float composition (cover vs type measure)

Float is the **only card** in the product. Layout: decide, don’t decorate.

### Shell

| Spec | Value |
|---|---|
| Max width | **640px** |
| Max height | `min(86vh, 760px)` |
| Padding | 28 × 24 px (desktop) |
| Structure | scroll body + **pinned footer** (buy + “Open full page”) |
| Placement | Viewport-centred (`place-items: center`) with 20px inset |

### Cover vs type

**Desktop / wide float (≥700):** two-column grid `auto 1fr`, gap 22px.

| Region | Measure |
|---|---|
| Cover | **148 × 222** (2:3), left column, top-aligned |
| Type column | Remaining width (~640 − 32 pad − 148 − 22 ≈ **438px**) |
| Title measure | Full type column; clamp 1.6–2.1rem Cormorant |
| Blurb | ≤ ~260 chars displayed; measure ≈ type column width |
| Why line | Same measure, muted italic |

**≤700 / 375:** single column — cover first (max-width **140px**), then type. Cover remains a tactile object above copy; do not stretch cover full-bleed.

**Optical balance:** cover mass on the left should feel equal to the title block’s first three lines — not equal to the entire blurb. If description is long, it scrolls; cover and title stay in the first paint.

---

## 6. Fullscreen grid

Fullscreen = **read**. Cover becomes a hero object; type gets a proper measure.

### Shell

| Spec | Value |
|---|---|
| Content max | **980px** centred |
| Page pad | 24px sides; 24 top; 64 bottom |
| Back row | 32px tall rhythm; 32px margin below |

### Grid

| Breakpoint | Grid |
|---|---|
| ≥701px | `minmax(0, 0.9fr) minmax(0, 1.4fr)`, gap **40px**, align start |
| ≤700px | **1 column**; cover then main |

### Columns

| Column | Role | Spec |
|---|---|---|
| Cover | Hero object | width `min(300px, 72vw)`, aspect 2:3; sticky optional on tall desktop (Direction A: sticky `top: 24` only if viewport height ≥ 800) |
| Main | Reading | Title clamp 2.4–3.6rem; description **max-width 36rem (~576px)**; vibe bars full main column; traits wrap |

Do not place buy CTAs in a third column; keep them under traits in the reading column so the grid stays binary: **object | text**.

---

## 7. Responsive breakpoints and what changes

| Breakpoint | Width | What changes |
|---|---|---|
| Desktop | ≥700 | Full siblingGap 168; float 2-col; fs 2-col; tree cover 112×168; focus Y 20% |
| Tablet-ish | 480–699 | siblingGap 152; float stacks; fs stacks; tree cover CSS 96×144; zoom still ~1 unless focusRoot math says otherwise |
| Phone | <480 (design target **375**) | siblingGap **138**; focusRoot zoom `0.55–0.78`; focus Y **14%**; landing gutters 18; chrome padding tightened |
| Short height | `<600` vh | Float max-height relies on 86vh; keep footer pinned; reduce float pad to 16; no change to world geometry |

**What does *not* change across breakpoints:** always-3 fan, downward-only children, levelGap 248, NODE world box, zoom limits, float max 640, fs max 980, clear-floor rule.

**375 acceptance checklist:**

- [ ] Three sibling covers fully visible after first expand (no horizontal clip of cover art)  
- [ ] No two covers overlap (including 2° perspective overhang)  
- [ ] Titles may truncate; covers must not  
- [ ] Plus targets ≥44×44 CSS px hit area  
- [ ] Float footer never covers buy links  
- [ ] Fullscreen cover not cropped by safe areas  

---

## 8. Numeric spec table (px)

| Token | Desktop | 480–699 | <480 / 375 |
|---|---|---|---|
| Landing column | 512 (32rem) | min(512, 100%−36) | min(512, 100%−36) |
| Landing pad Y (top/bottom) | 96 / 64 | 88 / 48 | 88 / 48 |
| Landing pad X | 24 | 18 | 18 |
| Typebar width | 512 | fluid | fluid |
| `NODE_W` / `NODE_H` (world) | 118 / 210 | 118 / 210 | 118 / 210 |
| Tree cover CSS | 112 × 168 | 96 × 144 | 96 × 144 |
| `levelGap` | 248 | 248 | 248 |
| `siblingGap` base | 168 | 152 | 138 |
| Depth factor `k` | 0.08 | 0.08 | 0.08 |
| Rank-2 stretch | 1.28 | 1.28 | 1.28 |
| Clear-floor (centre gap) | ≥134 | ≥134 | ≥134 |
| Triad fit factor `needed` | `gap×2.6` | `gap×2.6` | `gap×2.6` |
| Focus root Y bias | 20% vh | 20% vh | **14%** vh |
| Focus root zoom | 1.0 | 1.0 | 0.55–0.78 |
| Zoom min / max | 0.40 / 2.10 | same | same |
| Pan inertia | 180–280ms coast | same | same |
| Edge attach (from centre) | +92 / −96 | same | same |
| Float max W / H | 640 / min(86vh,760) | same | same |
| Float cover | 148 × 222 | ≤140 W stacked | ≤140 W stacked |
| Float type measure | ~438 | full card − pad | full card − pad |
| Float gap (cover/type) | 22 | 16 stacked | 16 |
| FS max W | 980 | 980 | fluid |
| FS grid | 0.9fr / 1.4fr, gap 40 | 1 col | 1 col |
| FS cover | min(300, 72vw) | same | same |
| FS desc measure | 576 (36rem) | full | full |
| Scale system (DESIGN §6) | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 | — | — |

---

## 9. References

### Constellation / spatial UIs
- **The Witness** environmental marking — sparse nodes, meaning in relative position, no HUD clutter.  
- **Obsidian graph view** (restrained use) — organic link curves; avoid hairball density (we cap at 3 children).  
- **Arena.are.na** blocks — empty field as composition; objects, not chrome.

### Infinite canvas
- **Figma** pan/zoom grammar — cursor-anchored zoom, drag empty space; we borrow limits and feel, not multiplayer chrome.  
- **Freeform / Muse** — soft inertia, no hard walls; “board” as thinking space.  
- **Kinopio** — spatial notes with gentle clustering; triad fan is our stricter cousin.

### Editorial / publishing layout
- **Fitzcarraldo Editions** covers — object primacy, quiet margins.  
- **NYRB Classics** and literary house product pages — cover + long measure, binary grid.  
- **Its Nice That** article layouts — strong display, restrained UI, atmosphere from type and void.  
- Print cascade / manuscript gravity — reading order always down the well.

Direction A synthesises these into: *canvas grammar from Figma-like tools, placement poetry from constellation UIs, and cover/type measures from literary product pages* — without importing dashboard scaffolding.

---

## 10. Risks — overlap & crowding at depth 3

### Overlap

| Risk | Why | Mitigation |
|---|---|---|
| Sibling cover collision | `spread < NODE_W` | Hard clear-floor ≥134; mobile base 138 |
| Meta text collision | Titles wider than cover | Truncate meta CSS; keep rank-2 stretch 1.28 |
| Perspective overhang | `rotateY(-2deg)` extends left edge | Treat clear-floor as cover+6px; hover lift must not cross neighbour |
| Plus vs next-row cover | levelGap 248 vs NODE_H 210 leaves ~38px | Keep plus inside node column; if collision, levelGap → 256 |
| Branch vs cover | Edge endpoints inside margin | Keep attach offsets; stroke ≤1.5px, low opacity |

### Crowding at depth 3

At parent depth 3, spread ≈ 208 (desktop) / 171 (375). A full ternary tree to depth 3 is **40 nodes** — visually dense if all expanded.

| Risk | Mitigation |
|---|---|
| Horizontal fan collision across cousins | Cousins from different parents can approach; Direction A accepts **pan to resolve**, not global reflow. Optional future: lateral shift of whole subtrees by `±spread×0.15` when AABB overlap detected — **out of scope** for this direction’s v1 |
| Triad wider than 375 even at min zoom | `needed = 138×2.6 ≈ 359` → at 375−24 = 351 fit width, zoom ≈ **0.55** (floor). Covers stay unclipped; meta may feel tight — acceptable |
| Auto-zoom temptation | Forbidden on deep expand (see §4); preserves well |
| `k = 0.08` vs `0.05` | Slightly more cousin pressure by depth 3; if gallery shows collisions, fall back to `k = 0.05` before touching base gaps |
| Theme atmosphere noise | Busy shaders behind overlapping edge ink; keep edge contrast theme-tokenised, never thicken strokes to “fix” layout |

### QA gates (layout sign-off)

1. Plant → first `+` on 375: three covers fully visible, no overlap.  
2. Expand a child of a child: camera does not jump-zoom; user can pan to the new triad.  
3. Float at 375: footer visible without covering buys; cover ≤140 wide.  
4. Fullscreen at 375: single column, hero cover not clipped, 36rem measure collapses fluidly.  
5. Depth-3 desktop: no two covers share the same pixels; cousins may be close but separable by pan.

---

## Relation to current code

| Area | Today | Direction A |
|---|---|---|
| `levelGap` | 248 | Keep |
| `siblingGap` | 138 / 152 / 168 | Keep bases |
| Depth multiplier | `1 + depth×0.05` | Prefer **`×0.08`** |
| Rank-2 stretch | 1.28 | Keep |
| `focusRoot` Y / zoom | 0.20 / 0.14; mobile clamp | Keep; document as Optical Well bias |
| Zoom limits | 0.4–2.1 | Keep |
| Reframe on deep expand | Only when `nodes.length ≤ 4` | **Codify as intentional** + optional soft pan nudge |
| Pan inertia | None | Add light coast |
| Float / FS measures | 640 / 980 | Keep; specify cover vs type split |

---

## Handoff

- Competing brief: Layout Direction B → `09-layout-direction-b.md`  
- CD pick → `10-layout-direction-chosen.md`  
- Implementation touchpoints: `TREE_LAYOUT`, `layoutChildren`, `focusRoot`, `globals.css` float/fs grids, cover size tokens  

**Status:** Proposal only — not CD-approved. Frozen UX mechanics unchanged; geometry and framing made explicit for critique.
