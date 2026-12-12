# UI Direction A — QUIET RULE

**Role:** General UI Designer A (competing brief)  
**Date:** 2026-12-12  
**Thesis:** Soft editorial instrument — hairline rules, circular dies, whisper chrome. Refines what shipped in the visual rework rather than overturning it.

---

## 1. Language name + thesis

**QUIET RULE** — Serendipity’s controls should almost disappear: one underline for the type bar, circular `→` / `+`, text-only Sound, float as a soft folio with light blur. Mood lives in atmosphere and covers; chrome is a librarian’s pencil, not a press.

## 2. Control anatomy

| Control | Spec |
|---|---|
| Sound | Text label, Outfit tracked uppercase; opacity hover only |
| Type bar | Bottom hairline only; display serif input; circular go |
| `+` | Circular 1.7rem stamp; blur wash; fades when spent |
| Close / Back | Words + optional `←`; no icon pack |
| Buy / Open | Hairline rectangles; ghost secondary |

## 3. States

Default quiet → hover accent border/colour → focus-visible accent rule → disabled ≤22% opacity → loading `…` → error in `--danger` under type bar.

## 4. Material

Stroke-led; radius 999 for round dies; light `backdrop-filter` on float OK; no heavy fills.

## 5. Motion

0.28–0.45s ease-out; soft scale on go/plus ≤1.03; no bite/press.

## 6. References

Fitzcarraldo hush; Miranda Paper empty fields; Are.na quiet chrome; Locomotive restraint (not demo neon).

## 7. Tokens (sketch)

`--control-radius: 999px`; `--control-border: fg 16%`; underline typebar; circular dies.

## 8. DON'Ts

No slabs-as-default; no icon libraries; no system labels; no glassmorphism soup.

## 9. Why it could win

Emptiness + covers as heroes; chrome refuses to compete — SOTD via void, not via UI invention.

## Multi-design note

QUIET RULE is an excellent **default / celestial empty-state** language. It should not force brutalist or machinery themes to stay soft.
