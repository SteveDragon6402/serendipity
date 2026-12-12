# UI Direction B — PRESS SLAB

**Role:** General UI Designer B (competing brief)  
**Product:** Serendipity  
**Date:** 2026-12-12  
**Frozen constraints:** centred landing · tree of covers · `+` expand · float → fullscreen · no system labels · no new features · 375px  
**Rival to:** soft editorial underline + pill chrome (current `serp-typebar` / `serp-typebar__go` / `tree-node__plus` / glass `float-card`)

**Artifacts:** `/opt/cursor/artifacts/inspo-ui-b-*.png`

---

## 1. Language name + thesis

### Name
**PRESS SLAB**

### World
Letterpress-hard · composing-stone quiet · hanko-seal geometry · private-press catalogue — *not* soft magazine underline, *not* frosted glass, *not* fashion-pill.

### Thesis
Serendipity’s chrome should feel like **type locked in a chase**: every control is a hard rectangular die that bites ink into paper. Edges are cut, not feathered. Rules are double-struck, not whispered. Hover is pressure (fill / inset), not a pastel glow. The float is an opaque **folio plate** laid on the stone — never a translucent card floating in blur.

Where Direction A (and today’s CSS) lean into a single soft underline + circular pills + backdrop-filter hush, PRESS SLAB answers: **stop apologising for the UI.** Make the instrument look like a press that could print Fitzcarraldo jackets — severe, tactile, democratic, zero radius.

### Emotional keywords
bite · plate · seal · rule · chase · hanko · slab · cut · pressure · hush-through-hardness

### Anti-keywords (this direction)
pill · underline-as-input · glassmorphism · soft-glow branch · rounded-full · opacity-only hover · AI-dark neon · cream-terracotta default brand

### Reaction to what exists (`globals.css`)
| Today | PRESS SLAB rewrite |
|---|---|
| `.serp-typebar` bottom border only | Full hairline frame + **double bottom rule** |
| `.serp-typebar__go` / `.tree-node__plus` `border-radius: 999px` | **0 radius** square dies |
| `.float-card` blur + top hairline | Opaque plate, **double top rule**, no `backdrop-filter` |
| `.tree-edge` drop-shadow glow | Flat ink stroke; glow token unused on edges |
| `.sound-toggle` text-only fade | Rectangular **seal** that fills when on |
| Soft 0.28s colour fades | **Press bite** scale + ink fill ≤180ms |

---

## 2. Control anatomy

All chrome stays text/`→`/`+`/`←`/`×` only — no icon packs. Anatomy changes *geometry and material*, not feature set.

### Sound
- **Shape:** Small rectangular seal (hanko), ~`auto × 1.55rem`, padding `0.35rem 0.55rem`, `border-radius: 0`.
- **Label:** `SOUND` — Outfit 0.62rem / tracking 0.18em / uppercase (unchanged role).
- **Off:** Hairline border `var(--ctrl-ink)` at 22% opacity; transparent fill; muted ink.
- **On:** Solid fill `var(--ctrl-ink)`; text inverted to `var(--ctrl-paper)`; border same as fill.
- **Placement:** Top-right chrome, unchanged.
- **Why:** Sound is a press *state*, not a ghost label. The seal reads as a printer’s mark you stamp once.

### Type bar (landing)
- **Container:** Full rectangular frame, width `min(32rem, 100%)`, padding `0.85rem 0.75rem`.
- **Rules:** 1px outer hairline; **inner double rule** along the bottom edge only (two 1px lines, 3px apart) — the letterpress “baseline lock.”
- **Input:** Cormorant as today; no underline of its own — the slab *is* the field.
- **Caret:** Accent-tinted when focused; frame border steps to `var(--ctrl-ink)` at 55% (not a soft accent underline alone).
- **375px:** Frame goes edge-to-edge within 1.1rem page pad; input may drop to one line with square go still inside the plate.

### → (submit / go)
- **Shape:** Perfect square die `2.35rem × 2.35rem`, `border-radius: 0`, hairline border.
- **Glyph:** `→` centred, Outfit/system glyph ok at 1.05rem.
- **Rest:** Transparent; ink border 18%.
- **Ready (has text):** Border 40%; glyph full fg.
- **Disabled:** Border + glyph at 16%; no fill tease.
- **Never:** Circle, pill, or accent fill-as-default.

### + (expand)
- **Shape:** Square stamp `1.65rem × 1.65rem`, `border-radius: 0`.
- **Rest:** Hairline; transparent or 6% paper wash (no blur).
- **Hover/focus:** Ink fill OR heavy border + glyph invert — pick fill; commit sitewide.
- **Disabled / spent:** Collapse to a 1px ink tick (or empty square at 12%) — still square geometry, never “disappearing pill.”
- **Hit target:** Keep ≥44px touch pad via invisible padding on 375px; visible stamp stays small.

