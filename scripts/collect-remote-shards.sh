#!/usr/bin/env bash
# Pull shard JSONL from remote scorer branches into data/scores/
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/scores
git fetch origin --prune
mapfile -t branches < <(git ls-remote --heads origin | awk '{print $2}' | sed 's#refs/heads/##' | grep -E 'cursor/' || true)
for b in "${branches[@]}"; do
  [[ "$b" == "cursor/serendipity-indie-recs-dca1" ]] && continue
  for i in $(seq -w 0 49); do
    for kind in shard calib-shard; do
      f="data/scores/${kind}-${i}.jsonl"
      if git cat-file -e "origin/${b}:${f}" 2>/dev/null; then
        git show "origin/${b}:${f}" > "$f"
        echo "collected $f from $b"
      fi
    done
  done
done
wc -l data/scores/shard-*.jsonl 2>/dev/null | tail -5 || true
