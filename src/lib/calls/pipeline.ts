import { createReadStream } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { SarvamAIClient } from "sarvamai";
import { probeDurationSeconds, REST_MAX_SECONDS, safeStoredName } from "./audio";
import { readSarvamKey } from "./config";
import { publicErrorMessage } from "./errors";
import {
  canTextTranslate,
  languageName,
  needsEnglishTranslation,
} from "./languages";
import type {
  CallAnalysis,
  CallEvent,
  CallResult,
  CallStage,
  SpeakerTurn,
} from "./types";

type ProgressFn = (event: CallEvent) => void;

type TranscriptPayload = {
  transcript: string;
  languageCode: string | null;
  speakerTurns: SpeakerTurn[];
  speakers: string[];
};

const ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "summary",
    "customerNeeds",
    "objections",
    "sentiment",
    "likelyOutcome",
    "nextSteps",
  ],
  properties: {
    summary: { type: "string" },
    customerNeeds: { type: "array", items: { type: "string" } },
    objections: { type: "array", items: { type: "string" } },
    sentiment: { type: "string" },
    likelyOutcome: { type: "string" },
    nextSteps: { type: "array", items: { type: "string" } },
  },
} as const;

export async function processCallFiles(
  files: { name: string; bytes: Buffer }[],
  onEvent: ProgressFn
): Promise<void> {
  const client = new SarvamAIClient({
    apiSubscriptionKey: readSarvamKey(),
    timeoutInSeconds: 120,
  });

  const workDir = await mkdtemp(path.join(tmpdir(), "sarvam-calls-"));
  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      try {
        const result = await processOneFile(client, workDir, index, file, onEvent);
        onEvent({ type: "result", index, result });
        emit(onEvent, index, file.name, "done", "Finished");
      } catch (error) {
        onEvent({
          type: "error",
          index,
          fileName: file.name,
          message: publicErrorMessage(error),
        });
      }
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
  onEvent({ type: "done" });
}

async function processOneFile(
  client: SarvamAIClient,
  workDir: string,
  index: number,
  file: { name: string; bytes: Buffer },
  onEvent: ProgressFn
): Promise<CallResult> {
  emit(onEvent, index, file.name, "preparing", "Saving the audio");
  const storedName = safeStoredName(index, file.name);
  const filePath = path.join(workDir, storedName);
  await writeFile(filePath, file.bytes);

  const duration = await probeDurationSeconds(filePath);
  const useBatch = duration == null || duration > REST_MAX_SECONDS;
  const notes: string[] = [];

  if (duration != null && duration > 2 * 60 * 60) {
    throw new Error("This file is longer than Sarvam’s 2 hour batch limit.");
  }

  emit(
    onEvent,
    index,
    file.name,
    "transcribing",
    useBatch
      ? "Transcribing with Sarvam (batch, speaker labels when available)"
      : "Transcribing with Sarvam"
  );

  const original = useBatch
    ? await transcribeBatch(client, filePath, storedName, workDir, "transcribe")
    : await transcribeRest(client, filePath, storedName, "transcribe");

  if (!original.transcript.trim()) {
    throw new Error("Sarvam returned an empty transcript for this file.");
  }

  if (!useBatch) {
    notes.push("Clips of 30 seconds or less use the short REST API, which does not return speaker labels.");
  }

  let englishTranscript: string | null = null;
  if (needsEnglishTranslation(original.languageCode, original.transcript)) {
    emit(onEvent, index, file.name, "translating", "Translating the call into English");
    englishTranscript = await translateToEnglish(
      client,
      filePath,
      storedName,
      workDir,
      useBatch,
      original,
      notes
    );
  }

  emit(onEvent, index, file.name, "analysing", "Analysing the sales call");
  const analysisSource = englishTranscript || original.transcript;
  const analysis = await analyseCall(client, {
    fileName: file.name,
    languageName: languageName(original.languageCode),
    speakers: original.speakers,
    transcript: analysisSource,
    speakerTurns: original.speakerTurns,
  });

  return {
    fileName: file.name,
    languageCode: original.languageCode,
    languageName: languageName(original.languageCode),
    speakers: original.speakers,
    transcript: formatTranscript(original),
    speakerTurns: original.speakerTurns,
    englishTranscript,
    analysis,
    notes,
  };
}

