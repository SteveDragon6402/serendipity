import { z } from "zod";
import { VIBE_KEYS } from "@/lib/db/schema";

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
  vibes: z.object(
    Object.fromEntries(
      VIBE_KEYS.map((k) => [k, z.number().min(0).max(1)])
    ) as Record<(typeof VIBE_KEYS)[number], z.ZodNumber>
  ),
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
  complete(messages: LlmMessage[], options?: { temperature?: number }): Promise<string>;
}
