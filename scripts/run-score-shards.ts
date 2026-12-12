/**
 * Launch up to SHARD_COUNT shard scorers with bounded concurrency.
 *
 * Ollama on this host typically serves one (sometimes few) parallel slots;
 * launching 50 processes at once only queues on the model. We still create
 * all 50 shard jobs and run CONCURRENCY of them live.
 *
 *   npx tsx scripts/run-score-shards.ts
 *   npx tsx scripts/run-score-shards.ts --concurrency=2
 *   npx tsx scripts/run-score-shards.ts --shards=0,1,2 --skip-calib
 *   npx tsx scripts/run-score-shards.ts --status
 */
import { spawn } from "child_process";
import { createReadStream, existsSync, mkdirSync, openSync, writeFileSync } from "fs";
import { join } from "path";
import { createInterface } from "readline";
import { OLLAMA_MODEL, SCORES_DIR, SHARD_COUNT, shardFile, calibFile } from "./score-shard-config";

function parseArgs() {
  const c = process.argv.find((a) => a.startsWith("--concurrency="));
  const s = process.argv.find((a) => a.startsWith("--shards="));
  const concurrency = c ? Number(c.split("=")[1]) : Math.min(4, SHARD_COUNT);
  let shards = Array.from({ length: SHARD_COUNT }, (_, i) => i);
  if (s) {
    shards = s
      .split("=")[1]
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < SHARD_COUNT);
  }
  return {
    concurrency: Math.max(1, concurrency),
    shards,
    skipCalib: process.argv.includes("--skip-calib"),
    calibOnly: process.argv.includes("--calib-only"),
    indieOnly: process.argv.includes("--indie-only"),
    statusOnly: process.argv.includes("--status"),
  };
}

async function countLines(path: string): Promise<number> {
  if (!existsSync(path)) return 0;
  let n = 0;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.trim()) n++;
  }
  return n;
}

async function printStatus() {
  mkdirSync(SCORES_DIR, { recursive: true });
  const rows = [];
  for (let i = 0; i < SHARD_COUNT; i++) {
    const main = await countLines(shardFile(i));
    const calib = await countLines(calibFile(i));
    rows.push({ shard: i, main, calib });
  }
  const totalMain = rows.reduce((s, r) => s + r.main, 0);
  const withMain = rows.filter((r) => r.main > 0).length;
  console.log(
    JSON.stringify(
      {
        model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
        shardsExpected: SHARD_COUNT,
        shardsWithOutput: withMain,
        totalMainLines: totalMain,
        perShard: rows,
      },
      null,
      2
    )
  );
}

function runShard(
  shard: number,
  opts: { skipCalib: boolean; calibOnly: boolean; indieOnly: boolean }
): Promise<{ shard: number; code: number }> {
  return new Promise((resolve) => {
    const args = ["tsx", "scripts/score-shard.ts", `--shard=${shard}`];
    if (opts.skipCalib) args.push("--skip-calib");
    if (opts.calibOnly) args.push("--calib-only");
    if (opts.indieOnly) args.push("--indie-only");
    mkdirSync(join(SCORES_DIR, "logs"), { recursive: true });
    const logPath = join(SCORES_DIR, "logs", `shard-${String(shard).padStart(2, "0")}.log`);
    const out = openSync(logPath, "a");
    const child = spawn("npx", args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        OLLAMA_MODEL: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
      },
      stdio: ["ignore", out, out],
    });
    child.on("exit", (code) => resolve({ shard, code: code ?? 1 }));
  });
}

async function main() {
  const opts = parseArgs();
  mkdirSync(SCORES_DIR, { recursive: true });
  if (opts.statusOnly) {
    await printStatus();
    return;
  }

  const meta = {
    startedAt: new Date().toISOString(),
    model: process.env.OLLAMA_MODEL || OLLAMA_MODEL,
    concurrency: opts.concurrency,
    shards: opts.shards,
    skipCalib: opts.skipCalib,
    calibOnly: opts.calibOnly,
    indieOnly: opts.indieOnly,
    note:
      "Requested 50 parallel scorers; this host runs a bounded pool because Ollama serves limited parallel slots on 4 CPUs. Effective live workers = concurrency (default 2).",
  };
  writeFileSync(join(SCORES_DIR, "launcher-meta.json"), JSON.stringify(meta, null, 2));
  console.log(JSON.stringify(meta, null, 2));

  const queue = [...opts.shards];
  const results: Array<{ shard: number; code: number }> = [];
  let live = 0;

  await new Promise<void>((resolve) => {
    const kick = () => {
      while (live < opts.concurrency && queue.length) {
        const shard = queue.shift()!;
        live++;
        console.log(`[launcher] start shard ${shard} (live=${live} queued=${queue.length})`);
        runShard(shard, opts).then((r) => {
          results.push(r);
          live--;
          console.log(`[launcher] done shard ${r.shard} code=${r.code} (live=${live} queued=${queue.length})`);
          if (queue.length === 0 && live === 0) resolve();
          else kick();
        });
      }
    };
    kick();
    if (queue.length === 0 && live === 0) resolve();
  });

  writeFileSync(
    join(SCORES_DIR, "launcher-results.json"),
    JSON.stringify({ finishedAt: new Date().toISOString(), results }, null, 2)
  );
  const failed = results.filter((r) => r.code !== 0);
  console.log(`[launcher] finished ok=${results.length - failed.length} fail=${failed.length}`);
  if (failed.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
