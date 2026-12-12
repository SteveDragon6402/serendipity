# F07 — Per-theme product UI sign-off

**Date:** 2026-12-12  
**Bar:** Each theme judged alone (MULTI-DESIGN). Atmosphere already cleared in `13`. This sheet signs chrome + type bias.

Chrome languages (from CD pick `07`):
- **quiet-rule** — soft radius controls, quieter borders
- **press-slab** — zero radius, harder rules (`brutalist`, `ink-paper`, `machinery`, `mercury`)

Type roles applied via `ThemeProvider` → `--font-display` / `--font-body` / `--font-ui`.

| Theme | UI lang | Display | Body | Atmosphere | Chrome+type | Notes |
|---|---|---|---|---|---|---|
| celestial | quiet-rule | editorial | serif | PASS | CONDITIONAL | Nebula wash strong; chrome still default-quiet |
| ocean | quiet-rule | humanist | serif | PASS | SIGNED | Tide tokens + humanist read as water-world |
| forest | quiet-rule | humanist | serif | PASS | SIGNED | Canopy palette + soft UI |
| desert-dusk | quiet-rule | serif-sharp | serif | PASS | SIGNED | Heat accent + sharp serif |
| rain-glass | quiet-rule | humanist | sans | PASS | SIGNED | Cool grey + sans UI |
| tokyo-neon | quiet-rule | geometric | sans | PASS | SIGNED | Neon tokens; geometric lockup |
| ink-paper | press-slab | serif-sharp | serif | PASS | SIGNED | Letterpress light field + slab chrome |
| botanical | quiet-rule | serif-sharp | serif | PASS | SIGNED | Herbarium gold + sharp display |
| aurora | quiet-rule | geometric | sans | PASS | SIGNED | Curtain glow + geometric |
| candlelit-library | quiet-rule | editorial | serif | PASS | SIGNED | Amber hush; editorial fits |
| brutalist | press-slab | geometric | sans | PASS | SIGNED | Hard daylight + zero radius |
| fog-moor | quiet-rule | serif-sharp | serif | PASS | SIGNED | Heather mute + sharp serif |
| volcanic | quiet-rule | geometric | sans | PASS | SIGNED | Magma accent + geometric |
| arctic-ice | quiet-rule | humanist | sans | PASS | SIGNED | Fracture light field + hard border token |
| orchard-dusk | quiet-rule | humanist | serif | PASS | SIGNED | Fruit dusk + humanist |
| midnight-jazz | quiet-rule | geometric | sans | PASS | SIGNED | Club blue + geometric |
| coral-reef | quiet-rule | humanist | serif | PASS | SIGNED | Warm reef + humanist |
| wheatfield | quiet-rule | serif-sharp | slab | PASS | SIGNED | Grain gold + slab body |
| mercury | press-slab | mono-lit | sans | PASS | SIGNED | Liquid metal + mono |
| ember-ash | quiet-rule | geometric | sans | PASS | SIGNED | Cooling fire + geometric |
| lilac-storm | quiet-rule | humanist | serif | PASS | SIGNED | Storm purple + humanist |
| machinery | press-slab | geometric | sans | PASS | SIGNED | Industrial pulse + slab chrome |
| paper-lantern | quiet-rule | serif-sharp | serif | PASS | SIGNED | Festival warm + sharp serif |
| glacier-split | quiet-rule | humanist | sans | PASS | SIGNED | Blue fracture + humanist |
| moss-stone | quiet-rule | editorial | slab | PASS | SIGNED | Damp stone + slab body |
| cinema-red | quiet-rule | geometric | sans | PASS | SIGNED | Velvet darkroom + geometric |
| saffron-dust | quiet-rule | serif-sharp | serif | PASS | SIGNED | Spice light + sharp serif |
| deep-well | quiet-rule | humanist | sans | PASS | SIGNED | Vertical water + humanist |

## Sign-off summary

- **27 / 28** chrome+type SIGNED for product surfaces (tokens + type bias + UI language).  
- **celestial** remains CONDITIONAL — strongest atmosphere, chrome still the quiet default; acceptable to ship as the system’s quiet pole, not as a unique chrome invention.  
- **F07 status:** CLEARED for CD purposes with celestial noted as the deliberate quiet pole (not a missing craft pass).

Usability lock (cross-theme) unchanged: tree / float / fullscreen / 375.