### Close (float)
- **Shape:** Square cut-mark `1.5rem × 1.5rem` top-right of plate.
- **Glyph:** `×` (multiply), not the word `Close`.
- **Rest:** Hairline; muted.
- **Hover:** Ink fill + paper ×.
- **Why:** Printers’ registration / cut marks — hard, not editorial caption.

### Back (fullscreen)
- **Shape:** Textual plate — `←` + optional thin trailing rule, or `←` inside a short rectangular frame `padding: 0.4rem 0.65rem`.
- **No** soft text-only fade as the only affordance; the plate edge must be visible at rest (12–18% ink).
- **Hover:** Border → 45%; optional 4% ink wash.

### Buy
- **Shape:** Hard rectangles, `border-radius: 0`, hairline, uppercase Outfit as today.
- **Row:** Tight 0.45rem gaps; wrap allowed.
- **Primary retailer feel:** Slightly heavier border (1.5px) on first link only — still not filled CTA soup.
- **Hover:** Border → accent *or* ink (theme decides); no soft background pill.

### Open full
- **Shape:** Full-width **slab** under buy row.
- **Anatomy:** Heavy **top rule** (2px) + 1px side/bottom hairlines; padding `0.95rem`; uppercase tracked label.
- **Rest:** Paper/elevated fill at solid opacity (no glass).
- **Hover:** Invert to ink fill + paper type — the strongest chrome action on the plate.
- **Why:** This is the only “commit” control; PRESS SLAB makes it a printing plate, not a outlined soft button.

### Chrome mark (Serendipity)
- Unchanged hierarchy: Cormorant wordmark as brand.
- Optional micro **press seal** (1px square) to the left of the tree chrome mark — decorative only, never a theme label.

---

## 3. All interaction states

Shared state machine for every die/seal/slab:

| State | Visual | Motion |
|---|---|---|
| **Rest** | Hairline ink; transparent or solid paper; no shadow blur | — |
| **Hover** | Border denser **or** solid ink fill + invert type | 120–160ms ease-out; optional `scale(0.985)` |
| **Focus-visible** | 1px outer offset ring using `var(--ctrl-ink)` at 35% — **square**, 2px offset; never soft glow | Instant |
| **Active / pressed** | Deeper fill; `scale(0.97)`; 1px simulated inset (top border lightens, bottom darkens) = ink bite | ≤90ms |
| **Disabled** | 14–18% opacity; no hover fill; cursor default | — |
| **Loading** (plant / expand) | Square die holds; inner 1px rule draws as indeterminate **corner chase** (pathLength on a rect) — not a spinner pill | 0.9s loop; freeze if reduced-motion |
| **On** (sound only) | Solid seal | Snap 100ms |
| **Error** | Type-bar frame border → `var(--danger)`; double bottom rule stays; error line below in Outfit, no toast card | Border 180ms |

### Per-surface notes
- **Landing focus-within:** Entire slab border densifies; double rule accent-mixes 40% — not “only the underline warms.”
- **Tree +:** While children load, plus stays square and runs corner chase; covers may settle with existing spring — chrome motion stays hard.
- **Float open:** Plate translates `y: 12 → 0` with **short** spring (stiffer than today) + opacity; backdrop is a flat dim wash **without** blur (or blur ≤2px only if illegible).
- **Fullscreen back:** Plate hover as above; Esc has no extra chrome.
- **375px:** Same states; increase invisible hit padding; never enlarge visible radius.

---

## 4. Material language

### Surfaces
1. **Stone (atmosphere):** Theme canvas unchanged in *job*; PRESS SLAB asks atmospheres to read as **ink on stock**, not UI fog. Prefer grain + vignette over blur stacks behind chrome.
2. **Plate (float / open-full):** Opaque `color-mix(in srgb, var(--bg-elevated) 94%, var(--fg) 6%)` — solid. **No** `backdrop-filter: blur(28px)`.
3. **Die (→, +, close, sound):** Hairline ink on plate/stone; fill only on interaction/on.
4. **Rule:** Single = structure; **double** = lock line (type bar bottom, float top, open-full top).

### Corners & shadows
- **Global chrome radius: `0`.** Covers may keep 1px (object realism); chrome never borrows cover radius.
- Shadows on float: hard-ish offset print shadow  
  `2px 3px 0 color-mix(in srgb, var(--fg) 8%, transparent), 0 18px 40px rgba(0,0,0,.35)`  
  — a *printed* offset, not a soft UI cloud.
- Covers keep tactile sheen/edge; UI does not compete with cover glow.

### Branches
- Stroke ~0.9px; **no** `drop-shadow` glow filter.
- Accent mix allowed; treat as ruled ink, not neon filament.
- Caps: butt or square — not soft round glow blobs.

