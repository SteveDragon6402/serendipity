const KEYISH = /(?:sk_|api[_-]?key|subscription)[^\s]*/gi;

export function publicErrorMessage(error: unknown): string {
  const status = statusCode(error);
  if (status === 403 || status === 401) {
    return "Sarvam rejected the API key. Check SARVAM_API_KEY in the project .env file and restart the app.";
  }
  if (status === 402) {
    return "Sarvam reported that this key has no remaining credit.";
  }
  if (status === 429) {
    return "Sarvam rate-limited this request. Wait a moment and try again.";
  }

  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Something went wrong while talking to Sarvam.";

  return raw.replace(KEYISH, "[redacted]").slice(0, 400);
}

function statusCode(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const record = error as { statusCode?: unknown; status?: unknown };
  if (typeof record.statusCode === "number") return record.statusCode;
  if (typeof record.status === "number") return record.status;
  return null;
}
