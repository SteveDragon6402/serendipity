# Serendipity UX Interaction Brief

**Role:** UX Designer  
**Product:** Serendipity — branching book discovery (tree / constellation)  
**Scope:** Fixed interaction model only. Extras listed separately; do not build them now.  
**Date:** 2026-12-12  
**Grounding:** Live tree UI (`TreeApp` / `TreeView` / float → fullscreen), visual-rework artifacts, and external research (infinite canvas, constellation graphs, empty states, float→expand panels, mobile canvas).

---

## Fixed interaction model (do not invent)

| State | Behavior |
| --- | --- |
| Empty | Big nearly-empty screen; centred wordmark + type bar |
| Plant | First book centre; exactly 3 branches downward |
| Expand | `+` grows exactly 3 children; theme atmosphere changes every `+` |
| Canvas | Pan / zoom; click book → float → fullscreen; Esc / back restores camera |
| Motion | Restrained; works desktop + 375px |

---

## 1. Landing empty-state principles (brand-first, hero budget)

Treat the empty canvas as a **first-run micro-landing**, not a dashboard waiting for data.

### Brand test
- After removing any corner chrome (SOUND, studio mark), the first viewport must still read as **Serendipity**, not a generic search box.
- The wordmark is the hero-level signal. No headline may overpower it.
- Supporting line is one short sentence under the mark — mood + promise, not a tutorial.

### Hero budget (first viewport only)
Allowed:
1. Brand wordmark  
2. One short supporting sentence  
3. One type bar (plant CTA)  
4. Atmosphere (theme field / grain / soft glow)  

Disallowed in first viewport:
- Stats, catalogues, “how it works” steps, theme labels, ORIGIN/BRANCH pills, secondary CTAs, schedules, promo chips, illustration mascots that carry the message

### Empty-state craft (from research)
- **One action.** Typing a title *is* the activation. No checklist, no tour modal.
- **Alive, not abandoned.** Soft focus on the input, restrained breath in atmosphere, optional caret pulse — never bouncing CTAs.
- **Mood ≠ message.** Atmosphere expresses invitation; copy stays sparse. Illustration/particles must not explain the product.
- **Voice matches the planted product.** Same serif/literary register as the tree; no sterile “No data” system tone.
- On **375px:** keep vertical stack centred; type bar ≥44px hit height; wordmark scales down but remains the largest text.

### Plant transition
- On submit: wordmark + type bar dissolve or drift out; root book settles centre; three branch lines draw; three children settle; camera frames the new cluster.
- Prefer **critical damping** over bounce. Respect `prefers-reduced-motion` (crossfade, no path draw).

---

## 2. Tree spatial rules (gaps, depth rhythm, camera)

### Geometry (align with shipped layout tokens)
Current code baseline (`TREE_LAYOUT`):
- Node footprint ≈ **118 × 210**
- Level gap ≈ **248** (≈ one cover + breathing room)
- Sibling gap ≈ **168** desktop / **152** mid / **138** narrow
- Fan: A on centre line; B/C outward; slight depth spread (`depth * 0.05`)

### Spatial principles
1. **Sibling gap must clear cover width.** Never let covers overlap; title stacks may clip slightly only if covers stay clear.
2. **Level gap > sibling gap.** Vertical rhythm marks generation; horizontal rhythm marks kinship.
3. **Downward growth only** for v1. Parent above; children below. Reading order = gravity.
4. **Centre-weighted fidelity.** Closest match near the parent’s vertical axis; weaker matches farther out — proximity is meaning (Kinopio / constellation pattern).
5. **Connector restraint.** Hairline curves; draw-in once; no animated “flowing data” dashes.
6. **No chrome on nodes** except cover, title/author, and `+` on unexpanded leaves.

### Camera framing

| Viewport | Framing rule |
| --- | --- |
| Desktop (≥1024) | After plant: fit root + first 3 children with ~12–16% padding. After expand: soft-pan so the new triad enters view; do not hard-jump. Keep root or last expand parent as a landmark when possible. |
| Tablet (~700) | Same fit logic; slightly tighter padding (~8–10%). |
| Mobile 375 | After plant: zoom so **all 3 children fully visible** with ≥16px side inset. After expand: auto-fit the newly expanded parent + 3 children; allow vertical pan for deeper trees. Never leave a node permanently clipped after a system camera move. |

### Orientation without a dashboard
- Prefer **camera restore** (saved transform on Esc/back) over minimap for v1.
- Soft overscroll margin around content bounds; elastic resistance OK; hard edge clamp feels broken.
- Zoom: cursor / pinch-centroid anchored (world point under pointer stays under pointer).
- Zoom range: keep covers hit-testable (≥ ~0.45) and avoid absurd magnification (≤ ~2.5).

