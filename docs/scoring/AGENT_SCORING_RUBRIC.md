# Agent self-scoring rubric (identical for every scorer)

Score **only** from provided description / subjects / reception. Do not invent plot from the title alone.

## Translated rule (critical)

**`translated` is a boolean flag, never a genre.**  
Do **not** emit genre `translated-fiction`. Choose the true form genre (`literary-fiction`, `novella`, `short-fiction`, `poetry`, …) and set `"translated": true` when the work is a translation into English (or clearly presented as such). Region may be a literary-fiction subgenre (e.g. `east-asian`, `latin-american`).

## Vibes (10 bipolar dimensions, 0–100)

0 = fully LEFT pole · 100 = fully RIGHT pole · 50 = mixed / undecidable. Prefer decisive scores; avoid clustering at 50.

`warm_cold`, `light_dark`, `calm_charged`, `languid_propulsive`, `plain_ornate`, `lucid_strange`, `intimate_distant`, `earnest_ironic`, `airy_dense`, `tender_severe`

## Genre / subgenre

Exactly one genre from the live taxonomy in `src/lib/taxonomy/genres.ts`, with a valid subgenre for that genre.

## Traits

8–20 items from `src/lib/taxonomy/traits.ts` only. If `translated: true`, include trait `translated` when present in the vocabulary.

## Confidence

- Missing / &lt;80 char blurb → confidence ≤ 0.35, `fullyScored` false feeling (still emit scores), evidence must say LOW CONFIDENCE.
- Boilerplate / magazine junk unrelated to the book → confidence ≤ 0.35.
- Solid blurb → 0.7–0.95.

## Output schema (one JSON object per book / JSONL line)

```json
{
  "id": "…",
  "title": "…",
  "author": "…",
  "indie": true,
  "shard": 0,
  "kind": "main",
  "genre": "literary-fiction",
  "subgenre": "european-contemporary",
  "translated": true,
  "traits": ["novel", "translated", "…"],
  "vibes": { "warm_cold": 40, "light_dark": 55, "calm_charged": 48, "languid_propulsive": 42, "plain_ornate": 35, "lucid_strange": 60, "intimate_distant": 45, "earnest_ironic": 50, "airy_dense": 40, "tender_severe": 48 },
  "confidence": 0.82,
  "evidence": "…",
  "scoringMethod": "agent-model",
  "fullyScored": true,
  "model": "cursor-agent",
  "scoredAt": "ISO-8601"
}
```

Calibration rows use `"kind": "calib"` for the shared anchor set.
