"use client";

import { useCallback, useEffect, useState } from "react";

type Report = {
  kind: string;
  period: { label: string; startIst: string; endIst: string };
  complete: boolean;
  incompleteReason: string | null;
  callsAnalysed: number;
  enquiries: number;
  newPregnancyDelivery: number;
  newCallers: number;
  returningCallers: number;
  booked: number;
  bookingRate: string;
  handledWell: { yes: number; partial: number; no: number };
  followUpNeeded: number;
  flaggedForReview: number;
  missedCalls: number | string;
  missedReturned: number | string;
  attended: number | string;
  showRate: string | null;
  commentary: string;
  actions: string[];
  importantCalls: string[];
  previousPeriod: { label: string; callsAnalysed: number; bookingRate: string } | null;
};

export function DirectorReportsPanel() {
  const [kind, setKind] = useState<"daily" | "weekly" | "monthly">("daily");
  const [report, setReport] = useState<Report | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [collectorMessage, setCollectorMessage] = useState<string | null>(null);

  const load = useCallback(async (nextKind: "daily" | "weekly" | "monthly") => {
    const response = await fetch(`/api/calls/reports?kind=${nextKind}`);
    if (!response.ok) throw new Error("Could not load the director report.");
    const data = (await response.json()) as { report: Report; workbookNote?: string };
    setReport(data.report);
    setNote(data.workbookNote ?? null);
  }, []);

  useEffect(() => {
    load(kind).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load the director report.");
    });
  }, [kind, load]);

  async function runCollector() {
    setCollectorMessage("Collecting…");
    const response = await fetch("/api/calls/collector", { method: "POST" });
    const data = (await response.json()) as { run?: { ok: boolean; error: string | null; stored: number } };
    if (!data.run?.ok) {
      setCollectorMessage(data.run?.error || "Collector failed.");
      return;
    }
    setCollectorMessage(`Collector stored ${data.run.stored} calls.`);
    await load(kind);
  }

  return (
    <section className="calls-whatsapp" aria-labelledby="director-heading">
      <h2 id="director-heading">Director reports</h2>
      <p className="calls-lead">
        High-level Daily, Weekly, and Monthly reports from stored calls for the period.
        The granular call log stays in history and can be exported separately.
      </p>
      {note && <p className="calls-progress">{note}</p>}
      {error && <p className="calls-error">{error}</p>}
      <div className="calls-actions">
        {(["daily", "weekly", "monthly"] as const).map((item) => (
          <button key={item} type="button" onClick={() => setKind(item)}>
            {item}
          </button>
        ))}
        <a className="calls-secondary" href={`/api/calls/export?kind=${kind}`}>
          Export period call log
        </a>
        <button type="button" className="calls-secondary" onClick={runCollector}>
          Run collector
        </button>
      </div>
      {collectorMessage && <p>{collectorMessage}</p>}
      {report && (
        <div className="calls-result">
          <h3>
            {report.kind} · {report.period.label}
          </h3>
          {!report.complete && <p className="calls-error">{report.incompleteReason}</p>}
          <dl className="calls-meta">
            <div>
              <dt>Calls analysed</dt>
              <dd>{report.callsAnalysed}</dd>
            </div>
            <div>
              <dt>Enquiries</dt>
              <dd>{report.enquiries}</dd>
            </div>
            <div>
              <dt>New pregnancy/delivery</dt>
              <dd>{report.newPregnancyDelivery}</dd>
            </div>
            <div>
              <dt>New / returning</dt>
              <dd>
                {report.newCallers} / {report.returningCallers}
              </dd>
            </div>
            <div>
              <dt>Booked / booking rate</dt>
              <dd>
                {report.booked} / {report.bookingRate}
              </dd>
            </div>
            <div>
              <dt>Handled well yes/partial/no</dt>
              <dd>
                {report.handledWell.yes}/{report.handledWell.partial}/{report.handledWell.no}
              </dd>
            </div>
            <div>
              <dt>Follow-up / flagged</dt>
              <dd>
                {report.followUpNeeded} / {report.flaggedForReview}
              </dd>
            </div>
            <div>
              <dt>Missed / returned</dt>
              <dd>
                {String(report.missedCalls)} / {String(report.missedReturned)}
              </dd>
            </div>
          </dl>
          {report.previousPeriod && (
            <p>
              Previous {report.previousPeriod.label}: {report.previousPeriod.callsAnalysed} calls,
              booking rate {report.previousPeriod.bookingRate}.
            </p>
          )}
          {report.kind === "monthly" && <p>Show rate: {report.showRate ?? "not available"}</p>}
          <p>{report.commentary}</p>
          {report.actions.length > 0 && (
            <ul>
              {report.actions.map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>
          )}
          {report.importantCalls.length > 0 && (
            <>
              <h3>Important calls</h3>
              <ul>
                {report.importantCalls.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}
