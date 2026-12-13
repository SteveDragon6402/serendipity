/**
 * LLM scoring against the anchored VIBE_RUBRIC.
 * Requires real descriptive text; returns low-confidence skip when text is thin.
 */
import { z } from "zod";
import { getLlmProvider } from "@/lib/llm";
import {
  GENRE_TAXONOMY,
  type GenreId,
  isValidGenrePair,
  isGenreId,
  migrateLegacyGenre,
} from "@/lib/taxonomy/genres";
import { TRAITS } from "@/lib/taxonomy/traits";
import {
  VIBE_IDS,
  VIBE_RUBRIC,
  clampVibe,
  emptyVibeVector,
  type VibeVector,
} from "@/lib/taxonomy/vibes";
import { themeForBook } from "@/lib/themes/profiles";
import {
  GOOD_TEXT_CHARS,
  MIN_TEXT_CHARS,
  scoreWithRubric,
  type RubricInput,
} from "@/lib/scoring/rubric";

const ScoreSchema = z.object({
  genre: z.string(),
  subgenre: z.string(),
  translated: z.boolean().optional().default(false),
  vibes: z.record(z.string(), z.number()),
  traits: z.array(z.string()).default([]),
  evidence: z.string().optional(),
  confidence: z.number().optional(),
});

export type LlmScoreResult = {
  genre: GenreId;
  subgenre: string;
  translated: boolean;
  vibes: VibeVector;
  traits: string[];
  themeKey: string;
  scoringMethod: "llm" | "rubric-thin" | "rubric-text" | "agent-model";
  fullyScored: boolean;
  confidence: number;
  evidence: string;
  textChars: number;
};

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON in LLM response");
  return JSON.parse(raw.slice(start, end + 1));
}

const SYSTEM = `You are the Serendipity scoring engine. Score books ONLY from the provided descriptive text (blurb, subjects, reception notes). Do not invent plot from the title alone.

CRITICAL BIPOLAR SCALE — every vibe is 0–100:
- 0 = fully the LEFT pole of the dimension name (before the underscore)
- 100 = fully the RIGHT pole (after the underscore)
- 50 = evenly mixed / undecidable
Examples of correct direction:
- warm_cold: a tender intimate love story → LOW (toward warm, e.g. 25–40). An austere glacial novel → HIGH (toward cold, e.g. 75–90).
- light_dark: comic/hopeful → LOW; tragic/bleak/violent → HIGH.
- intimate_distant: confessional close-up → LOW; panoramic/detached → HIGH.
- languid_propulsive: slow atmospheric → LOW; thriller pace → HIGH.
Never invert the poles. Prefer decisive scores; avoid clustering everything near 50.

TRANSLATED RULE: "translated" is a BOOLEAN FLAG, never a genre. Do NOT use genre "translated-fiction".
Pick the true form genre (often literary-fiction / novella / short-fiction / poetry) and set "translated": true when the work is a translation into English (or clearly presented as such). Region may be a subgenre under literary-fiction.

LOW CONFIDENCE: if the blurb is missing, under ~80 chars, or is boilerplate/magazine junk unrelated to the book, set confidence ≤ 0.35 and say so in evidence.

Return ONLY valid JSON:
{
  "genre": one of ${Object.keys(GENRE_TAXONOMY).join("|")},
  "subgenre": string matching that genre's taxonomy,
  "translated": boolean,
  "vibes": { ${VIBE_IDS.map((k) => `"${k}": 0..100`).join(", ")} },
  "traits": string[] from the controlled vocabulary (8–20 items),
  "confidence": 0..1,
  "evidence": one sentence naming which phrases drove the scores
}
${VIBE_RUBRIC}
Trait vocabulary (pick only from these): ${TRAITS.slice(0, 120).join(", ")}…`;

export async function scoreBookWithLlm(
  input: RubricInput
): Promise<LlmScoreResult> {
  const body = `${input.description || ""} ${input.receptionSummary || ""} ${(input.subjects || []).join(" ")}`.trim();
  const textChars = body.length;

  if (textChars < MIN_TEXT_CHARS) {
    const thin = scoreWithRubric(input);
    return {
      ...thin,
      scoringMethod: "rubric-thin",
      confidence: Math.min(thin.confidence, 0.15),
      fullyScored: false,
      evidence: `LOW CONFIDENCE: only ${textChars} chars of descriptive text — not LLM-scored.`,
    };
  }

  const llm = getLlmProvider();
  const user = `Score this book from the text below.

Title: ${input.title}
Author: ${input.author || "unknown"}
Publisher: ${input.publisherName || "unknown"}

Descriptive text (${textChars} chars):
${body.slice(0, 2400)}

Push vibes off the midpoint when the text supports it. JSON only.`;

  try {
    const raw = await llm.complete(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ],
      { temperature: 0 }
    );

    const parsed = ScoreSchema.parse(extractJson(raw));
    const vibes = emptyVibeVector(50);
    for (const id of VIBE_IDS) {
      const n = parsed.vibes[id];
      vibes[id] = typeof n === "number" ? clampVibe(n) : 50;
    }

    const spread =
      Math.max(...VIBE_IDS.map((id) => vibes[id])) -
      Math.min(...VIBE_IDS.map((id) => vibes[id]));
    const offMid = VIBE_IDS.filter((id) => Math.abs(vibes[id] - 50) >= 8).length;
    // If vibes collapsed, blend keyword rubric poles in rather than discarding the LLM pass.
    if (spread < 8 && offMid < 2) {
      const fallback = scoreWithRubric(input);
      for (const id of VIBE_IDS) {
        vibes[id] = clampVibe(Math.round(vibes[id] * 0.35 + fallback.vibes[id] * 0.65));
      }
    }

    const migrated = migrateLegacyGenre(
      parsed.genre || "literary-fiction",
      parsed.subgenre || "domestic"
    );
    const genre = migrated.genre;
    let subgenre = migrated.subgenre;
    if (!isValidGenrePair(genre, subgenre)) {
      subgenre = GENRE_TAXONOMY[genre].subgenres[0];
    }
    const translated = !!(parsed.translated || migrated.translated);

    const traits = parsed.traits
      .map(String)
      .filter((t) => TRAITS.includes(t))
      .slice(0, 24);
    if (translated && !traits.includes("translated")) {
      traits.unshift("translated");
    }

    if (traits.length < 4) {
      const fallback = scoreWithRubric(input);
      for (const t of fallback.traits) {
        if (!traits.includes(t)) traits.push(t);
        if (traits.length >= 8) break;
      }
    }

    const confidence =
      typeof parsed.confidence === "number"
        ? Math.max(0, Math.min(1, parsed.confidence))
        : textChars >= GOOD_TEXT_CHARS
          ? 0.85
          : 0.55 +
            ((textChars - MIN_TEXT_CHARS) /
              (GOOD_TEXT_CHARS - MIN_TEXT_CHARS)) *
              0.25;

    return {
      genre,
      subgenre,
      translated,
      vibes,
      traits,
      themeKey: themeForBook(vibes, genre),
      scoringMethod: "llm",
      fullyScored: true,
      confidence: Math.min(0.95, confidence),
      evidence:
        parsed.evidence ||
        `LLM-scored from ${textChars} chars of description/subjects.`,
      textChars,
    };
  } catch (err) {
    const fallback = scoreWithRubric(input);
    return {
      ...fallback,
      translated: false,
      scoringMethod: "rubric-text",
      evidence: `LLM failed (${err instanceof Error ? err.message : "error"}); keyword rubric used. (${textChars} chars)`,
    };
  }
}
