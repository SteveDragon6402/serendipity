# UI Direction A — **Ink Instrument**

**Lane:** General UI Designer A (competing)  
**Product:** Serendipity — UK indie book discovery tree  
**Scope:** Control language + interaction states only. Features frozen. Atmosphere, covers, and branch geometry belong to other lanes; this brief owns how every *control* looks, feels, and behaves on desktop and 375px.  
**Repo skim:** `TreeApp.tsx`, `BookFloat.tsx`, `globals.css` (`serp-*`, `tree-*`, `float-*`, `sound-toggle`), `DESIGN.md`  
**Screenshots:** `/opt/cursor/artifacts/inspo-ui-a-*.png`

---

## 1. Name + thesis

**Ink Instrument**

> Serendipity’s controls are press-room tools — hairline rules, tracked microtype, and two round sorts (`→`, `+`) — so atmosphere can weather and covers can star while chrome stays silent, opaque, and literary.

This is not “minimal SaaS.” It is the control language of a private press catalogue that happens to run in a browser: every button could be stamped with metal type; nothing asks to be noticed before the book does.

---

## 2. Control anatomy

One shared grammar for all chrome. Theme tokens may recolour; anatomy does not morph into pills, icons packs, or glass chips.

### Shared DNA (all controls)

| Trait | Spec |
|---|---|
| Face | Outfit (UI grotesk), never Cormorant on chrome |
| Case | Uppercase + tracking `0.12–0.16em` for labelled chrome; glyphs (`→` `+` `←`) untracked |
| Hit target | ≥ 44×44px on 375; visual size may be smaller if padding makes the hit box |
| Cursor | `pointer` when live; `not-allowed` when disabled; never custom branded |
| Icon packs | Forbidden — only the four sorts: `→` `+` `←` and the word **Sound** |

### Sound toggle

- **Shape:** Ghost text only. No border, no fill, no icon speaker.
- **Label:** `SOUND` when off · `SOUND ON` when on (`aria-pressed`).
- **Placement:** Chrome top-right; optically quieter than the wordmark.
- **On-state cue:** Soft underline 1px in `--accent` at 55% opacity under the word — ink underline, not a chip.
- **Never:** waveform icon, volume slider, pill, toggle switch.

### Type bar (landing)

- **Shape:** Full-width (max ~32rem) flex row; **no box**. Identity = single bottom hairline (`1px`).
- **Input:** Cormorant, large (`clamp(1.65–2.35rem)`), transparent field, no outline.
- **Placeholder:** Muted, ~55% of `--fg-muted`; never instruction-y (“Search books…”). Prefer invitation: `Name a book…`
- **Focus:** Hairline shifts to accent mix (~65%); caret uses `--fg`. No glow, no ring around the whole bar.
- **Error seat:** One line of Outfit microtype below the bar in `--danger` — not a toast, not a banner.

### Submit → (type bar go)

- **Shape:** Perfect circle, **2.6rem**. Stroke only at rest (`1px` fg@16%).
- **Glyph:** `→` centred, ~1.05rem.
- **Role:** The only “round sort” on landing — a metal type punch, not a FAB.
- **Busy:** Glyph replaced in-place by `…` (Outfit, tracked lightly); circle stays; no spinner.
- **Disabled (empty query):** Opacity 0.22; stroke fades; no hover.

### + (expand branch)

- **Shape:** Circle **1.7rem** (desktop) / **1.85rem** (375 hit padding). Stroke `1px` fg@14%.
- **Material:** Opaque wash of `--bg` at ~88% — **no `backdrop-filter`**. (Reject current glass-plus.)
- **Glyph:** `+` Outfit 0.95rem, optical centre.
- **Busy (this node expanding):** `…` replaces `+`; siblings’ pluses go disabled.
- **Exhausted / disabled:** Stroke and fill vanish; opacity 0.2; stays in layout so the constellation doesn’t jump.

### Close (float)

- **Shape:** Ghost text, top-right of float card.
- **Label:** `CLOSE` (tracked). Not `×`. Escape still works.
- **Companion:** Backdrop click = same action; backdrop is atmosphere, not a second labelled control.

### Back (fullscreen)

- **Shape:** Ghost text, top-left.
- **Label:** `←  BACK` — thin space between arrow and word; arrow is the sort, not an SVG.
- **Behaviour:** Restores camera; no confirmation chrome.

