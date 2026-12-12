import type { LlmMessage, LlmProvider } from "./types";

export function createAnthropicProvider(): LlmProvider {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic");
  }

  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";

  return {
    name: `anthropic:${model}`,
    async complete(messages: LlmMessage[], options) {
      const system = messages
        .filter((m) => m.role === "system")
        .map((m) => m.content)
        .join("\n\n");
      const chat = messages.filter((m) => m.role !== "system");

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          temperature: options?.temperature ?? 0.2,
          system: system || undefined,
          messages: chat.map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          })),
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Anthropic error ${res.status}: ${text}`);
      }

      const data = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      return (
        data.content
          ?.filter((c) => c.type === "text")
          .map((c) => c.text || "")
          .join("\n")
          .trim() || ""
      );
    },
  };
}
