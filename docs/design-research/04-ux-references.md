# Serendipity UX — Research References

Annotated sources used for the interaction brief. Prefer these patterns; do not copy dashboard chrome from knowledge-graph tools.

## Infinite canvas / calm workspace

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Interface Lineage — Infinite Canvas | https://interfacelineage.com/infinite-canvas | Unbounded surface; camera moves over objects; add *minimal* orientation aids. |
| JP Casabianca — Infinite Canvas UX | https://jpcasabianca.com/journal/infinite-canvas-ux-orientation/ | Cursor-anchored zoom; one transform; gesture ownership; recover via previous view / fit / home. |
| Figma — Move tools | https://help.figma.com/hc/en-us/articles/360041064174-Access-design-tools-from-the-toolbar | Hand / Space-temp pan; calm tool language without cluttering the canvas. |
| Figma — Zoom & view | https://help.figma.com/hc/en-us/articles/360041065034-Adjust-your-zoom-and-view-options | Pinch / mod+scroll; fit selection mental model. |
| Goodnotes Whiteboard | https://www.goodnotes.com/blog/building-whiteboard-infinite-canvas | Subtle grid as zoom landmark; minimap optional (extra for us). |
| Miro inhabited canvas teardown | https://theproductguys.arthakram.in/teardowns/miro-infinite-canvas | Structure late; empty freedom first — matches plant-from-empty. |

## Constellation / poetic graphs

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Constellation (The Fibre) live | https://thefibre.github.io/constellation/ | Calm drift; hover reveals; click recentres; no dashboard. |
| Constellation repo notes | https://github.com/thefibre/constellation | Depth via size/brightness hints; reduced-motion settles. |
| Knowledge Cosmos | https://www.theknowledgecosmos.com/ | Constellation exploration; avoid importing its filter panels. |
| Knowledge Cosmos VISAP paper | https://www.theknowledgecosmos.com/VISAP.pdf | Guided entry optional; exploration without rigid paths. |
| Obsidian Constella plugin | https://community.obsidian.md/plugins/constella | Labels off by default; ambience over chrome. |
| Celestial Vault graph styling | https://celestialvault.app/docs/celestial-graph-bg | Atmosphere behind nodes; low-opacity backdrops. |

## Tree / hierarchy spatial

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Vamos Hierarchy chart | https://ui.vamos.ist/docs/components/hierarchy-chart/ | Explicit sibling/level gaps; focusNode into view; reduced-motion. |
| Linked hierarchy visualizations | https://doi.org/10.1007/s12650-021-00818-3 | Margins between levels & siblings; avoid meandering; expand/collapse care. |
| Branch tree — Benjamin Uribe | https://www.benjaminuribe.com/interactions/branch-tree | Expand-in-place; children close after parent; spring retargeting. |

## Empty state / first-run

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Greg Sargent — Anatomy of empty states | https://gregsargent.com/articles/anatomy-of-empty-states | Acknowledge + one action + reason; mood ≠ message. |
| Brainy — Empty States Are the Product | https://brainy.ink/paper/empty-states-are-the-product | First-run = activation; Cursor/Figma calm blanks. |

## Float → fullscreen / detail panels

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| PatternFly — Modeless Overlay | https://pf3.patternfly.org/v3/pattern-library/forms-and-controls/modeless-overlay/ | Overlay for secondary detail; explicit “view full page”; mobile → full. |
| Envy — Expandable bottom sheet | https://envydesign.jp/patterns/en/sheet-expandable/ | Half then full; buttons as drag alternative; peek keeps context. |
| Wayflow — Mobile editor | https://wayflow.build/docs/customizing-the-editor/mobile/ | Canvas + bottom-sheet inspector; touch-sized targets. |
| Koala Peek | https://www.koalaui.com/docs/components/peek | Sidebar / float / fullscreen morph with state preserved. |

## Cursor / affordance

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Tidwell — Pointer Shows Affordance | https://www.mit.edu/~jtidwell/language/pointer_shows_affordance.html | Change pointer *or* target; don’t force hover-only discovery. |
| Untitled UI — Figma cursors | https://www.untitledui.com/components/cursors | grab/grabbing; never pointer on non-clickable. |
| MDN cursor (via Untitled UI citation) | https://developer.mozilla.org/en-US/docs/Web/CSS/cursor | Standard cursor vocabulary. |

## Mobile canvas

| Source | URL | Takeaway for Serendipity |
| --- | --- | --- |
| Casabianca (gestures section) | https://jpcasabianca.com/journal/infinite-canvas-ux-orientation/ | Pinch centroid anchor; ownership matrix. |
| Canvasx mobile commit notes | https://github.com/Patni05/canvasx/commit/70b67486144f8dc17f1a2aaf10c8333e713f7ea4 | Two-finger pan/zoom; toolbar to thumb zone; safe-area. |
| Vectree — mobile VPL patterns | https://vectree.io/c/mobile-ide-interaction-design | Gesture disambiguation; fat-finger affordances. |