### Buy buttons

- **Primary (`Bookshop.org UK`):** Stroke rectangle, radius **2px**, padding `0.55 × 0.85rem`, Outfit uppercase tracked. At rest: transparent fill + `--line` stroke. This is commerce without looking like checkout SaaS.
- **Secondary (`Publisher`):** Ghost — muted fg, same padding, **no fill**, hairline only at 60% of primary stroke opacity (`buy-btn--ghost`).
- **Row:** Flex wrap, gap 0.55rem; never stacked icon+label; never external-link glyph.

### Open full page

- **Shape:** Full-width stroke bar under buy row; radius **2px**; uppercase tracked.
- **Hierarchy:** One step louder than buy — slightly taller padding (`0.85rem`), but still stroke-first. On hover it may take a soft `--accent-soft` wash; it does **not** become a solid CTA brick unless the theme’s light paper mood requires ink fill (see material overrides).
- **Copy:** Exact: `OPEN FULL PAGE`.

### Wordmark / chrome mark (related, not a “button system”)

- Landing hero: Cormorant display — brand first.
- Tree chrome mark: ghost Cormorant 1.2rem; opacity 0.88 → 1 on hover; resets to landing. Not a logo mark-in-box.

---

## 3. States

Universal state machine. Implement once; theme tokens only recolour.

| State | Visual | Motion | A11y |
|---|---|---|---|
| **Default** | Stroke or ghost per anatomy; muted where secondary | None | Visible label / `aria-*` |
| **Hover** | Stroke → `--accent`; text → `--accent` or `--fg`; **no scale > 1.02**, no shadow lift on chrome | 180–280ms `--ease` colour/border | Cursor pointer |
| **Focus-visible** | **1px inset** accent ring *or* 2px underline for pure-text controls. Never outer glow halo, never browser default blue | Instant appear | `:focus-visible` only — mouse click must not leave a sticky ring |
| **Active / pressed** | Brief opacity 0.72 or scale **0.985** (press into paper) | ≤120ms | — |
| **Disabled** | Opacity 0.2–0.22; stroke may dissolve; `cursor: not-allowed` / `default` for exhausted + | No hover styles | `disabled` + `aria-disabled` |
| **Loading / busy** | Glyph → `…` (same slot, same metrics). Type bar go & node + only. Optional: hairline breath (opacity 0.35↔0.7) on the active control’s stroke | 900ms pulse if motion OK | `aria-busy="true"` on control or form |
| **Empty** | Landing void: wordmark + whisper + type bar. No empty-state illustration, no “plant your first book” card | Soft enter (product motion lane) | Focus lands in input |
| **Error** | Outfit 0.8rem `--danger` under type bar / fixed bottom-left on tree. One sentence. No icon, no alert box, no shake | Fade 200ms | `role="alert"` |

### State don’t-mix rules

- Hover never invents fill on a ghost control (Sound, Close, Back).
- Busy never shows a circular spinner — ellipsis is the literary busy mark.
- Error never hijacks the type-bar hairline colour (hairline stays accent-capable; error lives below).

---

## 4. Material

### Stroke vs fill vs ghost

| Material | Use | Examples |
|---|---|---|
| **Ghost** | Navigation / ambient toggles | Sound, Close, Back, chrome mark |
| **Stroke** | Primary actions that must read as tools | `→`, `+`, buy primary, Open full page |
| **Fill** | Rare. Only when a light theme (`ink-paper`, `brutalist`, `arctic-ice`) needs ink-on-paper authority for **one** primary per surface | Optional Open full page solid on paper themes |
| **Soft wash** | Hover only (`--accent-soft`), never as resting fill for chrome | Open full page hover |

### Radius rules

| Element | Radius |
|---|---|
| Round sorts (`→`, `+`) | `999px` (true circle) |
| Buy / Open / any rectangular control | **2px** max (letterpress square with a whisper of ink bleed) |
| Float card | **0** (or 1px). Sharp French-flap edge — not a iOS sheet |
| Covers | **1px** (owned by graphic lane; UI does not round them further) |
| Never | `rounded-full` pills for labelled buttons; 12–16px “friendly” cards |

### Blur yes / no