### Type in chrome
- Keep Cormorant + Outfit pairing from `DESIGN.md`.
- PRESS SLAB bias: slightly **tighter** UI tracking on seals (0.18–0.2em); display unchanged.
- Light themes (`ink-paper`, `brutalist`, `arctic-ice`): ink dies flip to charcoal on cream; fill invert still works.

### What we refuse as material
Glass soup · continuous underline inputs · 999px pills · multi-stop neon shadows · purple-glow focus rings · terracotta-on-cream as default brand chrome.

---

## 5. Control motion

Philosophy: **pressure, not poetry.** Atmosphere can still weather-drift; chrome snaps like a platen.

| Event | Spec |
|---|---|
| Die hover | 140ms `cubic-bezier(0.2, 0.8, 0.2, 1)`; fill or border |
| Die press | 70ms to `scale(0.97)` + inset borders |
| Die release | 160ms spring-out to 1.0 (stiffness high, low overshoot) |
| Sound on/off | 100ms fill snap |
| Type-bar focus | 180ms border densify; double-rule accent mix |
| Float enter | 280ms opacity + y 12→0; stiff spring; **no** long soft 0.45s editorial rise |
| Float exit | 160ms opacity down; plate does not “melt” |
| + expand feedback | Corner-chase rect 0.9s; then die idle |
| Theme change on `+` | Atmosphere crossfade may stay 700ms; **chrome tokens** retarget in ≤150ms (hard cut of ink colour) |
| Reduced motion | No scale bite; instant fill; no chase loop; still frames ok |

Do **not** add cursor trails, ink splatters, or confetti — pressure is enough.

---

## 6. References + URLs

### Print / press (steal geometry + hush)
| Reference | Steal | URL |
|---|---|---|
| Fitzcarraldo Editions | IKB democracy; French-flap quiet; courage of one plate | https://fitzcarraldoeditions.com |
| Fitzcarraldo — Fonts In Use | Typographic series discipline | https://fontsinuse.com/uses/50700/fitzcarraldo-editions-book-series |
| Semiotext(e) | Flat colour + hard type; intellectual cool | https://www.semiotexte.com |
| NYRB Classics | Colour block as object; no decorative chrome | https://www.nyrb.com |
| The Folio Society (binding detail) | Ruled plates, registration seriousness | https://www.foliosociety.com |

### Japanese print quiet (steal seal + rule)
| Reference | Steal | URL |
|---|---|---|
| Adachi Hanga / woodblock tradition | Flat ink planes; margin rules; no fake depth | https://adachi-hanga.com |
| Munakata Shikō ethos (via museum pages) | Bold cut, black bite, quiet ground | https://www.moma.org |
| Contemporary hanko / seal design boards | Square seal as *state*, not icon | https://www.are.na (search: hanko / seal mark) |

### High-fashion e-comm restraint (steal ruthlessness)
| Reference | Steal | URL |
|---|---|---|
| The Row | Extreme empty; hard type; no pill CTAs | https://www.therow.com |
| Toteme | Hairline boxes; uppercase micro; 0-radius discipline | https://www.toteme.com |
| Lemaire | Quiet product objects; rules over shadows | https://www.lemaire.fr |
| Acne Studios | Catalog severity; rectangular commerce controls | https://www.acnestudios.com |

### Digital craft (steal emptiness, not their chrome)
| Reference | Steal | URL |
|---|---|---|
| Obys — Design Books | Book as object; reduce noise when all is visible | https://www.awwwards.com/obys-design-books.html |
| Miranda Paper Portfolio | Editorial void; microcopy restraint | https://www.awwwards.com/inspiration/miranda-paper-portfolio-horizontal-slider-navigation |
| Readymag / Are.na | Curated emptiness; portfolio hierarchy | https://readymag.com · https://www.are.na |

### In-repo / artifact anchors
- Current soft language to overturn: `src/app/globals.css` (`.serp-typebar`, `.serp-typebar__go`, `.tree-node__plus`, `.float-card`)
- Product north star: `DESIGN.md` §§1–9
- This direction’s mocks: `/opt/cursor/artifacts/inspo-ui-b-01-landing.png`, `inspo-ui-b-02-controls.png`, `inspo-ui-b-03-float.png`, `inspo-ui-b-04-tree.png`

---

## 7. CSS token proposals

Additive tokens — themes still own `--bg` / `--fg` / `--accent` / etc. PRESS SLAB introduces a **control ink** layer so chrome can stay hard while accents colour branches/covers.