---

## 3. Float vs fullscreen information architecture

Two depths of the same book — **preview then deep dive** — not two different products.

### Float (peek / decide)
**Job:** Confirm identity + decide whether to go deeper or keep exploring the tree.

Belongs in float:
- Cover (shared layout with tree / fullscreen)
- Title, author, publisher
- Short blurb (≈ ≤260 chars, truncated)
- Optional one-line “why this branch” reason (plain sentence, not a tag pill)
- Buy affordances (Bookshop / Publisher) — secondary
- Primary: **Open full page**
- Dismiss: Close / Esc / backdrop

Does **not** belong in float:
- Full vibe radar / all trait lists
- Long synopsis
- Theme name chips, ORIGIN/BRANCH labels
- Sibling comparison tables

### Fullscreen (read / feel)
**Job:** Linger with the book as an editorial object.

Belongs in fullscreen:
- Hero cover
- Full title block + publisher link
- Full description
- Feel (vibe bars) + traits
- Stronger buy CTAs
- Back / Esc → **exact prior camera** on the tree

Does **not** belong in fullscreen:
- Tree chrome, `+` expands, theme toggles
- Dashboard analytics

### Transition contract
- Shared `layoutId` on cover (and shell if used) so float → fullscreen feels continuous.
- Tree remains visible but **de-emphasized** under float (blur / dim). Under fullscreen, tree is covered, not destroyed — state preserved.
- Mobile: float may become a bottom sheet peek (Wayflow / half-modal pattern) with the same IA; fullscreen still full viewport. Always provide button alternatives to drag (WCAG 2.5.7).

---

## 4. Feedback for expand / theme change (no labels)

**Hard rule:** No ORIGIN / BRANCH / theme-name pills, badges, or toast labels.

### Expand (`+` → 3 children)
Signal with **spatial motion**, not text:
1. `+` soft-press / fade out on that leaf  
2. Branch paths draw from parent  
3. Three covers settle from parent with staggered delay (centre first)  
4. Camera eases to include the new triad  

The user should feel “growth happened here,” not “system announced BRANCH.”

### Theme change (every `+`)
Signal with **atmosphere only**:
- Dual-canvas crossfade of background field (already in product)
- Subtle shift in grain / light temperature / particle calm  
- Optional very soft ambient audio duck or colour wash (if sound on)  
- Duration ~0.6–0.8s editorial ease; never flash  

Do **not** flash a theme title, colour swatch legend, or “now: Fog Moor” chip.

### Hover / press microfeedback (no copy)
- Cover: slight lift or brightness  
- `+`: opacity / scale micro-response  
- Branch lines: no hover glow storms  

---

## 5. Mobile-specific rules (375px)

1. **No clipped nodes after system framing.** Plant and expand must end with all new covers fully inside the safe area (respect notch / home indicator).
2. **No overlapping covers.** Enforce sibling gap ≥ cover width + ≥8px gutters at mobile scale; shrink cover render size before reducing gaps below clearance.
3. **Three children must fit one horizontal row** at the post-plant zoom (as in visual-rework mobile). Prefer smaller covers over wrapping to 2+1.
4. **Reachable CTAs.** `+` below each leaf; float primary CTA in thumb zone (bottom of sheet/card); SOUND may stay top-right but ≥44×44 hit.
5. **Gesture ownership.** One-finger on empty canvas = pan; pinch = zoom at centroid; tap cover = float; tap `+` = expand (do not start pan from `+`).
6. **Chrome budget.** Wordmark shrinks to corner after plant; no side rails; no minimap overlapping content.
7. **Float on mobile.** Prefer bottom sheet peek leaving tree visible above; fullscreen = dedicated full view with Back.
8. **Safe areas.** `env(safe-area-inset-*)` on fixed chrome and primary CTAs.

---

## 6. Cursor / affordance language

Borrow standard canvas vocabulary; keep Serendipity’s custom field as atmosphere, not a fake tool palette.

| Context | Cursor / feedback |
| --- | --- |
| Empty canvas / pan ready | Default or subtle open-hand on drag start |
| Dragging canvas | `grabbing` |
| Over book cover | `pointer` + cover lift (clickable) |
| Over `+` | `pointer` + soft emphasize |
| Over type bar | `text` |
| Over non-interactive chrome | default |
| Zooming | optional brief focus continuity on anchor; no zoom % HUD required for v1 |

### Affordance rules (Tidwell / Figma)
- Never put `pointer` on non-clickable decoration.
- Static affordance on `+` (visible circle) + hover change; don’t rely on hover alone (mobile has none).
- Space-to-pan is optional power-user; don’t require it.
- Custom magnetic dust / cursor field must stay **subordinate** to readability of covers and `+`.

