"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BookCover } from "@/components/book/BookCover";
import { displayTitle } from "@/lib/recommend/similarity";
import type { CameraState, TreeNode } from "./types";
import {
  branchDelay,
  springSettle,
  springSoft,
  tweenBranch,
} from "./motion";

type Props = {
  nodes: Record<string, TreeNode>;
  rootId: string | null;
  camera: CameraState;
  onCameraChange: (c: CameraState) => void;
  expandingId: string | null;
  onExpand: (nodeId: string) => void;
  onOpenBook: (nodeId: string) => void;
};

/**
 * Optical Well footprint — must match CSS cover sizes + meta + plus.
 * levelGap = footprint + connector corridor so edges have a visible downward run.
 */
type TreeMetrics = {
  nodeW: number;
  nodeH: number;
  coverH: number;
  coverW: number;
  metaH: number;
  plusH: number;
  stackGap: number;
  /** Vertical centre-to-centre gap between parent and child */
  levelGap: number;
  siblingGap: number;
  /** Clear air between parent plus bottom and child cover top */
  corridor: number;
  /** Hard minimum centre-to-centre gap for covers on a shared band */
  clearFloor: number;
};

function treeMetrics(): TreeMetrics {
  const w = typeof window === "undefined" ? 1200 : window.innerWidth;
  // cover CSS: 112×168 / 96×144 / 88×132 — nodeW slightly wider for title wrap
  if (w < 480) {
    const coverW = 88;
    const coverH = 132;
    const metaH = 50;
    const plusH = 26;
    const stackGap = 7;
    const corridor = 64; // slightly airier than foundation for readable edge run
    const nodeH = coverH + stackGap + metaH + stackGap + plusH;
    return {
      nodeW: 96,
      nodeH,
      coverW,
      coverH,
      metaH,
      plusH,
      stackGap,
      corridor,
      levelGap: nodeH + corridor,
      siblingGap: 148,
      clearFloor: coverW + 16,
    };
  }
  if (w < 700) {
    const coverW = 96;
    const coverH = 144;
    const metaH = 54;
    const plusH = 28;
    const stackGap = 8;
    const corridor = 68;
    const nodeH = coverH + stackGap + metaH + stackGap + plusH;
    return {
      nodeW: 108,
      nodeH,
      coverW,
      coverH,
      metaH,
      plusH,
      stackGap,
      corridor,
      levelGap: nodeH + corridor,
      siblingGap: 160,
      clearFloor: coverW + 16,
    };
  }
  const coverW = 112;
  const coverH = 168;
  const metaH = 58;
  const plusH = 30;
  const stackGap = 10;
  const corridor = 72;
  const nodeH = coverH + stackGap + metaH + stackGap + plusH;
  return {
    nodeW: 118,
    nodeH,
    coverW,
    coverH,
    metaH,
    plusH,
    stackGap,
    corridor,
    levelGap: nodeH + corridor,
    siblingGap: TREE_LAYOUT.siblingGap,
    clearFloor: coverW + 16,
  };
}

/**
 * Lineage staircase: Optical Well fans are wider than parent spacing, so
 * same-Y cousins collide. Offset by quantized parent.x — always downward.
 * Left → odd steps, right → even steps; centre stays on the canonical level.
 */
function lineageBandOffset(
  parentX: number,
  siblingGap: number,
  nodeH: number
): number {
  const band = Math.round(parentX / Math.max(siblingGap, 1));
  if (band === 0) return 0;
  const step = band < 0 ? -band * 2 - 1 : band * 2;
  return step * nodeH;
}

function overlaps(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  clearFloor: number,
  nodeH: number
): boolean {
  return Math.abs(ax - bx) < clearFloor && Math.abs(ay - by) < nodeH;
}

/**
 * Push a newly laid triad further down until it clears every existing node
 * (and keep the three children locked on one Y). Downward-only.
 */
