import { z } from "zod";
import { VIBE_IDS } from "@/lib/taxonomy/vibes";

const vibeShape = Object.fromEntries(
  VIBE_IDS.map((k) => [k, z.number().min(0).max(100)])
) as Record<(typeof VIBE_IDS)[number], z.ZodNumber>;

export const BookEnrichmentSchema = z.object({
  title: z.string(),
  author: z.string(),
  description: z.string().optional().default(""),
  genres: z.array(z.string()).default([]),
  themes: z.array(z.string()).default([]),
  year: z.number().nullable().optional(),
  receptionSummary: z
    .string()
    .describe("1-2 sentence summary of public reception; no verbatim quotes")
    .optional()
    .default(""),
  vibes: z.object(vibeShape).partial().default({}),
  themeKey: z
    .string()
    .describe(
      "One of: celestial, ocean, forest, desert-dusk, rain-glass, tokyo-neon, ink-paper, botanical, aurora, candlelit-library, brutalist, fog-moor, volcanic, arctic-ice, orchard-dusk"
    ),
});

export type BookEnrichment = z.infer<typeof BookEnrichmentSchema>;

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmProvider {
  name: string;
  complete(
    messages: LlmMessage[],
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<string>;
}
