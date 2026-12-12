import { createAnthropicProvider } from "./anthropic";
import { createOllamaProvider } from "./ollama";
import { BookEnrichmentSchema, type BookEnrichment, type LlmProvider } from "./types";
import { VIBE_KEYS } from "@/lib/db/schema";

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
  if (start === -1 || end === -1) throw new Error("No JSON object in LLM response");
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
  "vibes": { ${VIBE_KEYS.map((k) => `"${k}": 0..1`).join(", ")} },
  "themeKey": one of celestial|ocean|forest|desert-dusk|rain-glass|tokyo-neon|ink-paper|botanical|aurora|candlelit-library|brutalist|fog-moor|volcanic|arctic-ice|orchard-dusk
}
Score vibes honestly from the book's mood. Prefer literary precision over hype.`;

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
  // Ensure all vibe keys exist
  const vibes = { ...Object.fromEntries(VIBE_KEYS.map((k) => [k, 0])), ...parsed.vibes };
  return { ...parsed, vibes: vibes as BookEnrichment["vibes"] };
}

/** Heuristic enrichment when LLM is unavailable — keeps the app usable. */
export function enrichBookHeuristic(input: {
  title: string;
  author?: string;
  description?: string;
  genres?: string[];
  year?: number | null;
}): BookEnrichment {
  const text = `${input.title} ${input.author || ""} ${input.description || ""} ${(input.genres || []).join(" ")}`.toLowerCase();
  const score = (...words: string[]) =>
    Math.min(1, words.reduce((acc, w) => acc + (text.includes(w) ? 0.35 : 0), 0.08));

  const vibes = {
    melancholy: score("grief", "loss", "lonely", "melancholy", "sad", "elegy"),
    wry: score("comic", "satire", "wry", "ironic", "humour", "humor"),
    lyrical: score("lyrical", "poetic", "prose", "beautiful", "luminous"),
    propulsive: score("thriller", "crime", "chase", "mystery", "page"),
    strange: score("strange", "weird", "surreal", "uncanny", "experimental"),
    cosy: score("cosy", "cozy", "village", "gentle", "comfort"),
    political: score("political", "revolution", "war", "colonial", "class"),
    intimate: score("intimate", "family", "love", "marriage", "friendship"),
    austere: score("austere", "spare", "minimal", "precise", "cold"),
    lush: score("lush", "sensuous", "rich", "baroque", "ornate"),
    eerie: score("eerie", "ghost", "haunt", "horror", "gothic"),
    playful: score("playful", "fun", "whimsical", "comic", "romp"),
    meditative: score("meditative", "quiet", "contemplative", "essay", "slow"),
    visceral: score("visceral", "body", "blood", "raw", "violent"),
  };

  let themeKey = "celestial";
  const max = Object.entries(vibes).sort((a, b) => b[1] - a[1])[0]?.[0];
  const map: Record<string, string> = {
    melancholy: "rain-glass",
    wry: "tokyo-neon",
    lyrical: "aurora",
    propulsive: "volcanic",
    strange: "fog-moor",
    cosy: "candlelit-library",
    political: "brutalist",
    intimate: "orchard-dusk",
    austere: "ink-paper",
    lush: "botanical",
    eerie: "fog-moor",
    playful: "tokyo-neon",
    meditative: "ocean",
    visceral: "desert-dusk",
  };
  if (max && map[max]) themeKey = map[max];

  return {
    title: input.title,
    author: input.author || "Unknown",
    description: input.description || "",
    genres: input.genres || [],
    themes: [],
    year: input.year ?? null,
    receptionSummary: "",
    vibes,
    themeKey,
  };
}
