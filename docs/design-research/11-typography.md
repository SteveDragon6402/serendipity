# 11 — Typography Systems Brief

**Role:** Typography Specialist · Serendipity  
**Date:** 2026-12-12  
**Status:** CHOSEN (CD process retired — living ownership: design brief 09 + typography.ts)  

**Specimen:** `/atelier/type` (open-licence faces only via `next/font/google`)

---

## Verdict (read first)

**Chosen pairing: Newsreader (display + literary body) + Instrument Sans (UI).**

Cormorant Garamond remains a strong *display* face but fails as a body/tree-title workhorse on dark atmospheres (hairline collapse). Outfit is too soft and “product UI” for a literary instrument. Newsreader brings a real optical-size axis; Instrument Sans is a quiet neo-grotesk that disappears next to the serif — Fitzcarraldo courage without costume Garamond.

Default rule (aligned with DESIGN.md §4, refined for MULTI-DESIGN): **same pairing across themes; colour tokens carry mood.** Optional optical/weight shifts are documented in §5 for three light/severe themes only.

---

## 1. Survey table

Sources surveyed for *direction* and *usable* faces. Commercial foundries appear as direction references only — they are **not** cleared for Next.js production without purchase.

| Face | Foundry / source | Licence | Why relevant |
|---|---|---|---|
| **Cormorant Garamond** | Christian Thalmann · Google Fonts | SIL OFL 1.1 | Current display. High-contrast Garamond; Fitzcarraldo-adjacent courage. Fragile hairlines &lt; ~18px. |
| **EB Garamond** | Georg Duffner / Octavio Pardo · GF | OFL | Classic book Garamond; more robust than Cormorant at text sizes; less “web editorial” drama. |
| **Fraunces** | Undercase Type · GF | OFL | Soft optical serif with wonk; warmth and press character. Risk: too characterful for chrome-adjacent titles. |
| **Newsreader** | Production Type · GF | OFL | Editorial optical-size family (`opsz`). Built for screen reading + display. Best open substitute for Klim/Commercial Type optical logic. |
| **Literata** | TypeTogether · GF | OFL | Designed for long digital reading (Google Play Books DNA). Excellent body; quieter display. |
| **Instrument Serif** | Instrument / Rodrigo Fuenzalida · GF | OFL | Contemporary editorial italic-friendly display. Soft, stylish; less “private press” severity. |
| **Libre Baskerville** | Impallari · GF | OFL | Transitional book face. Readable; slightly academic / blog-default risk. |
| **Source Serif 4** | Adobe · GF | OFL | Serious optical sizes; institutional clarity. Pairs with Source Sans 3. Slightly “Adobe document” if overused. |
| **Outfit** | Rodrigo Fuenzalida · GF | OFL | Current UI. Rounded geometric; friendly startup tone fights literary hush. |
| **Instrument Sans** | Fuenzalida / Egstad · GF | OFL | Quiet neo-grotesk; designed to sit under Instrument Serif. Strong UI chrome candidate. |
| **Source Sans 3** | Adobe · GF | OFL | Reliable UI; slightly bureaucratic next to literary display. |
| **DM Sans** | Colophon · GF | OFL | Clean geometric UI; competent but common in SaaS. |
| **General Sans** | Indian Type Foundry · Fontshare | Fontshare Free Licence (commercial OK; **self-host**, not `next/font/google`) | Excellent quiet grotesk; would need `localFont` + licence file in repo. |
| **Satoshi** | ITF · Fontshare | Fontshare Free | Soft geometric; fashionable — risk of “Fontshare default 2023–25”. |
| **Switzer** | ITF · Fontshare | Fontshare Free | Neutral Swiss-ish UI; strong if self-hosted. |
| **Cabinet Grotesk** | ITF · Fontshare | Fontshare Free | Display grotesk energy; too loud for Serendipity chrome. |
| **Author** | ITF · Fontshare | Fontshare Free | Editorial sans with soft terminals; possible whisper face. |
| **Picture** | ITF · Fontshare | Fontshare Free | Display; not for UI. |
| **Velvetyne** open faces (e.g. Avara, CirrusCumulus) | Velvetyne | Mostly OFL / open | Experimental texture. Direction for *one* theme accent only — never product chrome. |
| **Collletttivo** open releases | Collletttivo | Open / project licences | Italian open-type culture; same caveat — specimens & mood, not default UI. |
| **Use & Modify** catalogue | Use & Modify | Open (varies) | Good hunting ground; vet each face’s licence text before shipping. |
| **Tiempos / National** | Klim Type Foundry | Commercial | **Direction only.** Optical text/display discipline; newspaper literary calm. |
| **Publico / Graphik** | Commercial Type | Commercial | **Direction only.** Editorial serif + quiet grotesk pairing model. |
| **Whitney / Retina** | Frere-Jones Type | Commercial | **Direction only.** Signage clarity + reading economy. |

