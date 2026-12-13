# 12 — Icons (Serendipity)

**Lane:** Icon Specialist  
**Date:** 2026-12-12  
**Default type context:** Cormorant Garamond (display/body) + Outfit (UI chrome)  
**MULTI-DESIGN note:** Themes may restyle mark colour/weight/font; glyph *roles* stay fixed.

---

## Product inventory (current → needed)

| Role | Where | Current mark | Need |
|---|---|---|---|
| Sound on/off | `SoundToggle` | Word: `Sound` / `Sound on` | Keep word-first; no speaker glyph |
| Submit / plant | `TreeApp` `.serp-typebar__go` | `→` (busy: `…`) | Keep arrow or hairline custom |
| Expand | `TreeView` `.tree-node__plus` | `+` (busy: `…`; done: empty) | Keep typographic plus |
| Close | `BookFloat` `.float-close` | Word: `Close` | Keep word; optional `×` |
| Back | `BookFullscreen` `.fs-back` | `← Back` | Keep arrow + word |

**Ceiling:** ≤5 roles, ≤8 glyphs if a library is forced. Ultra-minimal is the brief.

---

## 1. Survey table

| Library | Stroke character | Default optical weight @16–20px | Licence | React package | Bundle / set size | Editorial fit (Cormorant/Outfit) |
|---|---|---|---|---|---|---|
| **Phosphor** | Geometric; thin / light / regular / bold + fill + duotone | Regular ≈ 1.5px; Thin usable | MIT | `@phosphor-icons/react` | Huge (1k+) | Thin OK; culture invites weight/duotone abuse |
| **Lucide** | Feather-fork; clean geometric stroke | Default `strokeWidth={2}` — heavy vs Outfit 0.65rem UI | ISC | `lucide-react` | Large; tree-shakeable | Too “app” at default; needs 1.25–1.5 + size clamp |
| **Iconoir** | Fashion-adjacent, slightly softer joins | ~1.5; refined | MIT | `iconoir-react` | Large | Best *library* optical match if forced |
| **Radix Icons** | Hairline UI; 15×15 viewBox | ~1.5 on tiny grid — reads light | MIT | `@radix-ui/react-icons` | Small (~300) | Closest stroke to Outfit micro-chrome |
| **Tabler** | Technical / dashboard | Default stroke 2 | MIT | `@tabler/icons-react` | Very large | Misaligned mood; SaaS cadence |
| **Remix Icon** | Line + fill families | Line ≈ 2 | Apache-2.0 | `@remixicon/react` | Very large | Fill variants push product-UI |
| **Feather** | Classic stroke; Lucide successor preferred | Stroke 2 @24 | MIT | `react-feather` (stale) | Small classic set | Dated; use Lucide if this lane |
| **Heroicons** | Tailwind outline/solid | Outline 1.5; solid blobs | MIT | `@heroicons/react` | Medium | Generic SaaS; solid banned for us |
| **NO library** | Typographic / CSS | Matches live font metrics | n/a | none | 0 | **Best default for this product** |
| **Custom SVG (≤5)** | Hand-tuned 1.0–1.25 stroke | Matched to Outfit | Own | local components | Tiny | Only if Unicode fails optically |

**Stroke vs type (optical rule of thumb):**  
Outfit at ~10–11px uppercase tracked UI ≈ hairline. Cormorant display strokes are modulated serifs, not constant. Library icons at stroke 2 / 24px read **heavier and more mechanical** than either face. Prefer marks that inherit font, or SVG stroke **1.0–1.25** on a 16 viewBox.

---

## 2. Recommendation

### Choice: **Typographic / CSS marks — no icon library**

**Justification**

1. **Need set is five.** Shipping Phosphor/Lucide/etc. for `+` `→` `←` is dependency theatre and invites icon creep (search, share, filter, heart…).
2. **The product already speaks in type.** Landing display is Cormorant; chrome is Outfit uppercase tracked labels. Current Sound / Close / ← Back / → / + is one system, not mixed media.
3. **Optical match.** Unicode glyphs from the active UI font share stem weight, contrast, and anti-aliasing with surrounding copy. Constant-width SVG strokes fight Cormorant’s bookish modulation.
4. **MULTI-DESIGN.** Themes can override `--font-ui`, mark colour tokens, or letter-spacing without swapping icon packs. A library locks a geometric dialect across 28 moods.
5. **Zero licence/bundle risk.** No React icon package, no tree-shake anxiety, no duotone/fill variants to police.
6. **CD constraints.** “No clip-art / defaults / generic AI slop” — stock icon sets are the default look of every Next/Tailwind app.

**Fallback if typography fails QA (sound density, or `+` misaligned in a theme font):**  
Hand five custom SVGs (section 4B) — still **no** npm icon package.  
**If CD forces a library:** Iconoir (stroke 1.25) or Radix Icons only; cap at the exact list in §3.