| Surface | Blur? |
|---|---|
| Float **backdrop** | Yes — light (`~6–10px`), atmospheric scrim only |
| Float **card** | Prefer **opaque / near-opaque** `--panel` or bg mix ≥78% **without** heavy frosted glass. If a theme insists on depth, max `blur(12px)` and always a solid fallback for `prefers-reduced-transparency` |
| `+` button | **No** — opaque bg wash |
| Sound / Back / Close / buy / → | **No** |
| Tree world | No blur chrome |

**Thesis line:** Atmosphere may fog; tools stay sharp.

### Elevation

- Chrome: no drop shadows.
- Float card: one soft contact shadow (`0 28px 80px` black@0.45) — object lift, not neon stack.
- Buy/Open: zero shadow.

---

## 5. Motion for controls only

(Product/atmosphere motion stays with the motion lane. This is chrome feedback.)

| Control event | Spec |
|---|---|
| Colour / border hover | 220–280ms `cubic-bezier(0.22, 1, 0.36, 1)` |
| Press | scale 0.985 @ 100ms ease-out; release spring soft |
| Busy ellipsis | Optional opacity pulse 0.45↔1 over 900ms linear; freeze if `prefers-reduced-motion` |
| Focus ring | Appear instantly; dismiss on blur instantly |
| Open full page hover | `y: -1` max (already in `BookFloat`) — one pixel of paper lift, not bounce |
| Sound on | Underline fades in 180ms |
| Theme change | Controls **recolour with tokens** (≤180ms); they do **not** restyle anatomy mid-session |

**Forbidden control motion:** ripple, shimmer, gradient slide, bounce, magnetic cursor on buttons, confetti on plant.

---

## 6. References (4–6) with URLs

Screenshots saved under `/opt/cursor/artifacts/inspo-ui-a-*.png`.

| # | Reference | Steal for controls | URL | Artifact |
|---|---|---|---|---|
| 1 | **Fitzcarraldo Editions** | Courage of near-invisible chrome; serif brand + quiet utilitarian links; democracy of objects over UI | https://fitzcarraldoeditions.com | `inspo-ui-a-01-fitzcarraldo.png` |
| 2 | **NYRB** | Series discipline; small tracked labels; commerce without carnival buttons | https://www.nyrb.com | `inspo-ui-a-02-nyrb.png`, `inspo-ui-a-06-nyrb.png` |
| 3 | **Active Theory** (atmosphere vs chrome split) | How loud fields can be while UI stays thin — proof that chrome should not compete with weather | https://activetheory.net | `inspo-ui-a-03-active-theory.png` |
| 4 | **Obys Design Books** | Book-object primacy; reduce chrome when content is the interface | https://library.obys.agency / https://www.awwwards.com/obys-design-books.html | `inspo-ui-a-04-obys.png` |
| 5 | **Are.na** | Hairline tools, ghost text nav, tiny radius rectangles, stroke/fill honesty, no glass soup | https://www.are.na | `inspo-ui-a-05-arena.png` |
| 6 | **Charco Press** | UK indie press restraint — quiet buy paths, covers as heroes | https://charcopress.com | `inspo-ui-a-07-charco.png` |

**Steal summary:** publishing hush (1, 2, 6) + tool honesty (5) + book-object sites (4) + permission for loud atmosphere / quiet chrome (3).

---

## 7. Mock CSS tokens / pseudocode

