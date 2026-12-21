"use client";

import { useCallback, useEffect, useState } from "react";

type Delivery = {
  id: string;
  createdAt: string;
  kind: string;
  periodLabel: string;
  directorName: string;
  phoneMasked: string;
  status: string;
  error: string | null;
  dryRunPath: string | null;
};

type StatusPayload = {
  whatsapp: {
    sendEnabled: boolean;
    schedulerEnabled: boolean;
    credentialsPresent: boolean;
    dailySendAt: string;
    weeklySendAt: string;
    monthlySendAt: string;
    liveSendBlockedReasons: string[];
    templates: { daily: string; weekly: string; monthly: string };
  };
  scorecardAvailable: boolean;
  scorecardReason: string | null;
  directors: Array<{
    id: string;
    name: string;
    phone: string;
    optedIn: boolean;
    reports: string[];
    blockReason: string | null;
  }>;
  deliveries: Delivery[];
  failures: Delivery[];
};

export function WhatsAppReportsPanel() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/calls/whatsapp/status");
    if (!response.ok) throw new Error("Could not load WhatsApp report status.");
    setStatus((await response.json()) as StatusPayload);
  }, []);

  useEffect(() => {
    refresh().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load WhatsApp report status.");
    });
  }, [refresh]);

  async function runDryRun(kind: "daily" | "weekly" | "monthly") {
    setBusy(kind);
    setError(null);
    try {
      const response = await fetch("/api/calls/whatsapp/dry-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      if (!response.ok) throw new Error("Dry-run failed.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dry-run failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="calls-whatsapp" aria-labelledby="whatsapp-heading">
      <h2 id="whatsapp-heading">WhatsApp director reports</h2>
      <p className="calls-lead">
        Daily, weekly, and monthly scorecard reports can be sent through the WhatsApp
        Business Cloud API. Sending stays off until credentials, approved templates, and
        director opt-ins exist. A dry-run writes the payload locally and does not contact
        Meta.
      </p>

      {error && <p className="calls-error">{error}</p>}

      {!status ? (
        <p>Checking WhatsApp report status…</p>
      ) : (
        <>
          <div
            className={`calls-key ${status.whatsapp.sendEnabled ? "" : "calls-key--missing"}`}
          >
            <strong>
              {status.whatsapp.sendEnabled ? "Live sending is on" : "Live sending is off"}
            </strong>
            <p>
              Scheduler: {status.whatsapp.schedulerEnabled ? "on" : "off"}. Daily{" "}
              {status.whatsapp.dailySendAt}, weekly {status.whatsapp.weeklySendAt}, monthly{" "}
              {status.whatsapp.monthlySendAt}.
            </p>
            {status.scorecardReason && (
              <p className="calls-progress">{status.scorecardReason}</p>
            )}
            {status.whatsapp.liveSendBlockedReasons.length > 0 && (
              <ul className="calls-notes">
                {status.whatsapp.liveSendBlockedReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="calls-actions">
            {(["daily", "weekly", "monthly"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                disabled={Boolean(busy)}
                onClick={() => runDryRun(kind)}
              >
                {busy === kind ? "Writing…" : `Dry-run ${kind}`}
              </button>
            ))}
          </div>

          <h3>Directors</h3>
          {status.directors.length === 0 ? (
            <p>No directors listed in config/whatsapp-directors.json.</p>
          ) : (
            <ul className="calls-files">
              {status.directors.map((director) => (
                <li key={director.id}>
                  <div>
                    <strong>{director.name}</strong>
                    <span>
                      {director.phone} · {director.reports.join(", ")}
                    </span>
                  </div>
                  <p className={director.blockReason ? "calls-error" : undefined}>
                    {director.optedIn ? "Opted in" : "Not opted in"}
                    {director.blockReason ? ` — ${director.blockReason}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <h3>Failed or blocked sends</h3>
          {status.failures.length === 0 ? (
            <p>No failed or blocked sends recorded.</p>
          ) : (
            <ul className="calls-files">
              {status.failures.map((row) => (
                <li key={row.id}>
                  <div>
                    <strong>
                      {row.kind} · {row.directorName}
                    </strong>
                    <span>
                      {row.periodLabel} · {row.phoneMasked}
                    </span>
                  </div>
                  <p className="calls-error">{row.error || row.status}</p>
                </li>
              ))}
            </ul>
          )}

          <h3>Recent delivery status</h3>
          {status.deliveries.length === 0 ? (
            <p>No delivery records yet. Run a dry-run to write a local payload.</p>
          ) : (
            <ul className="calls-files">
              {status.deliveries.map((row) => (
                <li key={row.id}>
                  <div>
                    <strong>
                      {row.kind} · {row.directorName}
                    </strong>
                    <span>
                      {row.status} · {row.periodLabel}
                    </span>
                  </div>
                  <p className={row.status === "failed" || row.status === "blocked" ? "calls-error" : undefined}>
                    {row.error || row.dryRunPath || row.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
