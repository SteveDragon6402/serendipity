/**
 * Launch SPOT_CHECK_AGENTS checkers with bounded concurrency (after merge).
 *
 *   npx tsx scripts/run-spot-checks.ts
 *   npx tsx scripts/run-spot-checks.ts --concurrency=2
 *   npx tsx scripts/run-spot-checks.ts --aggregate-only
 */
import { spawn } from "child_process";
import { mkdirSync, openSync, writeFileSync } from "fs";
import { join } from "path";
import { OLLAMA_MODEL, SCORES_DIR, SPOT_CHECK_AGENTS } from "./score-shard-config";

function concurrency() {
  const c = process.argv.find((a) => a.startsWith("--concurrency="));
  return c ? Math.max(1, Number(c.split("=")[1])) : 2;
}

function runChecker(checker: number): Promise<{ checker: number; code: number }> {
  return new Promise((resolve) => {
    mkdirSync(join(SCORES_DIR, "logs"), { recursive: true });
    const logPath = join(SCORES_DIR, "logs", `spot-${String(checker).padStart(2, "0")}.log`);
    const out = openSync(logPath, "a");
    const child = spawn(
      "npx",
      ["tsx", "scripts/spot-check.ts", `--checker=${checker}`],
      {
        cwd: process.cwd(),
        env: { ...process.env, OLLAMA_MODEL: process.env.OLLAMA_MODEL || OLLAMA_MODEL },
        stdio: ["ignore", out, out],
      }
    );
    child.on("exit", (code) => resolve({ checker, code: code ?? 1 }));
  });
}

async function main() {
  mkdirSync(SCORES_DIR, { recursive: true });
  if (process.argv.includes("--aggregate-only")) {
    const child = spawn("npx", ["tsx", "scripts/spot-check.ts", "--aggregate"], {
      cwd: process.cwd(),
      stdio: "inherit",
    });
    await new Promise<void>((resolve, reject) => {
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`agg ${code}`))));
    });
    return;
  }

  const conc = concurrency();
  const queue = Array.from({ length: SPOT_CHECK_AGENTS }, (_, i) => i);
  const results: Array<{ checker: number; code: number }> = [];
  let live = 0;

  writeFileSync(
    join(SCORES_DIR, "spot-launcher-meta.json"),
    JSON.stringify(
      {
        startedAt: new Date().toISOString(),
        checkers: SPOT_CHECK_AGENTS,
        concurrency: conc,
        model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
      },
      null,
      2
    )
  );

  await new Promise<void>((resolve) => {
    const kick = () => {
      while (live < conc && queue.length) {
        const checker = queue.shift()!;
        live++;
        console.log(`[spot-launcher] start checker ${checker} (live=${live})`);
        runChecker(checker).then((r) => {
          results.push(r);
          live--;
          console.log(`[spot-launcher] done checker ${r.checker} code=${r.code}`);
          if (queue.length === 0 && live === 0) resolve();
          else kick();
        });
      }
    };
    kick();
  });

  const agg = spawn("npx", ["tsx", "scripts/spot-check.ts", "--aggregate"], {
    cwd: process.cwd(),
    stdio: "inherit",
  });
  await new Promise<void>((resolve, reject) => {
    agg.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`agg ${code}`))));
  });

  writeFileSync(
    join(SCORES_DIR, "spot-launcher-results.json"),
    JSON.stringify({ finishedAt: new Date().toISOString(), results }, null, 2)
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