---

## 3. If library (contingency only)

Use **only** if typographic path is vetoed. Prefer **Iconoir** or **Radix Icons**.

### Exact icons (≤8)

| Role | Iconoir | Radix | Notes |
|---|---|---|---|
| Sound on | `SoundHigh` | `SpeakerLoudIcon` | Prefer text; glyph last resort |
| Sound off | `SoundOff` | `SpeakerOffIcon` | |
| Submit | `ArrowRight` | `ArrowRightIcon` | |
| Expand | `Plus` | `PlusIcon` | |
| Close | `Xmark` | `Cross2Icon` | Prefer word “Close” |
| Back | `ArrowLeft` | `ArrowLeftIcon` | Pair with “Back” text optional |
| Busy (optional) | `Minus` or omit | omit | Prefer `…` ellipsis text |
| — | — | — | Do not add more |

### Stroke / size

| Token | Value |
|---|---|
| Stroke | **1.25** (Iconoir/Lucide-style); Radix as shipped |
| Sizes | **12** micro chrome · **14** float/fs controls · **16** typebar go · **20** tree plus hit (icon drawn at 14–16 inside) |
| Cap | Never >20 in product chrome |

### Optical alignment

- Centre in circular hit targets (`serp-typebar__go`, `tree-node__plus`) with `display: grid; place-items: center`.
- Nudge arrows **+0.5px Y** if the set sits high on the cap-height (common with geometric packs).
- Plus: optical centre — vertical bar often needs **-0.5px** vertical adjust vs mathematical centre.
- Align icon baseline with Outfit uppercase labels by wrapping: `inline-flex; align-items: center; gap: 0.4em`.

### Colour tokens

| State | Token |
|---|---|
| Default | `var(--fg-muted)` |
| Hover / pressed accent moments | `var(--fg)` or `var(--accent)` (tree plus / go already use accent) |
| On accent-soft fields | `var(--fg)` |
| Disabled | `opacity: 0.2` + transparent border (match `.tree-node__plus:disabled`) |
| Focus ring | `outline: 1px solid color-mix(in srgb, var(--accent) 65%, transparent); outline-offset: 3px` |

Do **not** invent `--icon-*` unless UI direction introduces them; reuse theme tokens.

---

## 4. Chosen path — typographic / CSS rules (+ optional custom SVG)

### 4A. Unicode & CSS rules (ship this)

| Role | Visible mark | Font | Size | CSS notes |
|---|---|---|---|---|
| Sound | `Sound` / `Sound on` | `var(--font-ui)` | 0.65rem | `letter-spacing: 0.16em; text-transform: uppercase;` — **no glyph** |
| Submit | `→` U+2192 | inherit / Outfit | ~1.05rem in 2.6rem circle | Busy: `…` U+2026; `aria-label="Plant book"` |
| Expand | `+` U+002B | Outfit or system | ~0.95rem in 1.7rem circle | Expanded: empty (control disabled); busy: `…` |
| Close | `Close` | `var(--font-ui)` | 0.65rem | Same tracking as sound; optional densify to `×` U+00D7 only if space-starved |
| Back | `← Back` | `var(--font-ui)` | 0.7rem | `←` U+2190 + word; keep word for clarity |

**Rules**

1. Marks are **text nodes**, not `<img>` / icon components.
2. Colour inherits control colour tokens (`--fg-muted` → `--fg` / `--accent` on hover).
3. Never emoji (`🔊` `▶️` `✖️`). Never ligature icon fonts (Font Awesome, Material Icons).
4. Prefer words for binary chrome (sound, close) — quieter and more editorial than pictograms.
5. Theme overrides: change `--font-ui` / colours only; do not swap in a different arrow alphabet per theme without CD note.
6. `…` for in-flight — not spinners, not loader icons.

**CSS sketch (shared mark utility)**

```css
.serp-mark {
  font-family: var(--font-ui);
  font-weight: 400;
  font-feature-settings: "tnum" 0;
  line-height: 1;
  speak: never; /* decorative when aria-label on control */
}

.serp-mark--arrow {
  font-size: 1.05rem;
  transform: translateY(0.02em); /* optical */
}

.serp-mark--plus {
  font-size: 0.95rem;
  transform: translateY(-0.04em);
}
```

### 4B. Optional custom SVG (only if Unicode fails)

ViewBox `0 0 16 16`, `stroke="currentColor"`, `fill="none"`, `stroke-width="1.15"`, `stroke-linecap="square"` (editorial; avoid round “app” caps), `stroke-linejoin="miter"`.

