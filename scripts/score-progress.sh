#!/usr/bin/env bash
# Quick pulse for the 50-shard scorer.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/scores
lines=$(find data/scores -name 'shard-*.jsonl' -print0 2>/dev/null | xargs -0 cat 2>/dev/null | grep -c . || true)
shards=$(find data/scores -name 'shard-*.jsonl' -size +0c | wc -l | tr -d ' ')
live=$(ps -eo cmd | grep -c '[s]cripts/score-shard.ts' || true)
echo "{\"mainLines\":${lines:-0},\"nonEmptyShards\":${shards:-0},\"liveShardProcs\":${live:-0},\"at\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"
sqlite3 data/serendipity.db "SELECT CASE WHEN indie=1 THEN 'indie' ELSE 'mainstream' END, scoring_method, COUNT(*) FROM books GROUP BY 1,2;"