### Clearance summary for Next.js production

| Path | Clearance |
|---|---|
| Google Fonts via `next/font/google` (OFL) | **Cleared** — embed/bundle OK; do not sell fonts alone; keep OFL metadata. |
| Fontshare via `next/font/local` | **Usable after self-host** — free commercial use under Fontshare terms; commit licence notice; not available on Google CDN API. |
| Klim / Commercial Type / Frere-Jones | **Not cleared** — purchase required; direction references only. |
| Velvetyne / Collletttivo / U&M | **Case-by-case** — prefer OFL; avoid for default pairing unless CD wants a theme-specific accent. |

---

## 2. Three pairing systems

### System A — “Indigo Press” (refined current)

| Role | Face |
|---|---|
| Display + literary body | **Cormorant Garamond** |
| UI chrome | **Instrument Sans** |

**Weights:** Cormorant 400 / 500 / 600 (+ italic 400 for quotes). Instrument Sans 400 / 500 / 600.  
**Optical sizes:** Cormorant has no true `opsz`. Treat ≥2.4rem as display; avoid Cormorant below 0.95rem for author lines — push those to UI sans.  
**Use cases:** Landing wordmark, type bar, float H2, fullscreen H1, chrome mark, tree title (at ≥0.95rem only). UI: whisper, Sound, tree author, buttons, metadata.  
**Risks:** Hairline fragility on `celestial` / `deep-well` / dark grain; Outfit→Instrument Sans is an upgrade, but the serif problem remains. Feels closest to today’s product (lowest migration shock).  
**Licence:** Both OFL · `next/font/google` · production-cleared.

---

### System B — “Optical Codex” ★ CHOSEN

| Role | Face |
|---|---|
| Display + literary body | **Newsreader** (`opsz` axis) |
| UI chrome | **Instrument Sans** |

**Weights:** Newsreader 400 / 500 / 600 (+ italic 400). Instrument Sans 400 / 500 / 600.  
**Optical sizes:**  
- Display roles → `font-optical-sizing: auto` or explicit high `opsz` (~72–144)  
- Tree titles / chrome mark → mid opsz (~24–36)  
- Any long literary prose in fullscreen → text opsz (~14–18)  
**Use cases:** Same role map as DESIGN.md §4. Newsreader carries wordmark → H1 → body; Instrument Sans carries whisper, Sound, authors, chrome.  
**Risks:** Slightly less “Garamond costume” than Cormorant — some art directors may miss the high-contrast drama. Mitigate with weight 500 and tighter tracking on the wordmark. Newsreader variable file is larger than static Cormorant — subset via `next/font` keeps this acceptable.  
**Licence:** Both OFL · `next/font/google` · production-cleared.  
**Why it wins:** Closest open analogue to Klim/Commercial Type optical discipline; solves Cormorant’s small-size failure; Instrument Sans removes Outfit’s soft-startup tone; still literary, hush, British-press adjacent.

---

### System C — “Matched Instrument”

| Role | Face |
|---|---|
| Display (+ optional italic body) | **Instrument Serif** |
| UI chrome | **Instrument Sans** |

**Weights:** Serif 400 (roman + italic). Sans 400 / 500 / 600. Limited serif weight range — hierarchy leans on size/italic, not weight.  
**Optical sizes:** No opsz axis. Large display + italic for float quotes works; weak for multi-weight tree titles.  
**Use cases:** Soft contemporary editorial sites; beautiful wordmark; less severe private-press.  
**Risks:** Too fashion-forward / “2024 portfolio”; less Faber/Fitzcarraldo severity; serif weight ladder too short for chrome mark vs H1 contrast.  
**Licence:** Both OFL · `next/font/google` · production-cleared.  
**Reserve for:** Possible future *theme accent* (e.g. `orchard-dusk`, `paper-lantern`) if CD wants per-theme display swap — not default.

---

### Rejected near-misses (logged)

