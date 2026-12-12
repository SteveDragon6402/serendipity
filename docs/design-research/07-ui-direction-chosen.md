# UI direction — Creative Director pick

**Date:** 2026-12-12  
**Mandate:** Multi-design (themes need not share chrome)

## Competing briefs
- **A — QUIET RULE** (`05-ui-direction-a.md`): soft underline, circular dies, whisper chrome  
- **B — PRESS SLAB** (`06-ui-direction-b.md`): zero-radius letterpress plates, double rules, hanko sound seal  

## Decision: **HYBRID DEFAULT + THEME WORLDS** (not a single winner forced everywhere)

### Default language (empty state + most literary dark themes)
Adopt **QUIET RULE** as the product default: centred type bar with hairline, circular `→`/`+`, text Sound. It protects void and lets covers win — correct for celestial landing and intimate themes.

### Theme overrides (PRESS SLAB and kin)
**PRESS SLAB is approved as a first-class theme language**, not rejected. Wire via tokens already begun (`--control-radius`, `--control-border`, `data-theme`):

| Themes (initial set) | Chrome language |
|---|---|
| `brutalist`, `ink-paper`, `machinery`, `mercury` | PRESS SLAB — radius 0, hard rules, opaque float plate |
| `tokyo-neon`, `cinema-red`, `midnight-jazz` | QUIET RULE geometry + harder contrast / no soft blur |
| All others (until designed) | QUIET RULE default |

### Rejected
- Forcing PRESS SLAB on every theme (destroys soft literary worlds)  
- Forcing QUIET RULE on brutalist (reads as default SaaS on concrete)  
- Any icon-pack chrome (see `12-icons.md`)

### Why this clears the multi-design bar
Each theme can own its instrument. Usability (roles, hit targets, no labels) stays locked; material language may diverge boldly.
