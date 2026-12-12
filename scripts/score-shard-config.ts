/**
 * Shared constants for parallel shard scoring + spot-check.
 * ALL scorers MUST use this config so scores stay comparable.
 */
export const SHARD_COUNT = 50;
export const SPOT_CHECK_AGENTS = 20;
export const OLLAMA_MODEL = "qwen2.5:7b";
export const OLLAMA_TEMPERATURE = 0.2;
export const SCORES_DIR = "data/scores";

/** Spot-check samples ~2.5% of books overall, covering every shard. */
export const SPOT_CHECK_FRACTION = 0.025;

/** Max mean absolute vibe delta (0–100 scale) before a shard is flagged. */
export const CALIB_VIBE_TOLERANCE = 12;
export const SPOT_VIBE_TOLERANCE = 15;

/** ~20 shared anchor titles — scored by every shard for calibration. */
export const ANCHOR_TITLES = [
  "Normal People",
  "The Secret History",
  "A Little Life",
  "Project Hail Mary",
  "Pride and Prejudice",
  "The Great Gatsby",
  "The Road",
  "Conversations with Friends",
  "Flights",
  "Drive Your Plow Over the Bones of the Dead",
  "My Year of Rest and Relaxation",
  "The Vegetarian",
  "Second Place",
  "Outline",
  "Autobiography of Red",
  "Never Did the Fire",
  "The Study Circle",
  "Event Horizon",
  "The Delivery",
  "Die My Love",
] as const;

export function shardOfId(id: string, shards = SHARD_COUNT): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % shards;
}

export function shardFile(shard: number): string {
  return `${SCORES_DIR}/shard-${String(shard).padStart(2, "0")}.jsonl`;
}

export function calibFile(shard: number): string {
  return `${SCORES_DIR}/calib-shard-${String(shard).padStart(2, "0")}.jsonl`;
}

export function spotFile(checker: number): string {
  return `${SCORES_DIR}/spot-check-${String(checker).padStart(2, "0")}.jsonl`;
}
