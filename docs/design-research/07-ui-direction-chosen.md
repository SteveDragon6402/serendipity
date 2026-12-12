# 07 — UI Direction Chosen (Creative Director)

**Date:** 2026-12-12  
**Status:** ADOPTED as studio default + override map — **not** a ship sign-off  
**Briefs:** `05-ui-direction-a.md` (QUIET RULE) · `06-ui-direction-b.md` (PRESS SLAB)  
**Mandate:** Multi-design — chrome may diverge per theme; roles/hit targets stay locked

---

## Decision: **HYBRID** — QUIET RULE default · PRESS SLAB as first-class theme language

Not “A wins.” Not “B wins.” Forcing either grammar onto all 28 worlds would violate the multi-design mandate and fail the SOTD bar on half the gallery.

### Default language — **QUIET RULE**
Applies to: empty state (`celestial` landing) and literary/intimate dark themes until a theme-specific chrome is designed.

| Control | Adopt |
|---|---|
| Sound | Text label, tracked uppercase; opacity/colour hover (not a speaker icon) |
| Type bar | Soft editorial field — hairline / underline grammar OK |
| `→` / `+` | Circular dies (current visual-rework grammar) |
| Float | Soft folio allowed; blur capped (≤12px); never glassmorphism soup |
| Motion | Editorial 0.28–0.45s; no platen bite |

**Why default A:** Landing emptiness and cover primacy are the product’s first SOTD test. Whisper chrome that refuses to compete is correct for constellation hush. Shipped visual-rework already speaks this language — refine, don’t overturn the void.

### Theme language — **PRESS SLAB** (approved, not optional wallpaper)
Mandatory chrome override for severe / daylight / industrial worlds:

| Themes (initial set) | Chrome |
|---|---|
| `brutalist`, `ink-paper`, `machinery`, `mercury` | Full PRESS SLAB — `--radius-chrome: 0`, double rules, opaque float plate, hanko Sound seal, square `→`/`+`, no float blur |
| `tokyo-neon`, `cinema-red`, `midnight-jazz` | QUIET RULE geometry **or** PRESS dies — but **harder contrast**, no soft blur, no neon pill glow |
| Others | QUIET RULE until CD designs a named exception |

Wire via CSS tokens (`--radius-chrome`, `--ctrl-ink`, `--ctrl-border`, `data-theme`) already sketched in `06`. Usability roles never change.

---

## Why not single-winner

| Option | Verdict |
|---|---|
| PRESS SLAB everywhere | **Reject.** Celestial / orchard / candlelit would feel like a fashion e-comm kit on a void — hard dies steal hush. Mock `inspo-ui-b-01` is strong for *press* moods, wrong as universal default. |
| QUIET RULE everywhere | **Reject.** Brutalist + machinery would read as soft SaaS on concrete (default circular pills = AI-product tell). |
| Muddy blend (rounded slabs, half-pills) | **Reject.** B correctly warns: do not half-pill the dies. Per theme, commit to one grammar. |

---

## Rejected ideas (explicit)

1. Icon-pack chrome (Phosphor/Lucide/etc.) — see `12`; typographic marks only.  
2. Frosted glass float as default (`backdrop-filter` soup).  
3. Neon glow focus rings / branch drop-shadow as UI identity.  
4. Changing whisper copy to marketing slogans from B mocks (“DISCOVER BOOKS IN WHISPERS”) — keep product whisper.  
5. Fake 3D cloth book props in float (`inspo-ui-b-03`) — **covers = real publisher art**, never skeuomorphic stand-ins.  
6. Invented buy matrix (Hardcover / Paperback / E-Book slabs) — keep Bookshop / Publisher links; no new commerce IA.  
7. “OPEN FULL SLAB” renaming — keep “Open full page”; do not brand the float as “slab” in UI copy.  
8. Any ORIGIN / BRANCH / theme-name chrome.

---

## Conditions before implementation credit

1. **QUIET RULE must reach token parity with B.** Brief `05` is thinner than `06`. Expand A to the same control-state table before coding — or implement from current CSS + this pick’s constraints.  
2. Light themes must invert ink/paper correctly (no dark-on-dark dies).  
3. 375 hit targets ≥44px invisible padding; visible dies may stay small.  
4. Theme transition: atmosphere may crossfade 700ms; chrome tokens retarget ≤150ms.

---

## Flags raised by this pick

| ID | Note |
|---|---|
| F12 | QUIET RULE brief under-specified vs PRESS SLAB — equalize before build |
| F13 | PRESS SLAB mocks invent commerce IA + skeuomorphic book — do not ship literally |

**CD:** Hybrid adopted for direction. Screens still **NOT APPROVED** until gallery + Phase 3.