```css
/* ===== Ink Instrument — control tokens ===== */
:root {
  /* inherited theme tokens: --bg --fg --fg-muted --accent --accent-soft --line --panel --danger --ease */

  --ui-track: 0.14em;
  --ui-size: 0.65rem;          /* Sound / Close / Back */
  --ui-size-buy: 0.68rem;
  --ui-size-cta: 0.7rem;
  --ui-radius-rect: 2px;
  --ui-radius-sort: 999px;
  --ui-stroke: color-mix(in srgb, var(--fg) 16%, transparent);
  --ui-stroke-hover: var(--accent);
  --ui-disabled-o: 0.22;
  --ui-press-scale: 0.985;
  --ui-focus: var(--accent);
  --ui-dur: 0.26s;
}

/* —— Sound (ghost + ink underline when on) —— */
.sound-toggle {
  border: 0;
  background: transparent;
  color: var(--fg-muted);
  font-family: var(--font-ui);
  font-size: var(--ui-size);
  letter-spacing: var(--ui-track);
  text-transform: uppercase;
  padding: 0.4rem 0;
  box-shadow: inset 0 -1px 0 transparent;
  transition: color var(--ui-dur) var(--ease), box-shadow var(--ui-dur) var(--ease);
}
.sound-toggle:hover { color: var(--fg); }
.sound-toggle:focus-visible {
  outline: none;
  box-shadow: inset 0 -1px 0 var(--ui-focus);
}
.sound-toggle[aria-pressed="true"] {
  color: var(--fg);
  box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--accent) 55%, transparent);
}

/* —— Type bar —— */
.serp-typebar {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  width: min(32rem, 100%);
  padding-bottom: 0.95rem;
  border-bottom: 1px solid color-mix(in srgb, var(--fg) 18%, transparent);
  transition: border-color 0.35s var(--ease);
}
.serp-typebar:focus-within {
  border-bottom-color: color-mix(in srgb, var(--accent) 65%, transparent);
}
.serp-typebar input {
  flex: 1;
  border: 0;
  background: transparent;
  outline: none;
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 4.5vw, 2.35rem);
  color: var(--fg);
}

/* —— Round sort: → —— */
.serp-typebar__go {
  width: 2.6rem;
  height: 2.6rem;
  border-radius: var(--ui-radius-sort);
  border: 1px solid var(--ui-stroke);
  background: transparent; /* never blur */
  color: var(--fg);
  font-size: 1.05rem;
  transition: border-color var(--ui-dur) var(--ease), color var(--ui-dur) var(--ease),
    opacity var(--ui-dur) var(--ease), transform 0.1s ease-out;
}
.serp-typebar__go:hover:not(:disabled) {
  border-color: var(--ui-stroke-hover);
  color: var(--accent);
}
.serp-typebar__go:active:not(:disabled) {
  transform: scale(var(--ui-press-scale));
}
.serp-typebar__go:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--ui-focus);
}
.serp-typebar__go:disabled { opacity: var(--ui-disabled-o); cursor: not-allowed; }
.serp-typebar__go[aria-busy="true"]::after { content: none; }
/* busy: swap children to "…" in React — keep metrics identical */

/* —— Round sort: + (opaque, no glass) —— */
.tree-node__plus {
  width: 1.7rem;
  height: 1.7rem;
  border-radius: var(--ui-radius-sort);
  border: 1px solid color-mix(in srgb, var(--fg) 14%, transparent);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: none; /* Ink Instrument veto */
  color: var(--fg);
  font-family: var(--font-ui);
  font-size: 0.95rem;
  transition: border-color var(--ui-dur) var(--ease), color var(--ui-dur) var(--ease),
    opacity var(--ui-dur) var(--ease), transform 0.1s ease-out;
}
.tree-node__plus:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}
.tree-node__plus:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--ui-focus);
}
.tree-node__plus:disabled {
  opacity: 0.2;
  border-color: transparent;
  background: transparent;
}

/* —— Ghost: Close / Back —— */
.float-close,
.fs-back {
  border: 0;
  background: transparent;
  font-family: var(--font-ui);
  font-size: var(--ui-size);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--fg-muted);
  padding: 0.35rem 0;
  transition: color var(--ui-dur) var(--ease);
}
.float-close:hover,
.fs-back:hover { color: var(--fg); }
.float-close:focus-visible,
.fs-back:focus-visible {
  outline: none;
  box-shadow: inset 0 -1px 0 var(--ui-focus);
}

/* —— Buy + Open (stroke rectangles) —— */
.buy-btn,
.float-expand {
  font-family: var(--font-ui);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  border: 1px solid var(--line);
  border-radius: var(--ui-radius-rect);
  background: transparent;
  color: var(--fg);
  transition: border-color var(--ui-dur) var(--ease), background var(--ui-dur) var(--ease),
    color var(--ui-dur) var(--ease), transform 0.1s ease-out;
}
.buy-btn {
  font-size: var(--ui-size-buy);
  padding: 0.55rem 0.85rem;
}
.buy-btn--ghost {
  color: var(--fg-muted);
  border-color: color-mix(in srgb, var(--line) 60%, transparent);
}
.buy-btn:hover,
.float-expand:hover {
  border-color: var(--accent);
}
.float-expand {
  width: 100%;
  font-size: var(--ui-size-cta);
  letter-spacing: 0.14em;
  padding: 0.85rem;
}
.float-expand:hover {
  background: var(--accent-soft);
}
.float-expand:focus-visible,
.buy-btn:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--ui-focus);
}
.float-expand:active {
  transform: scale(var(--ui-press-scale));
}

/* —— Error —— */
.serp-landing__error,
.tree-error {
  color: var(--danger);
  font-family: var(--font-ui);
  font-size: 0.8rem;
  letter-spacing: 0.02em;
}
```

