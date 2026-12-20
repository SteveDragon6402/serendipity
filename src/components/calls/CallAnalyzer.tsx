"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CallEvent, CallResult, CallStage } from "@/lib/calls/types";

type FileState = {
  id: string;
  file: File;
  stage: CallStage | "idle";
  message: string;
  result: CallResult | null;
  error: string | null;
};

const ACCEPT = ".wav,.mp3,.m4a,.aac,.ogg,.opus,.flac,.webm,.wma,.amr,.aiff,.aif,.mp4,audio/*";

export function CallAnalyzer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const [items, setItems] = useState<FileState[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/calls/config")
      .then((res) => res.json())
      .then((data: { configured?: boolean; message?: string | null }) => {
        if (cancelled) return;
        setConfigured(Boolean(data.configured));
        setKeyMessage(data.message ?? null);
      })
      .catch(() => {
        if (cancelled) return;
        setConfigured(false);
        setKeyMessage("Could not check whether SARVAM_API_KEY is set.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const canAnalyse = Boolean(configured) && items.length > 0 && !busy;

  function addFiles(list: FileList | File[]) {
    const next = Array.from(list);
    setFormError(null);
    setItems((current) => {
      const room = Math.max(0, 20 - current.length);
      const accepted = next.slice(0, room).map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        file,
        stage: "idle" as const,
        message: "Ready",
        result: null,
        error: null,
      }));
      if (next.length > room) {
        setFormError("You can analyse at most 20 files at a time.");
      }
      return [...current, ...accepted];
    });
  }

  async function analyse() {
    if (!canAnalyse) return;
    setBusy(true);
    setFormError(null);
    setItems((current) =>
      current.map((item) => ({
        ...item,
        stage: "queued",
        message: "Waiting",
        result: null,
        error: null,
      }))
    );

    const body = new FormData();
    for (const item of items) body.append("files", item.file);

    try {
      const response = await fetch("/api/calls/analyze", { method: "POST", body });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "The analysis request failed.");
      }
      if (!response.body) throw new Error("The server did not stream progress.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          applyEvent(JSON.parse(line) as CallEvent);
        }
      }
      if (buffer.trim()) applyEvent(JSON.parse(buffer) as CallEvent);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The analysis request failed.");
    } finally {
      setBusy(false);
    }
  }

  function applyEvent(event: CallEvent) {
    if (event.type === "file") {
      setItems((current) =>
        current.map((item, index) =>
          index === event.index
            ? { ...item, stage: event.stage, message: event.message, error: null }
            : item
        )
      );
      return;
    }
    if (event.type === "result") {
      setItems((current) =>
        current.map((item, index) =>
          index === event.index
            ? { ...item, result: event.result, stage: "done", message: "Finished", error: null }
            : item
        )
      );
      return;
    }
    if (event.type === "error" && event.index >= 0) {
      setItems((current) =>
        current.map((item, index) =>
          index === event.index
            ? { ...item, stage: "error", message: "Failed", error: event.message }
            : item
        )
      );
      return;
    }
    if (event.type === "error") {
      setFormError(event.message);
    }
  }

  const missingKey = configured === false;

  const statusLabel = useMemo(() => {
    if (configured === null) return "Checking for a Sarvam key…";
    if (missingKey) return "Sarvam key missing";
    return "Sarvam key loaded";
  }, [configured, missingKey]);

  return (
    <main className="calls-page">
      <header className="calls-header">
        <p className="calls-kicker">Local tool</p>
        <h1>Sales call analysis</h1>
        <p className="calls-lead">
          Upload one or more call recordings. Each file gets a transcript and a short sales
          readout. Indian-language calls are transcribed with Sarvam, then translated into
          English when needed.
        </p>
      </header>

      <section
        className={`calls-key ${missingKey ? "calls-key--missing" : ""}`}
        aria-live="polite"
      >
        <strong>{statusLabel}</strong>
        {missingKey ? (
          <p>
            {keyMessage ||
              "SARVAM_API_KEY is not set. Put the key in the .env file in the project root, then restart the app."}
          </p>
        ) : (
          <p>Speech-to-text, translation, and analysis all use the same SARVAM_API_KEY.</p>
        )}
      </section>

      <section
        className="calls-drop"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          accept={ACCEPT}
          multiple
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <p>Drop wav, mp3, m4a, or similar audio here.</p>
        <button type="button" onClick={() => inputRef.current?.click()}>
          Choose audio files
        </button>
      </section>

      {items.length > 0 && (
        <ul className="calls-files">
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.file.name}</strong>
                <span>{formatBytes(item.file.size)}</span>
              </div>
              <p className={`calls-stage calls-stage--${item.stage}`}>{item.message}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="calls-actions">
        <button type="button" disabled={!canAnalyse} onClick={analyse}>
          {busy ? "Working…" : "Analyse calls"}
        </button>
        <button
          type="button"
          className="calls-secondary"
          disabled={busy || items.length === 0}
          onClick={() => setItems([])}
        >
          Clear
        </button>
      </div>

      {formError && <p className="calls-error">{formError}</p>}

      {items
        .filter((item) => item.stage !== "idle")
        .map((item) => (
          <article key={`${item.id}-result`} className="calls-result">
            <h2>{item.file.name}</h2>
            {item.error && <p className="calls-error">{item.error}</p>}
            {!item.result && !item.error && (
              <p className="calls-progress">{item.message}</p>
            )}
            {item.result && <ResultView result={item.result} />}
          </article>
        ))}
    </main>
  );
}

function ResultView({ result }: { result: CallResult }) {
  return (
    <div className="calls-result-body">
      <dl className="calls-meta">
        <div>
          <dt>Language</dt>
          <dd>
            {result.languageName}
            {result.languageCode ? ` (${result.languageCode})` : ""}
          </dd>
        </div>
        <div>
          <dt>Speakers</dt>
          <dd>{result.speakers.length ? result.speakers.join(", ") : "Not labelled"}</dd>
        </div>
      </dl>

      {result.notes.length > 0 && (
        <ul className="calls-notes">
          {result.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      <section>
        <h3>Transcript</h3>
        <pre>{result.transcript}</pre>
      </section>

      {result.englishTranscript && (
        <section>
          <h3>English translation</h3>
          <pre>{result.englishTranscript}</pre>
        </section>
      )}

      <section>
        <h3>Analysis</h3>
        <p>
          <strong>Summary. </strong>
          {result.analysis.summary}
        </p>
        <ListBlock title="Customer needs" items={result.analysis.customerNeeds} />
        <ListBlock title="Objections" items={result.analysis.objections} />
        <p>
          <strong>Sentiment. </strong>
          {result.analysis.sentiment}
        </p>
        <p>
          <strong>Likely outcome. </strong>
          {result.analysis.likelyOutcome}
        </p>
        <ListBlock title="Suggested next steps" items={result.analysis.nextSteps} />
      </section>
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <strong>{title}</strong>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>None noted.</p>
      )}
    </div>
  );
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
