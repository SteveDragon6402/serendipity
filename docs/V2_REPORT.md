# Serendipity — FULL report (a–h)

**Branch:** `cursor/serendipity-indie-recs-dca1`  
**Date:** 2026-12-12  
**CD verdict:** APPROVED (with deferred constellation accent F14–F16) — see `docs/design-research/99-CREATIVE_DIRECTOR_VERDICT.md`

---

## a) Product & architecture

Local **Next.js 15** app for UK indie book recommendations.

- **UI:** branching tree — type a title → centre book → always **3** A/B/C children → `+` expands; pan/zoom canvas; float → fullscreen → back restores camera.
- **Themes:** **28** atmospheres via `ThemeCanvas` painters; theme fits book & rotates on each `+`; no system labels (ORIGIN/BRANCH removed).
- **Data:** SQLite + Drizzle; catalogue ingest + snapshot JSONL; **final scores = agent self-scoring** (`scoringMethod=agent-model`). Ollama shard JSONL retained only as secondary comparison.
- **Design QA:** `/atelier` (and `/atelier/type`, `?plates=1`) — not linked from product.

**MULTI-DESIGN:** themes need **not** cohere visually. Only usability locks are shared (interactions, contrast, always-3, float/fullscreen/back, 375px, deliberate transitions).

---

## b) Scoring & recommendations

### Method

| Method | Role |
|---|---|
| `agent-model` | **Final** catalogue scores (20 agents, identical rubric) |
| Ollama `qwen2.5:7b` shards | Comparison-only (stopped; not authoritative) |
| Rubric heuristic | Superseded for discovery |

**Rubric (every scorer):** 10 vibe dimensions, ~200-trait vocabulary, live genre taxonomy, batches ~10.  
**`translated` is a boolean flag, never a genre** (no `translated-fiction`).  
**Anchors:** 20 shared titles scored by every shard for calibration.  
**Pilot:** 100 books reused (not re-queued).

### Frozen counts

| Cohort | `agent-model` | fully scored | low conf (≤0.35) |
|---|---:|---:|---:|
| Indie | **1286** | **968** | **298** |
| Mainstream | **5504** | **14** | **5490** |
| **Catalogue** | **6790** | **982** | **5788** |

- `translated=true`: **542**  
- Pilot reused: **100**  
- Top genres: literary-fiction 5463 · poetry 284 · crime 217 · speculative 213 · short-fiction 160 · horror-weird 135 · essay 132 · hybrid 89 · memoir 67  

Mainstream low confidence is expected: most Open Library rows ship empty/boilerplate blurbs; scorers capped confidence ≤0.35 per rubric.

### Anchor calibration

| Metric | Value |
|---|---|
| Tolerance (mean abs vibe) | **12** |
| Anchors × shards | 20 anchors × 20 shards |
| Mean of book-pair means | **4.24** |
| Max pairwise mean | **11.9** |
| Flagged shards | **none** |
| **PASS** | **yes** |

### Spot-check (20 agents, non-home shards)

| Metric | Value |
|---|---|
| Checkers | **20** (same_machine; each blind-rescored 19 books) |
| Total checked | **380** |
| Coverage | **all 20 shards** (19 looks each) |
| Mean abs vibe Δ | **4.89** |
| Over tolerance (>15) | **0** |
| Genre mismatches | **12** (subgenre/form judgment; none were `translated-fiction`) |
| Shards needing rescore (>25% over tol.) | **none** |
| **PASS** | **yes** |

#### Agreement per shard

| Shard | n | mean Δ | over tol. | genre MM | rescore? |
|---:|---:|---:|---:|---:|:---:|
| 0 | 19 | 4.43 | 0 | 0 | no |
| 1 | 19 | 4.31 | 0 | 0 | no |
| 2 | 19 | 4.09 | 0 | 0 | no |
| 3 | 19 | 3.84 | 0 | 1 | no |
| 4 | 19 | 3.57 | 0 | 0 | no |
| 5 | 19 | 8.51 | 0 | 2 | no |
| 6 | 19 | 4.80 | 0 | 0 | no |
| 7 | 19 | 10.03 | 0 | 3 | no |
| 8 | 19 | 3.82 | 0 | 0 | no |
| 9 | 19 | 5.29 | 0 | 0 | no |
| 10 | 19 | 4.42 | 0 | 0 | no |
| 11 | 19 | 4.24 | 0 | 1 | no |
| 12 | 19 | 4.34 | 0 | 1 | no |
| 13 | 19 | 7.03 | 0 | 1 | no |
| 14 | 19 | 4.88 | 0 | 1 | no |
| 15 | 19 | 4.25 | 0 | 1 | no |
| 16 | 19 | 3.19 | 0 | 0 | no |
| 17 | 19 | 5.22 | 0 | 0 | no |
| 18 | 19 | 3.75 | 0 | 1 | no |
| 19 | 19 | 3.79 | 0 | 0 | no |

