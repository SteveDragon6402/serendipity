import { dispatchDirectorReports } from "../src/lib/whatsapp/dispatch";
import type { ReportKind } from "../src/lib/calls/reports/types";

const kindArg = (process.argv[2] ?? "daily") as ReportKind;
const kinds: ReportKind[] = ["daily", "weekly", "monthly"];

async function main() {
  const selected = kinds.includes(kindArg) ? [kindArg] : kinds;
  for (const kind of selected) {
    const result = await dispatchDirectorReports(kind, new Date());
    console.log(
      JSON.stringify(
        {
          kind: result.kind,
          sendEnabled: result.sendEnabled,
          liveSendAttempted: result.liveSendAttempted,
          scorecardAvailable: result.scorecardAvailable,
          records: result.records.map((row) => ({
            directorId: row.directorId,
            status: row.status,
            error: row.error,
            dryRunPath: row.dryRunPath,
          })),
        },
        null,
        2
      )
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
