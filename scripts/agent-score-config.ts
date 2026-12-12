/**
 * Agent self-scoring fleet (no Ollama).
 * 20 scorers × shards; identical rubric for all.
 */
export const AGENT_SCORER_COUNT = 20;
export const SPOT_CHECK_AGENTS = 20;
export const SCORES_DIR = "data/scores";
export const AGENT_SCORES_DIR = "data/scores/agent";
export const BATCH_SIZE = 10;

export const CALIB_VIBE_TOLERANCE = 12;
export const SPOT_VIBE_TOLERANCE = 15;
export const SPOT_CHECK_FRACTION = 0.025;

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

export function shardOfId(id: string, shards = AGENT_SCORER_COUNT): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % shards;
}

export function agentShardFile(shard: number): string {
  return `${AGENT_SCORES_DIR}/agent-shard-${String(shard).padStart(2, "0")}.jsonl`;
}

export function agentCalibFile(shard: number): string {
  return `${AGENT_SCORES_DIR}/agent-calib-${String(shard).padStart(2, "0")}.jsonl`;
}

export function agentInputFile(shard: number): string {
  return `${AGENT_SCORES_DIR}/input-shard-${String(shard).padStart(2, "0")}.json`;
}

export function agentSpotFile(checker: number): string {
  return `${AGENT_SCORES_DIR}/agent-spot-${String(checker).padStart(2, "0")}.jsonl`;
}
