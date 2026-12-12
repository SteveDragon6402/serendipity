# Serendipity — Type & Graphic Design Brief

**Source:** [Type and graphic research](bc-af36b628-375a-5dea-8ad5-7ceb15896376)  
**CD override:** House pairing is **Newsreader + Instrument Sans** (`11-typography.md`), not Cormorant + Outfit. Specs below still apply for scale, cover objecthood, fallback plates, and accent budget — remapped to the adopted faces.

**Screenshots:** `/opt/cursor/artifacts/inspo-type-*.png`

---

## Positioning

Serendipity should feel like a **small literary press front room**, not a discovery app. Covers are objects. Type is the brand. Chrome disappears. The `+` is the only glyph that matters.

---

## 1. Type pairing (as shipped)

| Role | Face | Notes |
|---|---|---|
| **Display / literary** | **Newsreader** | Adopted Optical Codex (`11`) |
| **UI / chrome** | **Instrument Sans** | Quiet grotesk; fades beside the serif |

Theme `displayFont` / `bodyFont` may bias optical flavour — not swap the house pair every mood.

### Spec sheet (weights / sizes / tracking)

Base = **16px**. Prefer `rem`.

| Element | Face | Weight | Size | Tracking | Notes |
|---|---|---|---|---|---|
| Wordmark (chrome) | Display | 500 | 1.2rem | +0.01em | Quiet masthead |
| Wordmark (landing hero) | Display | 500 | `clamp(3.2rem, 9vw, 5.6rem)` | −0.02em | Brand-first |
| Landing input | Display | 400 | `clamp(1.65rem, 4.5vw, 2.35rem)` | −0.015em | Underscore rule |
| Whisper copy | UI | 400 | 0.72rem | +0.08em | Muted |
| Tree title | Display | 500 | 0.95rem | 0 | 2-line clamp |
| Tree author | UI | 400–500 | 0.6rem | +0.06em | Uppercase |
| Float H2 | Display | 500 | `clamp(1.6rem, 3vw, 2.1rem)` | −0.01em | |
| Fullscreen H1 | Display | 500 | `clamp(2.4rem, 5vw, 3.6rem)` | −0.02em | |
| UI chrome | UI | 400–500 | 0.65–0.72rem | +0.12–0.16em | Uppercase |
| `+` mark | UI | 400 | ~0.95rem in 1.7rem hit | 0 | Hairline circle |

**Rule:** Display serif under ~28px → prefer UI face, or bump size/weight.

---

## 2. Spacing scale

Hybrid editorial 4/8: `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64–80 / 96–128`.

Full-bleed tree world. Float ~640px. Fullscreen 2-col editorial (cover | text).

---

## 3. Cover treatment (physical metaphor)

1. Aspect ~2∶3  
2. Hairline edge + contact shadow + ambient drop  
3. Spine edge light (left 3–5px)  
4. Soft-light sheen — never plastic gloss  
5. Tree: slight `rotateY(-2deg)`; hover → 0°  
6. Radius ~1px (paper)  
7. Light themes: deepen shadow; dark themes: no white halos  

---

## 4. Typographic fallback plate

When art fails → elegant plate, never grey box.

1. Stable HSL from title hash; midtone washes + grain  
2. Bottom-weighted type; generous padding  
3. Quiet marks: single letter / initials; hairline; “Press plate” lockup  
4. Title display; author UI uppercase muted  
5. Always keep sheen + edge  
6. Never placeholder icon, “No cover”, grey `#ccc`, emoji  

---

## 5. Colour token architecture

Shared: `--bg` · `--bg-elevated` · `--fg` · `--fg-muted` · `--accent` · `--accent-soft` · `--line` · `--glow` · `--panel` · `--danger`

Each theme must change **≥3 axes**: polarity, temperature, accent role, surface, type bias — not hue-only recolours.

Accent budget: ≤2–3 interactive moments per viewport.

---

## 6. Branch lines

Hairline (~0.85), organic Béziers, accent at ~40% — constellation / root calligraphy, not flowchart connectors.

---

## 7. Iconography

Almost none. `+` is the house mark. Words for Sound / Close / Back. No Lucide garden.

---

## 8. References

Fitzcarraldo, Faber/Albertus, New Directions, Are.na, Paris Review — captures under `/opt/cursor/artifacts/inspo-type-*.png`.

---

## 9. Explicit DON’Ts

No Inter/Roboto as brand; no grey-box covers; no pill cards; no flowchart edges; no icon packs; no purple SaaS / cream+terracotta AI defaults; no accent flood; no hero clutter.
