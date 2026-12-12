# Layout direction — Creative Director pick

**Date:** 2026-12-12  
**Mandate:** Multi-design

## Competing briefs
- **A — Optical Well Cascade** (`08-layout-direction-a.md`): seed high, fan down, clear-floor spacing, camera holds the well  
- **B — Golden-Angle Constellation Fan** (`09-layout-direction-b.md`): polar φ-fan, unequal radii, tighter trunk / wider canopy  

## Decision: **A as mechanics lock; B as optional theme accent**

### Adopt from A (cross-theme usability — non-negotiable)
- Clear-floor sibling gap ≥ cover width + gutter (fixes 375 overlap)  
- Root in upper optical third; children always below  
- Numeric levelGap / siblingGap tables  
- No clip on 375; zoom-to-fit triad  
- Float/fullscreen composition as specified  

### Adopt from B (per-theme, deliberate)
Themes with “chance / sky / strange” profiles may enable constellation offsets (`celestial`, `aurora`, `lilac-storm`, `mercury`) via a layout flag — deterministic from `radialRank`, never random. Other themes keep symmetric well cascade.

### Rejected
- Fully random placement  
- Sideways / upward branches (breaks interaction spec)  
- Auto-reframe camera on every expand (nervous)

### Why
A protects the product mechanics Aryan locked. B’s asymmetry is exactly the kind of bold per-theme divergence multi-design asks for — without breaking always-3 or mobile.
