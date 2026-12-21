import { runCollector } from "../src/lib/calls/collector/run";

async function main() {
  const run = await runCollector();
  console.log(JSON.stringify(run, null, 2));
  if (!run.ok) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
