/** True when the process has a non-empty Sarvam key. Never returns the key. */
export function isSarvamConfigured(): boolean {
  return Boolean(process.env.SARVAM_API_KEY?.trim());
}

export function readSarvamKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new Error("SARVAM_API_KEY is not set");
  }
  return key;
}

export const MISSING_KEY_MESSAGE =
  "SARVAM_API_KEY is not set. Put the key in the .env file in the project root, then restart the app.";