- **Fraunces + Author (Fontshare):** charming; Author needs self-host; Fraunces wonk fights severe themes (`brutalist`, `machinery`).  
- **Source Serif 4 + Source Sans 3:** technically excellent; reads as Adobe/gov document, not indie press.  
- **Literata + Switzer:** superb reading; Literata display lacks constellation courage.  
- **Cormorant + Outfit (status quo):** Outfit fails the anti-keyword test (“system-friendly”); keep only until migration.

---

## 3. Specimen plan

### Route

`/atelier/type` — design tool only (not linked from product). Loads Systems A/B/C via `next/font/google`. Highlights **B** as chosen.

### CSS classes (specimen)

| Class | Role string to render |
|---|---|
| `.typo-wordmark` | `Serendipity` |
| `.typo-whisper` | `Name any book. Three indie companions, grown by feel.` |
| `.typo-typebar` | `Normal People` (as input facsimile) |
| `.typo-chrome-mark` | `Serendipity` |
| `.typo-tree-title` | `Flights` |
| `.typo-tree-author` | `OLGA TOKARCZUK` |
| `.typo-float-h2` | `The Lonely City` |
| `.typo-fullscreen-h1` | `A Ghost in the Throat` |
| `.typo-ui-sound` | `SOUND` |
| `.typo-ui-plus` | `+` |
| `.typo-quote` | `I am writing into the dark.` (italic literary sample) |

### Exact specimen copy (en-GB)

```
Wordmark:     Serendipity
Whisper:      Name any book. Three indie companions, grown by feel.
Type bar:     Normal People
Chrome mark:  Serendipity
Tree title:   Flights
Tree author:  Olga Tokarczuk
Float H2:     The Lonely City
Fullscreen:   A Ghost in the Throat
UI Sound:     Sound
Plus:         +
Body sample:  Chance appears as restrained cursor fields and atmospheres
              that behave like weather, not wallpaper.
```

### Screenshot artifacts

Capture to `/opt/cursor/artifacts/`:

- `inspo-typo-01-survey-strip.png` — three systems side by side (wordmark row)
- `inspo-typo-02-chosen-roles.png` — System B full role ladder
- `inspo-typo-03-dark-vs-light.png` — celestial vs ink-paper token colour on same pairing

---

## 4. Chosen system — full type scale

**Pairing:** Newsreader + Instrument Sans  
**CSS variables (target):**

```css
--font-display: var(--font-newsreader), "Iowan Old Style", Georgia, serif;
--font-body:    var(--font-newsreader), Georgia, serif;
--font-ui:      var(--font-instrument), "Avenir Next", system-ui, sans-serif;
```

Apply `font-optical-sizing: auto` on all Newsreader roles.

| Role | Face | Size | Weight | Tracking | Leading | Notes |
|---|---|---|---|---|---|---|
| Landing wordmark | Newsreader | `clamp(3.2rem, 9vw, 5.6rem)` | 500 | −0.02em | 0.95 | High opsz; brand-first |
| Landing whisper | Instrument Sans | 0.72rem | 400 | 0.08em | 1.6 | Sentence case (not all-caps walls) |
| Type bar input | Newsreader | `clamp(1.65rem, 4.5vw, 2.35rem)` | 400 | −0.015em | 1.2 | Caret inherits accent |
| Chrome mark | Newsreader | 1.2rem | 500 | 0.01em | 1 | Quiet return-home |
| Tree title | Newsreader | 0.95rem | 500 | 0 | 1.25 | Mid opsz — critical upgrade vs Cormorant |
| Tree author | Instrument Sans | 0.6rem | 400 | 0.06em | 1.3 | Uppercase |
| Float H2 | Newsreader | `clamp(1.6rem, 3vw, 2.1rem)` | 500 | 0 | 1.15 | |
| Fullscreen H1 | Newsreader | `clamp(2.4rem, 5vw, 3.6rem)` | 500 | −0.01em | 1.08 | |
| Fullscreen body | Newsreader | 1.12rem | 400 | 0.005em | 1.65 | Text opsz; max ~38–42rem measure |
| Float excerpt italic | Newsreader italic | 1.02rem | 400 | 0 | 1.55 | |
| UI chrome / Sound | Instrument Sans | 0.65rem | 400 | 0.16em | 1 | Uppercase |
| + mark | Instrument Sans | 0.95rem | 400 | 0 | 1 | |
| Buy / open links | Instrument Sans | 0.7–0.78rem | 500 | 0.04em | 1.3 | |
| Fallback cover title | Newsreader | ~0.95rem | 500 | 0 | 1.2 | Typographic plates |
| Fallback press micro | Instrument Sans | 0.42–0.5rem | 400 | 0.12em | 1 | “Serendipity” |