function clearTriadAgainstForest(
  triad: Array<{ id: string; x: number; y: number }>,
  forest: Iterable<TreeNode>,
  ignoreIds: Set<string>,
  clearFloor: number,
  nodeH: number
): number {
  let y = triad[0]?.y ?? 0;
  const others = [...forest].filter((n) => !ignoreIds.has(n.id));
  for (let guard = 0; guard < 24; guard++) {
    let hit = false;
    for (const ch of triad) {
      for (const o of others) {
        if (overlaps(ch.x, y, o.x, o.y, clearFloor, nodeH)) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }
    if (!hit) break;
    y += nodeH;
  }
  return y;
}

export function TreeView({
  nodes,
  rootId,
  camera,
  onCameraChange,
  expandingId,
  onExpand,
  onOpenBook,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(
    null
  );
  const reduced = !!useReducedMotion();
  const metrics = treeMetrics();
  const list = useMemo(() => Object.values(nodes), [nodes]);
  const savedCamera = useRef<CameraState | null>(null);
  const prevCount = useRef(0);

  const edges = useMemo(() => {
    const out: Array<{ from: TreeNode; to: TreeNode }> = [];
    for (const n of list) {
      if (!n.parentId) continue;
      const p = nodes[n.parentId];
      if (p) out.push({ from: p, to: n });
    }
    return out;
  }, [list, nodes]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-node]") || target.closest("[data-plus]")) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      cx: camera.x,
      cy: camera.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!drag.current) return;
    onCameraChange({
      ...camera,
      x: drag.current.cx + (e.clientX - drag.current.x),
      y: drag.current.cy + (e.clientY - drag.current.y),
    });
  };

  const endDrag = () => {
    drag.current = null;
  };

  const onWheel = (e: ReactWheelEvent) => {
    e.preventDefault();
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const nextZoom = Math.min(
      2.1,
      Math.max(0.4, camera.zoom * (e.deltaY > 0 ? 0.92 : 1.08))
    );
    const wx = (mx - camera.x) / camera.zoom;
    const wy = (my - camera.y) / camera.zoom;
    onCameraChange({
      zoom: nextZoom,
      x: mx - wx * nextZoom,
      y: my - wy * nextZoom,
    });
  };

  const focusRoot = useCallback(() => {
    if (!rootId || !nodes[rootId] || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const n = nodes[rootId];
    const m = treeMetrics();
    const narrow = rect.width < 480;
    // Rank-2 stretches 1.28× — size zoom from the true half-span, not a flat 2.6× guess.
    const halfSpan = m.siblingGap * 1.28 + m.nodeW / 2;
    const inset = narrow ? 18 : 24;
    const zoom = narrow
      ? Math.min(0.78, Math.max(0.52, (rect.width / 2 - inset) / halfSpan))
      : 1;
    // Leave room under fixed chrome so the seed cover isn't flush with the mark.
    const focusY = narrow ? 0.14 : 0.18;
    const next = {
      zoom,
      x: rect.width / 2 - n.x * zoom,
      y: rect.height * focusY - n.y * zoom,
    };
    savedCamera.current = next;
    onCameraChange(next);
  }, [rootId, nodes, onCameraChange]);

  useEffect(() => {
    if (rootId && Object.keys(nodes).length <= 4) {
      requestAnimationFrame(focusRoot);
    }
  }, [rootId]); // eslint-disable-line react-hooks/exhaustive-deps

  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  // Soft pan when a new triad lands mostly off-screen — no hard reframe.
  // Narrow: edge-based nudge (area-fraction missed a single clipped sibling).
  useEffect(() => {
    const count = Object.keys(nodes).length;
    const grew = count > prevCount.current && count > 4;
    prevCount.current = count;
    if (!grew || !wrapRef.current) return;

    const cam = cameraRef.current;
    const rect = wrapRef.current.getBoundingClientRect();
    const all = Object.values(nodes);
    const maxDepth = Math.max(...all.map((n) => n.depth));
    const triad = all.filter((n) => n.depth === maxDepth);
    // Prefer the most recently expanded triad (deepest parents' children share a Y).
    const byY = [...triad].sort((a, b) => b.y - a.y);
    const topY = byY[0]?.y;
    const focus = byY.filter((n) => n.y === topY).slice(0, 3);
    if (focus.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of focus) {
      minX = Math.min(minX, n.x - metrics.nodeW / 2);
      maxX = Math.max(maxX, n.x + metrics.nodeW / 2);
      minY = Math.min(minY, n.y - metrics.nodeH / 2);
      maxY = Math.max(maxY, n.y + metrics.nodeH / 2);
    }
    const sx0 = minX * cam.zoom + cam.x;
    const sx1 = maxX * cam.zoom + cam.x;
    const sy0 = minY * cam.zoom + cam.y;
    const sy1 = maxY * cam.zoom + cam.y;
    const narrow = rect.width < 480;

    if (narrow) {
      const padX = 16;
      const padTop = 52;
      const padBot = 20;
      const clippedX = sx0 < padX || sx1 > rect.width - padX;
      const midY = (sy0 + sy1) / 2;
      const clippedY = midY < padTop || midY > rect.height - padBot;
      if (!clippedX && !clippedY) return;
      let dx = 0;
      let dy = 0;
      if (clippedX) {
        if (sx0 < padX) dx += padX - sx0;
        if (sx1 + dx > rect.width - padX) {
          dx -= sx1 + dx - (rect.width - padX);
        }
        if (sx0 + dx < padX && sx1 + dx > rect.width - padX) {
          dx += rect.width / 2 - (sx0 + sx1) / 2;
        }
      }
      if (clippedY) {
        const bandMid = (padTop + rect.height - padBot) / 2;
        dy += bandMid - midY;
      }
      if (dx === 0 && dy === 0) return;
      onCameraChange({ ...cam, x: cam.x + dx, y: cam.y + dy });
      return;
    }

    const visW = Math.max(0, Math.min(sx1, rect.width) - Math.max(sx0, 0));
    const visH = Math.max(0, Math.min(sy1, rect.height) - Math.max(sy0, 0));
    const area = Math.max(1, (sx1 - sx0) * (sy1 - sy0));
    const visibleFrac = (visW * visH) / area;
    if (visibleFrac >= 0.65) return;

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    onCameraChange({
      ...cam,
      x: cam.x + (rect.width * 0.5 - (cx * cam.zoom + cam.x)) * 0.45,
      y: cam.y + (rect.height * 0.55 - (cy * cam.zoom + cam.y)) * 0.45,
    });
  }, [nodes, metrics.nodeH, metrics.nodeW, onCameraChange]);

  // Esc restores the plant/focus camera without resetting the tree.
  // Skip when float/fullscreen own Escape (they mount above the tree).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".float-root, .fs-shell")) return;
      if (savedCamera.current) onCameraChange(savedCamera.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCameraChange]);

  return (
    <div
      ref={wrapRef}
      className="tree-viewport"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={onWheel}
    >
      <div
        className="tree-world"
        style={{
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
        }}
      >
        <svg className="tree-edges" aria-hidden>
          <g transform="translate(4000, 4000)">
            {edges.map(({ from, to }) => {
              // Attach just below parent plus; land just above child cover top.
              // node box = cover + gaps + meta + plus — never through art or author.
              const attachPad = 6;
              const landPad = 12;
              const x1 = from.x;
              const y1 = from.y + metrics.nodeH / 2 + attachPad;
              const x2 = to.x;
              const y2 = to.y - metrics.nodeH / 2 - landPad;
              // Vertical-first cubic: long pull along Y makes downward flow obvious
              const dy = Math.max(28, y2 - y1);
              const pull = Math.min(
                dy * 0.62,
                Math.abs(x2 - x1) * 0.18 + metrics.corridor * 0.7
              );
              const d = `M ${x1} ${y1} C ${x1} ${y1 + pull}, ${x2} ${y2 - pull * 0.85}, ${x2} ${y2}`;
              const delay = reduced ? 0 : branchDelay(to.radialRank);
              return (
                <motion.path
                  key={`${from.id}-${to.id}`}
                  d={d}
                  className="tree-edge"
                  fill="none"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    pathLength: { ...tweenBranch, delay },
                    opacity: {
                      duration: 0.55,
                      delay,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  }}
                />
              );
            })}
          </g>
        </svg>

        {list.map((n) => {
          const delay = reduced
            ? 0
            : n.parentId
              ? 0.06 + branchDelay(n.radialRank)
              : 0;
          const isExpanding = expandingId === n.id;
          const treeBusy = !!expandingId;
          const plusWaiting = treeBusy && !isExpanding && !n.expanded;
          return (
            <motion.div
              key={n.id}
              className="tree-node"
              data-node
              style={{ width: metrics.nodeW }}
              initial={
                reduced
                  ? false
                  : {
                      opacity: 0,
                      scale: 0.94,
                      y: n.y - metrics.nodeH / 2 + 12,
                    }
              }
              animate={{
                opacity: 1,
                scale: 1,
                x: n.x - metrics.nodeW / 2,
                y: n.y - metrics.nodeH / 2,
              }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      x: springSettle,
                      y: springSettle,
                      opacity: { duration: 0.45, delay },
                      scale: { ...springSettle, delay },
                    }
              }
            >
              <motion.button
                type="button"
                className="tree-node__hit"
                onClick={() => onOpenBook(n.id)}
                whileHover={reduced ? undefined : { y: -4 }}
                whileTap={reduced ? undefined : { scale: 0.985 }}
                transition={springSoft}
                aria-label={`${displayTitle(n.book.title)} by ${n.book.author}`}
              >
                <BookCover
                  title={n.book.title}
                  author={n.book.author}
                  coverUrl={n.book.coverUrl}
                  size="tree"
                />
                <span className="tree-node__meta">
                  <span className="tree-node__title">
                    {displayTitle(n.book.title)}
                  </span>
                  <span className="tree-node__author">
                    {n.book.author.replace(/\s*\(ePub\)\s*/gi, "")}
                  </span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                className={[
                  "tree-node__plus",
                  isExpanding ? "is-expanding" : "",
                  plusWaiting ? "is-waiting" : "",
                  n.expanded ? "is-grown" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                data-plus
                disabled={n.expanded || treeBusy}
                aria-busy={isExpanding || undefined}
                aria-label={
                  isExpanding
                    ? `Growing branches from ${n.book.title}`
                    : `Grow three branches from ${n.book.title}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand(n.id);
                }}
                animate={
                  isExpanding && !reduced
                    ? { opacity: 0.72, scale: 1 }
                    : { opacity: 1, scale: 1 }
                }
                whileHover={
                  reduced || n.expanded || treeBusy
                    ? undefined
                    : { scale: 1.08 }
                }
                whileTap={reduced || n.expanded || treeBusy ? undefined : { scale: 0.94 }}
                transition={springSoft}
              >
                <span
                  className="tree-node__plus-glyph"
                  aria-hidden={isExpanding || n.expanded || undefined}
                >
                  {isExpanding ? "…" : n.expanded ? "" : "+"}
                </span>
              </motion.button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export const TREE_LAYOUT = {
  /** Desktop defaults — runtime uses treeMetrics() for clear-floor */
  levelGap: 348,
  siblingGap: 176,
  nodeW: 118,
  nodeH: 276,
  corridor: 72,
};

/**
 * A on centre line; B/C fan outward — closer to centre = closer match.
 * Optional `forest` resolves cousin collisions by stepping the triad down.
 */
export function layoutChildren(
  parent: TreeNode,
  children: Array<{ radialRank: 0 | 1 | 2; id: string }>,
  forest?: Iterable<TreeNode>
): Record<string, { x: number; y: number; side: number }> {
  const m = treeMetrics();
  const slots: Record<0 | 1 | 2, number> = { 0: 0, 1: -1, 2: 1 };
  const out: Record<string, { x: number; y: number; side: number }> = {};
  // Prefer depth spread k=0.08; fall back handled by clearTriadAgainstForest.
  const spread = m.siblingGap * (1 + parent.depth * 0.08);
  const baseY =
    parent.y + m.levelGap + lineageBandOffset(parent.x, m.siblingGap, m.nodeH);

  const triad: Array<{ id: string; x: number; y: number; side: number }> = [];
  for (const ch of children) {
    const side = slots[ch.radialRank];
    const dist = Math.abs(side) === 1 && ch.radialRank === 2 ? 1.28 : 1;
    triad.push({
      id: ch.id,
      x: parent.x + side * spread * dist,
      y: baseY,
      side,
    });
  }

  let y = baseY;
  if (forest) {
    const ignore = new Set<string>([parent.id, ...children.map((c) => c.id)]);
    y = clearTriadAgainstForest(
      triad,
      forest,
      ignore,
      m.clearFloor,
      m.nodeH
    );
  }

  for (const ch of triad) {
    out[ch.id] = { x: ch.x, y, side: ch.side };
  }
  return out;
}