async function transcribeRest(
  client: SarvamAIClient,
  filePath: string,
  storedName: string,
  mode: "transcribe" | "translate"
): Promise<TranscriptPayload> {
  const response = await client.speechToText.transcribe({
    file: createReadStream(filePath),
    model: "saaras:v4",
    mode,
    language_code: "unknown",
  });
  void storedName;
  return {
    transcript: response.transcript ?? "",
    languageCode: response.language_code ?? null,
    speakerTurns: [],
    speakers: [],
  };
}

async function transcribeBatch(
  client: SarvamAIClient,
  filePath: string,
  storedName: string,
  workDir: string,
  mode: "transcribe" | "translate"
): Promise<TranscriptPayload> {
  const job = await client.speechToTextJob.createJob({
    model: "saaras:v4",
    mode,
    languageCode: "unknown",
    withDiarization: true,
  });
  await job.uploadFiles([filePath], 300);
  await job.start();
  const status = await waitForBatch(job);
  const state = status.job_state.toLowerCase();
  if (state === "failed") {
    throw new Error(status.error_message || "Sarvam batch transcription failed.");
  }

  const results = await job.getFileResults();
  const failed = results.failed.find((item) => item.file_name === storedName) ?? results.failed[0];
  if (failed) {
    throw new Error(failed.error_message || "Sarvam could not transcribe this file.");
  }
  const success =
    results.successful.find((item) => item.file_name === storedName) ?? results.successful[0];
  if (!success?.output_file) {
    throw new Error("Sarvam finished without an output transcript.");
  }

  const downloads = await client.speechToTextJob.getDownloadLinks({
    job_id: job.jobId,
    files: [success.output_file],
  });
  const url = downloads.download_urls[success.output_file]?.file_url;
  if (!url) {
    throw new Error("Sarvam did not return a download link for the transcript.");
  }
  const downloaded = await fetch(url);
  if (!downloaded.ok) {
    throw new Error("Could not download the Sarvam transcript.");
  }
  const payload = (await downloaded.json()) as {
    transcript?: string;
    language_code?: string | null;
    diarized_transcript?: {
      entries?: Array<{
        transcript?: string;
        start_time_seconds?: number;
        end_time_seconds?: number;
        speaker_id?: string;
      }>;
    };
  };

  const speakerTurns = (payload.diarized_transcript?.entries ?? [])
    .map((entry) => ({
      speakerId: String(entry.speaker_id ?? "0"),
      text: (entry.transcript ?? "").trim(),
      startSeconds: typeof entry.start_time_seconds === "number" ? entry.start_time_seconds : null,
      endSeconds: typeof entry.end_time_seconds === "number" ? entry.end_time_seconds : null,
    }))
    .filter((entry) => entry.text);

  const speakers = [...new Set(speakerTurns.map((turn) => turn.speakerId))].sort();
  void workDir;

  return {
    transcript: payload.transcript ?? speakerTurns.map((turn) => turn.text).join(" "),
    languageCode: payload.language_code ?? null,
    speakerTurns,
    speakers,
  };
}

async function waitForBatch(job: {
  getStatus: () => Promise<{ job_state: string; error_message?: string }>;
}): Promise<{ job_state: string; error_message?: string }> {
  const started = Date.now();
  const timeoutMs = 20 * 60 * 1000;
  while (true) {
    const status = await job.getStatus();
    const state = status.job_state.toLowerCase();
    if (state === "completed" || state === "failed" || state === "partiallycompleted") {
      return status;
    }
    if (Date.now() - started > timeoutMs) {
      throw new Error("Sarvam transcription timed out.");
    }
    await sleep(4000);
  }
}

async function translateToEnglish(
  client: SarvamAIClient,
  filePath: string,
  storedName: string,
  workDir: string,
  useBatch: boolean,
  original: TranscriptPayload,
  notes: string[]
): Promise<string> {
  try {
    const spoken = useBatch
      ? await transcribeBatch(client, filePath, storedName, workDir, "translate")
      : await transcribeRest(client, filePath, storedName, "translate");
    if (spoken.transcript.trim()) {
      return formatTranscript(spoken.speakerTurns.length ? spoken : { ...spoken, speakerTurns: [] });
    }
  } catch {
    notes.push("Speech translation failed, so the transcript was translated as text instead.");
  }

  return translateTranscriptText(client, original);
}

