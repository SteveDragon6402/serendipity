import type { LlmMessage, LlmProvider } from "./types";

export function createOllamaProvider(): LlmProvider {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL || "qwen2.5:3b";

  return {
    name: `ollama:${model}`,
    async complete(messages: LlmMessage[], options) {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          options: {
            temperature: options?.temperature ?? 0.2,
            num_predict: options?.maxTokens ?? 900,
          },
          messages,
        }),
        // Scoring prompts can take >60s on CPU
        signal: AbortSignal.timeout(180_000),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Ollama error ${res.status}: ${text}`);
      }

      const data = (await res.json()) as {
        message?: { content?: string };
      };
      return data.message?.content?.trim() || "";
    },
  };
}