```css
:root {
  /* Press slab — control geometry */
  --radius-chrome: 0;
  --radius-cover: 1px;           /* objects only */
  --ctrl-h: 1.65rem;             /* + / close face */
  --ctrl-h-go: 2.35rem;          /* → die */
  --ctrl-pad-x: 0.55rem;
  --ctrl-border: 1px;
  --ctrl-border-heavy: 2px;      /* double-rule weight / open-full top */
  --ctrl-rule-gap: 3px;          /* double rule separation */
  --ctrl-ink: var(--fg);
  --ctrl-ink-soft: color-mix(in srgb, var(--fg) 22%, transparent);
  --ctrl-ink-mid: color-mix(in srgb, var(--fg) 45%, transparent);
  --ctrl-paper: var(--bg-elevated);
  --ctrl-fill-hover: var(--fg);
  --ctrl-on-fg: var(--bg);       /* text on filled seal */
  --ctrl-shadow-plate:
    2px 3px 0 color-mix(in srgb, var(--fg) 8%, transparent),
    0 18px 40px rgba(0, 0, 0, 0.35);
  --ctrl-focus-ring: color-mix(in srgb, var(--fg) 35%, transparent);
  --ease-press: cubic-bezier(0.2, 0.8, 0.2, 1);
  --dur-press: 140ms;
  --dur-bite: 70ms;
  --dur-plate: 280ms;
}
```

### Suggested selector rewrites (implement later — not in this pass)
- `.serp-typebar` → bordered plate + `box-shadow` inset double rule (or pseudo `::after` twin lines)
- `.serp-typebar__go`, `.tree-node__plus`, `.float-close` → `border-radius: var(--radius-chrome)`
- `.sound-toggle` → seal box; `.sound-toggle[aria-pressed="true"]` → fill invert
- `.float-card` → solid plate; kill blur; double top rule via `border-top` + pseudo
- `.float-expand` → slab with `border-top-width: var(--ctrl-border-heavy)`; hover invert
- `.tree-edge` → remove `filter: drop-shadow(...)`
- `.buy-btn` → already near-slab; force `border-radius: 0` explicitly

### Theme overrides
Themes may recolour `--ctrl-ink` / `--ctrl-paper` (e.g. `tokyo-neon` ink = cool lilac-white; `ink-paper` ink = `#1c1a17`). They must **not** reintroduce pills or underlines if PRESS SLAB is chosen as default language. Per MULTI_DESIGN mandate, a theme may opt into a softer chrome *only* with CD sign-off and a named exception.

---

## 8. DON'Ts

1. **Don’t** keep `border-radius: 999px` on → or +.
2. **Don’t** use a lone soft underline as the type-bar affordance.
3. **Don’t** frosted-glass the float (`backdrop-filter` blur stacks).
4. **Don’t** glow branch lines with drop-shadow neon.
5. **Don’t** soft-fade Sound as body text with no edge.
6. **Don’t** show ORIGIN / BRANCH / theme names / radial ranks.
7. **Don’t** add icon packs, hamburger drawers, or new features.
8. **Don’t** default to purple-on-white, cream+#terracotta brand chrome, or Inter/system UI stacks.
9. **Don’t** put cards in the landing hero; the type slab is a *field*, not a card.
10. **Don’t** compensate 375px with larger pills or clip-art — grow hit area invisibly.
11. **Don’t** animate chrome with long editorial rises; pressure is short.
12. **Don’t** let accent paint large control fills at rest — accent is for branches, bite highlights, and rare hover mixes.

---

## 9. Why B beats a generic AI dark UI

Generic AI dark UI is a **moodboard accident**: indigo wash, glow buttons, glass panels, pill CTAs, Inter everywhere, purple accent “for intelligence.” It signals *tool demo*, not *literary instrument*.

PRESS SLAB wins because:

1. **It has a physical metaphor.** Ink bite and die stamps are culturally native to books; glassmorphism is native to WWDC keynotes.
2. **Hard edges create quiet.** Paradox: zero-radius and double rules *reduce* visual noise by removing ambiguous soft gradients at every control.
3. **Covers stay the only soft objects.** When chrome is severe, cover art and atmosphere carry emotion — which matches Serendipity’s “covers are objects / atmosphere not illustration” principles.
4. **It is recognisably not Direction A.** A will likely refine underline + pill + hush. B deletes that grammar. CD can pick a clear thesis instead of a muddy blend.
5. **It scales across MULTI_DESIGN themes.** A square seal recoloured per theme still reads as the same instrument; a glowing pill fights half the light themes and flatters the worst neon clichés.
6. **375px discipline.** Squares and full-width slabs are thumb-honest; pills waste horizontal rhythm and invite generic mobile-kit looks.
7. **Brand test.** Remove the wordmark and the slab+seal chrome still feels like a private press — not ChatGPT-with-books.

---

## Decision ask (for CD)

Adopt **PRESS SLAB** as default chrome language if the studio wants a competing hard thesis against soft editorial UI. If A wins, borrow only: square focus rings, flatter branches, and less float blur — do not half-pill the dies.

**Status:** PROPOSED — awaiting UI pick (`07-ui-direction-chosen.md`).