Artifacts: `data/scores/agent/calibration-report.json`, `spot-check-report.json`, `agent-shard-*.jsonl`, `agent-spot-*.jsonl`.

---

## c) Themes & craft studio

Research + CD process in `docs/design-research/`:

| Doc | Role |
|---|---|
| `00` | Multi-design mandate |
| `01`–`04` | Art / covers / motion / UX |
| `05`–`07` | UI A/B → QUIET RULE + PRESS SLAB |
| `08`–`10` | Layout A/B → Optical Well + constellation accent (gated) |
| `11`–`12` | Newsreader + Instrument Sans; typographic icons |
| `13` | Theme gallery critique — atmospheres cleared |
| `14` | Phase 3 reviews |
| `15` | Per-theme chrome/type sign-off (F07) |
| `99` + log | CD verdict |

**28 painters** distinct after colliding-pair diversification (coral ≠ ocean; deep-well rings; moss ≠ fog; ember ≠ volcanic; cinema ≠ neon; forest ≠ botanical).

---

## d) UI / UX

- Landing: brand-first centred empty state (“Serendipity” hero).
- Tree: Optical Well Cascade; constellation φ-fan **deferred** (F14–F16).
- Covers: real art as heroes; typographic **press plates** when missing (deckle, grain, colophon, folio, “Serendipity press”).
- Float @ 375: CTAs clear (F04).
- Motion: dual-canvas theme crossfade; `prefers-reduced-motion` respected.

---

## e) Catalogue package

- Snapshot: `data/catalogues/serendipity-snapshot.jsonl` (~6790 books).
- Scripts: export/load snapshot, ingest, enrich, agent prepare/merge/calib/spot.
- Indie + mainstream paths; `books.translated` column.

---

## f) Verification evidence

Under `/opt/cursor/artifacts/`:

- `theme-gallery-*.png` × **28** (atelier cycle)
- `tree-desktop-landing|planted|expanded.png`
- `tree-375-planted|expanded|float.png`
- `cover-fallback-plate.png`, `cover-fallback-plates-v3.png` (F01 press plates)

Checks: always-3 expand; theme rotation; 375 readability; float footer; no ORIGIN/BRANCH chrome; calib + spot PASS.

---

## g) Known issues / flags

| ID | Status |
|---|---|
| F01 typographic plates | **CLEARED** (v3 still; press lockup untruncated) |
| F02 scoring coverage | **CLEARED** (agent-model; see §b) |
| F04 375 float footer | FIXED |
| F05/F11 atmosphere cousins | PARTIAL (residual wash cousins in green/warm/cold families) |
| F06 Next.js badge | NOTED |
| F07 CD per-theme sign-off | **CLEARED** (`15`; celestial CONDITIONAL as quiet pole) |
| F08/F09 celestial orbits | FIXED |
| F10 Pushkin inspo CF | OPEN (non-blocking) |
| F14–F16 constellation accent | **DEFERRED** (not shipping) |

---

## h) Next

1. Optional: enrich mainstream blurbs to raise fully-scored share (empty Open Library descriptions).  
2. Keep constellation φ-fan gated until F14–F16 stills.  
3. Open the PR from this agent (**Create PR**).  
4. Optional: short recording of atelier theme cycle + plant/expand/float.

---

## Engineering checklist

- [x] Branching tree UI (plant / + / pan-zoom / float → fullscreen / back)
- [x] Always-3 with progressive relaxation + title-dupe guard
- [x] 28 multi-design themes + canvas painters
- [x] Newsreader + Instrument Sans; QUIET RULE / PRESS SLAB
- [x] Atelier QA + plates mode
- [x] Catalogue snapshot tooling
- [x] Agent self-scoring fleet (20) + anchors
- [x] `translated` flag (not genre)
- [x] Merge into SQLite (`agent-model`)
- [x] Anchor calibration PASS
- [x] Spot-check fleet (20) PASS — all shards under tolerance
- [x] No shard rescore required
- [x] Design-research studio pack + CD APPROVED
- [x] Full report a–h (this document)