| Role | Path (16×16) |
|---|---|
| Arrow right | `M3 8h10 M9 4l4 4-4 4` |
| Arrow left | `M13 8H3 M7 4L3 8l4 4` |
| Plus | `M8 3v10 M3 8h10` |
| Close × | `M4 4l8 8 M12 4L4 12` |
| Sound on | `M3 6v4h2.5L10 13V3L5.5 6H3z M12 6.5a3 3 0 010 3` (second path: arc) |
| Sound off | speaker + `M11 5l4 6` slash |

Keep paths in `src/components/ui/marks/*.tsx` as pure components; **do not** add an icon library to `package.json`.

---

## 5. States

| State | Behaviour |
|---|---|
| **Default** | `--fg-muted` (chrome words) or `--fg` (primary actions: go, plus) |
| **Hover** | `--fg` for words; `--accent` + accent border for go/plus (match existing CSS) |
| **Focus-visible** | 1px accent outline, 3px offset; never remove outline without replacement |
| **Active / tap** | Existing motion scale ~0.94–0.98; no fill flash |
| **Disabled** | `opacity: 0.2`, `cursor: default`, plus loses border/background; go disabled when empty query |
| **Busy** | Replace mark with `…`; keep hit target size stable (no layout shift) |
| **Pressed (sound)** | `aria-pressed`; label swaps Sound ↔ Sound on — no colour-only state |

Motion: opacity/colour/border only — no bounce, no neon glow on marks.

---

## 6. DON'Ts

- **No emoji** as UI controls.
- **No filled blobs / solid Heroicons** — reads toy and fights atmospheric canvases.
- **No duotone, neon glow, multi-layer drop shadows** on marks.
- **No icon font packages** (FA, Material, Bootstrap Icons).
- **No large sets “just in case”** — if you need a sixth role, bring it to CD.
- **No per-theme random icon packs** — MULTI-DESIGN restyles tokens/type, not five different metaphor systems.
- **No hamburger, search, share, heart, bookmark** unless product scope expands.
- **No stroke > 1.5** (library contingency) or chunky 24px defaults unscaled.
- **No mixing** word “Close” with an × in the same control.

---

## 7. Implementation sketch (React)

No new dependency. Optional thin wrappers for consistency and a11y:

```tsx
// src/components/ui/marks.tsx
import type { ReactNode } from "react";

type MarkProps = {
  label: string; // always provide accessible name on the control
  children: ReactNode;
  className?: string;
};

/** Decorative mark inside a labelled <button>. */
export function Mark({ children, className }: Omit<MarkProps, "label">) {
  return (
    <span className={className ?? "serp-mark"} aria-hidden="true">
      {children}
    </span>
  );
}

export const Marks = {
  go: "→",
  back: "←",
  plus: "+",
  busy: "…",
  closeWord: "Close",
} as const;
```

**Wiring (keep current structure)**

```tsx
// typebar
<button type="submit" aria-label="Plant book" disabled={busy || !query.trim()}>
  <Mark className="serp-mark serp-mark--arrow">{busy ? Marks.busy : Marks.go}</Mark>
</button>

// tree plus
<button aria-label={`Grow three branches from ${title}`} disabled={expanded || expanding}>
  <Mark className="serp-mark serp-mark--plus">
    {expanding ? Marks.busy : expanded ? null : Marks.plus}
  </Mark>
</button>

// float close — word, not icon
<button type="button" className="float-close" onClick={onClose} aria-label="Close">
  {Marks.closeWord}
</button>

// fullscreen back
<button type="button" className="fs-back" onClick={onBack}>
  <Mark>{Marks.back}</Mark> Back
</button>

// sound — words only
<button aria-pressed={soundOn} aria-label={soundOn ? "Mute ambient sound" : "Enable ambient sound"}>
  {soundOn ? "Sound on" : "Sound"}
</button>
```

**Theme hook:** marks use `currentColor` / inherited colour; atmospheres never paint icons.

**QA checklist**

- [ ] 375px: go circle and plus circle still ≥44px effective hit (padding OK; glyph stays 12–16 optical)
- [ ] Light themes: muted contrast ≥ UI chrome standard (not lost in fog)
- [ ] No layout shift when `→` ↔ `…` or `+` ↔ `…`
- [ ] Screen readers get `aria-label` / pressed state; visible mark `aria-hidden` when redundant

---

## Decision record

| Item | Value |
|---|---|
| **Choice** | **Typographic / CSS marks — no icon library** |
| Contingency library | Iconoir or Radix Icons, ≤6 named icons, stroke 1.25 |
| Contingency custom | 5 local SVGs, stroke 1.15, square caps |
| Specimens needed | Desktop + 375: landing go, tree plus, float close, fs back, sound |
| CD ask | Confirm word-first Sound/Close; reject library unless specimen fails |

**Status:** IMPLEMENTED (slice 19) — typographic words for Sound/Close; local custom SVG hairlines for go / plus / back arrow in `src/components/ui/marks.tsx`. No icon npm package. Hit targets for Back / `+` expanded on ≤480px.
