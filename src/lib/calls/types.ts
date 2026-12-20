export type CallStage =
  | "queued"
  | "preparing"
  | "transcribing"
  | "translating"
  | "analysing"
  | "done"
  | "error";

export type SpeakerTurn = {
  speakerId: string;
  text: string;
  startSeconds: number | null;
  endSeconds: number | null;
};

export type CallAnalysis = {
  summary: string;
  customerNeeds: string[];
  objections: string[];
  sentiment: string;
  likelyOutcome: string;
  nextSteps: string[];
};

export type CallResult = {
  fileName: string;
  languageCode: string | null;
  languageName: string;
  speakers: string[];
  transcript: string;
  speakerTurns: SpeakerTurn[];
  englishTranscript: string | null;
  analysis: CallAnalysis;
  notes: string[];
};

export type CallEvent =
  | { type: "file"; index: number; fileName: string; stage: CallStage; message: string }
  | { type: "result"; index: number; result: CallResult }
  | { type: "error"; index: number; fileName: string; message: string }
  | { type: "done" };