### React busy pattern (pseudocode)

```tsx
<button
  className="serp-typebar__go"
  disabled={!query.trim() || busy}
  aria-busy={busy || undefined}
  aria-label={busy ? "Planting" : "Plant book"}
>
  {busy ? "…" : "→"}
</button>
```

### Theme override hook (MULTI-DESIGN)

Themes may override **colour + optional fill** via data attribute, never radius or blur-on-chrome:

```css
[data-theme="ink-paper"] .float-expand {
  background: var(--fg);
  color: var(--bg);
  border-color: var(--fg);
}
[data-theme="ink-paper"] .float-expand:hover {
  background: color-mix(in srgb, var(--fg) 88%, var(--accent));
}
```

---

## 8. Explicit DON'Ts

1. **No system labels** — no ORIGIN, BRANCH A/B/C, theme names, radial ranks, vibe chips.
2. **No glass on tools** — no `backdrop-filter` on `+`, buy, →, Sound, Close, Back.
3. **No pill CTAs** — labelled buttons are 2px-radius rectangles, never `rounded-full`.
4. **No icon packs / × / 🔊 / external-link SVGs** — sorts and words only.
5. **No spinner** — busy is `…` in the glyph slot.
6. **No focus glow / neon ring stacks** — inset 1px or underline only.
7. **No cards in the hero**; float is the sole interaction panel — and it stays sharp-edged, not a soft sheet.
8. **No Inter / system-ui as primary UI face**; Outfit only for chrome.
9. **No purple-on-white control kits**, terracotta-cream default chrome, or shadcn/MUI silhouettes.
10. **No hover scale balloons**, magnetic buttons, or shadow stacking to fake craft.
11. **No second primary** on a surface — if Open full page is loud, buy stays stroke; don’t fill both.
12. **No per-theme anatomy forks** that break recognition of `→` / `+` / Back — recolour yes, reshape no (unless CD grants a theme exception in writing).

---

## 9. Why this wins an award (vs a safe tech demo)

A safe tech demo puts frosted pills, a spinner, and “ORIGIN” badges on a WebGL field and calls it product. **Ink Instrument** refuses that bargain.

It wins because:

1. **Editorial courage.** Controls look like they belong in a Fitzcarraldo colophon or an Are.na toolstrip — not in a YC dashboard. Jurors feel *publishing*, not *prototype*.
2. **Hierarchy by subtraction.** Round sorts (`→`, `+`) are the only circles in the UI; everything else is quiet rectangle or ghost text. That single rule creates instant recognisability across 28 atmospheres.
3. **Atmosphere gets the poetry; chrome gets the grammar.** By banning glass-on-tools, weather can be maximal while interaction stays legible at 375px — the Awwwards sweet spot of “loud craft, calm use.”
4. **States are literary.** Busy as ellipsis, error as one red sentence, focus as an ink underline — details a design director notices and a user simply trusts.
5. **It scales to MULTI-DESIGN.** Anatomy is locked; ink colour follows the book’s weather. That is how you get twenty-eight awardable moods without twenty-eight inconsistent button systems.

**Pitch line for CD pick:** *If Direction B softens the tools into glass, Direction A keeps the press inked — and Serendipity stays a literary instrument instead of a recommendation UI with nicer fog.*

---

## Implementation notes (for handoff, not scope creep)

- Strip `backdrop-filter` from `.tree-node__plus`; raise bg mix to ~88% opaque.
- Soften float card blur; ensure solid fallback.
- Unify focus-visible to inset/underline pattern across Sound, Close, Back, →, +, buy, Open.
- Busy: replace glyphs with `…` in `TreeApp` / expand handlers; set `aria-busy`.
- Sound on: add inset underline via `[aria-pressed="true"]`.
- Radius: set buy / expand to `2px`; keep circles for sorts only.
- Verify 375: type bar go still ≥44px hit via padding; plus hit area padded invisibly.

---

## Sign-off ask

Creative Director: adopt **Ink Instrument** as default control language (Direction A), allow theme colour/fill overrides per §7, veto any chrome that reintroduces glass pills or system labels.
