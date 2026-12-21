"use client";

import { useState } from "react";

type Lookup = {
  phone: string;
  known: boolean;
  callerName: string | null;
  patientType: string;
  followUpNeeded: boolean;
  lastCall: { startedAt: string; outcome: string | null; summary: string | null; category: string | null } | null;
  previousCalls: Array<{ id: string; startedAt: string; outcome: string | null; summary: string | null }>;
};

export function CrmLookupPanel() {
  const [phone, setPhone] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setError(null);
    const response = await fetch(`/api/calls/crm?phone=${encodeURIComponent(phone)}`);
    if (!response.ok) {
      setError("Lookup failed.");
      return;
    }
    const data = (await response.json()) as { lookup: Lookup | null };
    setLookup(data.lookup);
  }

  return (
    <section className="calls-whatsapp" aria-labelledby="crm-heading">
      <h2 id="crm-heading">Caller lookup</h2>
      <p className="calls-lead">
        Search the stored call log by phone. This is a local lookup only. It is not linked
        to Zoho or another CRM. The result can be exported later.
      </p>
      <div className="calls-actions">
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Phone number"
          aria-label="Phone number"
        />
        <button type="button" onClick={search} disabled={!phone.trim()}>
          Look up
        </button>
      </div>
      {error && <p className="calls-error">{error}</p>}
      {lookup && (
        <div className="calls-result">
          <p>
            <strong>{lookup.callerName || "Name not known"}</strong> · {lookup.phone} ·{" "}
            {lookup.patientType}
            {lookup.followUpNeeded ? " · follow-up needed" : ""}
          </p>
          {lookup.lastCall ? (
            <p>
              Last call {lookup.lastCall.startedAt}: {lookup.lastCall.category || "unclassified"} ·{" "}
              {lookup.lastCall.outcome || lookup.lastCall.summary || "no outcome stored"}
            </p>
          ) : (
            <p>No stored calls for this number.</p>
          )}
          {lookup.previousCalls.length > 0 && (
            <ul>
              {lookup.previousCalls.map((call) => (
                <li key={call.id}>
                  {call.startedAt}: {call.outcome || call.summary || "no outcome stored"}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
