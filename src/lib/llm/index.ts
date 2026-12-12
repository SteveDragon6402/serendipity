import { createAnthropicProvider } from "./anthropic";
import { createOllamaProvider } from "./ollama";
import {
  BookEnrichmentSchema,
  type BookEnrichment,
  type LlmProvider,
} from "./types";
import { VIBE_IDS, emptyVibeVector } from "@/lib/taxonomy/vibes";
import { scoreWithRubric } from "@/lib/scoring/rubric";

export type { BookEnrichment, LlmProvider } from "./types";

export function getLlmProvider(): LlmProvider {
  const provider = (process.env.LLM_PROVIDER || "ollama").toLowerCase();
  if (provider === "anthropic") return createAnthropicProvider();
  return createOllamaProvider();
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1)
    throw new Error("No JSON object in LLM response");
  return JSON.parse(raw.slice(start, end + 1));
}

const ENRICH_SYSTEM = `You enrich bibliographic records for Serendipity, an indie book recommendation site.
Return ONLY valid JSON matching this shape:
{
  "title": string,
  "author": string,
  "description": string (2-4 sentences, original paraphrase — never copy copyrighted text),
  "genres": string[],
  "themes": string[],
  "year": number|null,
  "receptionSummary": string (1-2 sentences summarising public reception without quoting reviews),
  "vibes": { ${VIBE_IDS.map((k) => `"${k}": 0..100`).join(", ")} },
  "themeKey": one of celestial|ocean|forest|desert-dusk|rain-glass|tokyo-neon|ink-paper|botanical|aurora|candlelit-library|brutalist|fog-moor|volcanic|arctic-ice|orchard-dusk
}
Each vibe is bipolar 0–100 (50 = balanced). Prefer literary precision over hype.`;

export async function enrichBookWithLlm(input: {
  title: string;
  author?: string;
  description?: string;
  genres?: string[];
  year?: number | null;
}): Promise<BookEnrichment> {
  const llm = getLlmProvider();
  const user = `Normalise and enrich this book for recommendation matching:

Title: ${input.title}
Author: ${input.author || "unknown"}
Year: ${input.year ?? "unknown"}
Known genres: ${(input.genres || []).join(", ") || "unknown"}
Description / notes:
${input.description || "(none — infer carefully from title/author if well-known, else mark vibes conservatively)"}

Respond with JSON only.`;

  const text = await llm.complete(
    [
      { role: "system", content: ENRICH_SYSTEM },
      { role: "user", content: user },
    ],
    { temperature: 0.15 }
  );

  const parsed = BookEnrichmentSchema.parse(extractJson(text));
  const vibes = emptyVibeVector(50);
  for (const id of VIBE_IDS) {
    const v = parsed.vibes?.[id];
    if (typeof v === "number" && Number.isFinite(v)) {
      vibes[id] = Math.max(0, Math.min(100, v));
    }
  }
  return { ...parsed, vibes };
}

/** Heuristic enrichment when LLM is unavailable — keeps the app usable. */
export function enrichBookHeuristic(input: {
  title: string;
  author?: string;
  description?: string;
  genres?: string[];
  year?: number | null;
}): BookEnrichment {
  const rubric = scoreWithRubric({
    title: input.title,
    author: input.author,
    description: input.description,
    subjects: input.genres,
  });
  return {
    title: input.title,
    author: input.author || "Unknown",
    description: input.description || "",
    genres: input.genres || [rubric.genre, rubric.subgenre],
    themes: [],
    year: input.year ?? null,
    receptionSummary: "",
    vibes: rubric.vibes,
    themeKey: rubric.themeKey,
  };
}