### Mobile (≤480px) deltas

| Role | Adjust |
|---|---|
| Wordmark | `clamp(2.8rem, 14vw, 4rem)` |
| Type bar | `clamp(1.45rem, 7.5vw, 1.95rem)` |
| Fullscreen H1 | tighten measure; keep weight 500 |

---

## 5. Theme adaptation

**Default (25 of 28 themes):** same pairing, same weights. Only `--fg` / `--fg-muted` / `--accent` change.

**Allowed optical/weight overrides** (MULTI-DESIGN, intentional — document in theme spec if used):

| Theme | Shift | Why |
|---|---|---|
| `ink-paper` | Newsreader wordmark → weight **600**; slightly looser tracking (−0.01em) | Letterpress severity on cream |
| `brutalist` | Instrument Sans chrome → weight **500**; Newsreader H1 tracking **0** | Hard daylight; less elegance, more slab presence |
| `machinery` | UI tracking +0.02em on Sound/labels | Measured industrial pulse |
| All others | **No** face/weight change | Atmosphere + colour only |

**Forbidden:** swapping to Inter/Roboto; loading a third family per theme; per-theme Fontshare downloads without CD licence review.

Theme-specific *accent* display (e.g. Instrument Serif on `orchard-dusk`) is a Phase-later option — not part of this default ship.

---

## 6. Migration notes (Cormorant + Outfit → Newsreader + Instrument Sans)

### Status

**Applied in product** as of this brief: `layout.tsx`, `globals.css` `:root` stacks, `DESIGN.md` §4, and `ThemeProvider` multi-design role remaps already point at Newsreader + Instrument Sans. Specimen at `/atelier/type` retains Systems A/C for CD comparison.

### Code touchpoints (checklist)

1. `src/app/layout.tsx` — ✅ `Newsreader` + `Instrument_Sans`; variables `--font-newsreader` / `--font-instrument-sans`.
2. `src/app/globals.css` — ✅ `:root` fallbacks; ✅ `font-optical-sizing: auto` on `body`.
3. `src/components/themes/ThemeProvider.tsx` — ✅ remaps `--font-display` / `--font-body` / `--font-ui` per theme role tokens.
4. `DESIGN.md` §4 — ✅ chosen pairing table.
5. Cover fallback plates (`BookCover.tsx`) — inherit `--font-display` / `--font-ui` (no hard-coded family names).
6. Atelier `/atelier` wordmark — inherits product tokens; `/atelier/type` loads A/B/C for critique.

### Visual QA checklist

- [ ] Landing wordmark still brand-first on `celestial`
- [ ] Tree titles legible on dark grain (`fog-moor`, `deep-well`)
- [ ] Light themes (`ink-paper`, `arctic-ice`, `brutalist`) — contrast OK, no muddy Newsreader
- [ ] Sound / uppercase chrome not colliding with serif
- [ ] Fullscreen body comfortable at 1.12rem / 1.65 leading
- [ ] `prefers-reduced-motion` unaffected (type-only change)
- [ ] 375px wordmark + type bar clamps

### Roll-back

Keep System A (Cormorant + Instrument Sans) as one-commit rollback if CD rejects Newsreader’s quieter display drama. Outfit should **not** return.

### Bundle note

`next/font` subsets Latin automatically. Prefer variable Newsreader with `axes: ["opsz"]` if the Next version supports it; otherwise load weights 400/500/600 + italic and rely on browser `font-optical-sizing`.

---

## 7. Recommendation to Creative Director

| Question | Answer |
|---|---|
| Adopt System B as default? | **Yes** |
| Keep Cormorant anywhere? | No — retire from product; may remain in specimen archive |
| Per-theme type faces now? | No — only the three weight/tracking overrides in §5 |
| Fontshare self-host now? | No — revisit General Sans / Switzer only if Instrument Sans fails critique |
| Commercial foundry purchase? | Not required for v1; Klim/Commercial Type remain north-star references |

**Specimen for sign-off:** `/atelier/type`  
**This brief:** `docs/design-research/11-typography.md`