---

## 7. References (annotated)

1. [Infinite Canvas — Interface Lineage](https://interfacelineage.com/infinite-canvas) — Freedom vs orientation; add the smallest structure that keeps space mappable; camera moves over placed objects.  
2. [Infinite Canvas UX Without Losing Place — JP Casabianca](https://jpcasabianca.com/journal/infinite-canvas-ux-orientation/) — Cursor-anchored zoom, one transform model, gesture ownership, named recovery (fit / previous / home).  
3. [Constellation (The Fibre)](https://thefibre.github.io/constellation/) — Poetic relation web: calm motion, hover reveals, click recentres; depth hinted not labelled.  
4. [The Knowledge Cosmos](https://www.theknowledgecosmos.com/) — Constellation exploration that rewards lingering; care needed to avoid dashboard filters in Serendipity.  
5. [Anatomy of a good empty state — Greg Sargent](https://gregsargent.com/articles/anatomy-of-empty-states) — Acknowledge / one action / reason; illustration = mood not message.  
6. [Empty States Are the Product — Brainy](https://brainy.ink/paper/empty-states-are-the-product) — First-run as activation surface; Cursor/Figma calm empty tools.  
7. [Modeless Overlay — PatternFly](https://pf3.patternfly.org/v3/pattern-library/forms-and-controls/modeless-overlay/) — Detail overlay with explicit path to full page; mobile goes full screen.  
8. [Expandable bottom sheet — Envy Design](https://envydesign.jp/patterns/en/sheet-expandable/) — Half then full; button alternatives to drag; peek keeps map/tree visible.  
9. [Wayflow Mobile](https://wayflow.build/docs/customizing-the-editor/mobile/) — Canvas + bottom-sheet inspector pattern for phone-width editors.  
10. [Pointer Shows Affordance — Jenifer Tidwell](https://www.mit.edu/~jtidwell/language/pointer_shows_affordance.html) — Cursor/target feedback as tactile substitute.  
11. [Figma: Move / Hand / zoom](https://help.figma.com/hc/en-us/articles/360041064174-Access-design-tools-from-the-toolbar) — Calm canvas tool language (Hand, Space-temp pan).  
12. [Hierarchy chart — Vamos UI](https://ui.vamos.ist/docs/components/hierarchy-chart/) — Gap tokens, collapsible tidy-tree, focus-into-view, reduced-motion pan/zoom off.

---

## 8. Extras to propose separately (not build now)

Park these; they are **not** in the fixed spec:

- Minimap / zoom % indicator  
- Breadcrumb trail or “path home” to root  
- Semantic zoom (titles only at distance)  
- Multi-select / compare two books  
- Saved journeys / share deep-link to a branch path  
- Keyboard outline navigator for a11y companion list  
- Search-within-tree or jump-to-title  
- Collapse subtree / prune  
- Onboarding coach marks or first-run tour  
- Theme name reveal on long-press (still no persistent pills)  
- Collaborative cursors  
- Horizontal / radial alternate layouts  

---

## 9. DON'Ts

1. **Don’t** invent features beyond the fixed model in implementation work.  
2. **Don’t** add ORIGIN / BRANCH / theme pills, legends, or toast labels.  
3. **Don’t** turn the tree into a dashboard (filters, facets, stats strips, card grids).  
4. **Don’t** put cards, badges, or promo stickers in the empty hero.  
5. **Don’t** bounce, elastic-overshoot, or particle-explode on expand.  
6. **Don’t** reset camera on Esc/back — restore the saved transform.  
7. **Don’t** clip newly planted/expanded nodes on mobile.  
8. **Don’t** allow overlapping covers; shrink scale before collapsing gaps.  
9. **Don’t** use `pointer` cursor on non-interactive atmosphere.  
10. **Don’t** overload float with fullscreen IA (vibes/traits full sets).  
11. **Don’t** require hover to discover `+` (touch must see it).  
12. **Don’t** hijack page scroll awkwardly — canvas owns gestures only when intended; type bar owns text.  
13. **Don’t** ignore `prefers-reduced-motion`.  
14. **Don’t** let chrome (SOUND, marks) compete with brand on empty state.

---

## Implementation notes for sibling agents

- Preserve existing motion tokens in `src/components/tree/motion.ts` (editorial springs, not bouncy).  
- Camera persistence across fullscreen already exists in `TreeApp` (`savedCamera`) — keep as a hard contract.  
- Layout: `layoutChildren` + `TREE_LAYOUT` are the spatial source of truth; tune gaps, don’t rewrite metaphor.  
- Theme: atmosphere-only feedback via `ThemeProvider` / dual canvas — no copy surface.
