const LANGUAGE_NAMES: Record<string, string> = {
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "mr-IN": "Marathi",
  "od-IN": "Odia",
  "pa-IN": "Punjabi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "en-IN": "English",
  "gu-IN": "Gujarati",
  "as-IN": "Assamese",
  "ur-IN": "Urdu",
  "ne-IN": "Nepali",
  "kok-IN": "Konkani",
  "ks-IN": "Kashmiri",
  "sd-IN": "Sindhi",
  "sa-IN": "Sanskrit",
  "sat-IN": "Santali",
  "mni-IN": "Manipuri",
  "brx-IN": "Bodo",
  "mai-IN": "Maithili",
  "doi-IN": "Dogri",
};

export function languageName(code: string | null | undefined): string {
  if (!code) return "Unknown";
  return LANGUAGE_NAMES[code] ?? code;
}

export function isEnglishCode(code: string | null | undefined): boolean {
  return Boolean(code && code.toLowerCase().startsWith("en"));
}

/** Rough check used only when Sarvam does not return a language code. */
export function looksMostlyLatin(text: string): boolean {
  const letters = text.replace(/[^A-Za-z\u0900-\u0D7F]/g, "");
  if (!letters) return true;
  const latin = letters.replace(/[^A-Za-z]/g, "").length;
  return latin / letters.length >= 0.85;
}

export function needsEnglishTranslation(
  code: string | null | undefined,
  transcript: string
): boolean {
  if (isEnglishCode(code)) return false;
  if (code && code !== "unknown") return true;
  return !looksMostlyLatin(transcript);
}

const TRANSLATE_CODES = new Set(Object.keys(LANGUAGE_NAMES));

export function canTextTranslate(code: string | null | undefined): boolean {
  return Boolean(code && TRANSLATE_CODES.has(code) && !isEnglishCode(code));
}