async function translateTranscriptText(
  client: SarvamAIClient,
  original: TranscriptPayload
): Promise<string> {
  const source = original.languageCode;
  if (!canTextTranslate(source) || !source) {
    throw new Error("Could not translate this transcript into English.");
  }

  if (original.speakerTurns.length) {
    const lines: string[] = [];
    for (const turn of original.speakerTurns) {
      const translated = await translateChunks(client, turn.text, source);
      lines.push(`Speaker ${turn.speakerId}: ${translated}`);
    }
    return lines.join("\n");
  }

  return translateChunks(client, original.transcript, source);
}

async function translateChunks(
  client: SarvamAIClient,
  text: string,
  sourceLanguage: string
): Promise<string> {
  const chunks = splitForTranslate(text, 1800);
  const parts: string[] = [];
  for (const chunk of chunks) {
    const response = await client.text.translate({
      input: chunk,
      source_language_code: sourceLanguage as never,
      target_language_code: "en-IN",
      model: "sarvam-translate:v1",
    });
    parts.push(response.translated_text);
  }
  return parts.join(" ").trim();
}

function splitForTranslate(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > max) {
    let cut = remaining.lastIndexOf(" ", max);
    if (cut < max * 0.5) cut = max;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function analyseCall(
  client: SarvamAIClient,
  input: {
    fileName: string;
    languageName: string;
    speakers: string[];
    transcript: string;
    speakerTurns: SpeakerTurn[];
  }
): Promise<CallAnalysis> {
  const speakerBlock = input.speakerTurns.length
    ? input.speakerTurns.map((turn) => `Speaker ${turn.speakerId}: ${turn.text}`).join("\n")
    : input.transcript;

  const messages = [
    {
      role: "system" as const,
      content:
        "You analyse sales-call transcripts for a salesperson. Reply with JSON only. Be concrete and practical. If a field is unknown, say so briefly rather than inventing facts.",
    },
    {
      role: "user" as const,
      content: [
        `File: ${input.fileName}`,
        `Detected language: ${input.languageName}`,
        `Speakers: ${input.speakers.length ? input.speakers.join(", ") : "not labelled"}`,
        "",
        "Transcript:",
        speakerBlock.slice(0, 100_000),
      ].join("\n"),
    },
  ];

  let content: string | undefined;
  try {
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.2,
      max_tokens: 2048,
      reasoning_effort: "low",
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "sales_call_analysis",
          strict: true,
          schema: ANALYSIS_SCHEMA as unknown as Record<string, unknown>,
        },
      },
      messages,
    });
    content = "choices" in response ? response.choices?.[0]?.message?.content : undefined;
  } catch {
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.2,
      max_tokens: 2048,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages,
    });
    content = "choices" in response ? response.choices?.[0]?.message?.content : undefined;
  }

  if (!content) {
    throw new Error("Sarvam analysis returned no text.");
  }
  return parseAnalysis(content);
}

function parseAnalysis(content: string): CallAnalysis {
  const jsonText = extractJson(content);
  const parsed = JSON.parse(jsonText) as Partial<CallAnalysis>;
  return {
    summary: asString(parsed.summary),
    customerNeeds: asStringArray(parsed.customerNeeds),
    objections: asStringArray(parsed.objections),
    sentiment: asString(parsed.sentiment),
    likelyOutcome: asString(parsed.likelyOutcome),
    nextSteps: asStringArray(parsed.nextSteps),
  };
}

function extractJson(content: string): string {
  const trimmed = content.trim();
  if (trimmed.startsWith("{")) return trimmed;
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  throw new Error("Sarvam analysis was not valid JSON.");
}

function asString(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "Not stated";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatTranscript(payload: TranscriptPayload): string {
  if (!payload.speakerTurns.length) return payload.transcript.trim();
  return payload.speakerTurns
    .map((turn) => `Speaker ${turn.speakerId}: ${turn.text}`)
    .join("\n");
}

function emit(
  onEvent: ProgressFn,
  index: number,
  fileName: string,
  stage: CallStage,
  message: string
) {
  onEvent({ type: "file", index, fileName, stage, message });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function readUploadedFiles(
  form: FormData
): Promise<{ name: string; type: string; bytes: Buffer }[]> {
  const entries = form.getAll("files");
  const files: { name: string; type: string; bytes: Buffer }[] = [];
  for (const entry of entries) {
    if (!(entry instanceof File)) continue;
    const bytes = Buffer.from(await entry.arrayBuffer());
    files.push({ name: entry.name || "audio", type: entry.type || "", bytes });
  }
  return files;
}
