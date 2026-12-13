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
 * Previous NODE_H (210) was shorter than real content (~270+), so plus/meta
 * overlapped child covers and edges had almost no downward run.
 */
type TreeMetrics = {
  nodeW: number;
  nodeH: number;
  coverH: number;
  metaH: number;
  plusH: number;
  stackGap: number;
  /** Vertical centre-to-centre gap between parent and child */
  levelGap: number;
  siblingGap: number;
  /** Clear air between parent plus bottom and child cover top */
  corridor: number;
};

function treeMetrics(): TreeMetrics {
  const w = typeof window === "undefined" ? 1200 : window.innerWidth;
  // cover CSS: 112×168 / 96×144 / 88×132 — nodeW slightly wider for title wrap
  if (w < 480) {
    const coverH = 132;
    const metaH = 50;
    const plusH = 26;
    const stackGap = 7;
    const corridor = 56;
    const nodeH = coverH + stackGap + metaH + stackGap + plusH;
    return {
      nodeW: 96,
      nodeH,
      coverH,
      metaH,
      plusH,
      stackGap,
      corridor,
      levelGap: nodeH + corridor,
      siblingGap: 148, // ≥ cover 88 + 16 clear-floor; triad fits with mobile zoom
    };
  }
  if (w < 700) {
    const coverH = 144;
    const metaH = 54;
    const plusH = 28;
    const stackGap = 8;
    const corridor = 60;
    const nodeH = coverH + stackGap + metaH + stackGap + plusH;
    return {
      nodeW: 108,
      nodeH,
      coverH,
      metaH,
      plusH,
      stackGap,
      corridor,
      levelGap: nodeH + corridor,
      siblingGap: 160,
    };
  }
  const coverH = 168;
  const metaH = 58;
  const plusH = 30;
  const stackGap = 10;
  const corridor = 64;
  const nodeH = coverH + stackGap + metaH + stackGap + plusH;
  return {
    nodeW: 118,
    nodeH,
    coverH,
    metaH,
    plusH,
    stackGap,
    corridor,
    levelGap: nodeH + corridor,
    siblingGap: TREE_LAYOUT.siblingGap,
  };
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
    // Fit three sibling covers (+ padding) into the viewport width.
    const needed = m.siblingGap * 2.6;
    const zoom = narrow
      ? Math.min(0.78, Math.max(0.52, (rect.width - 24) / needed))
      : 1;
    onCameraChange({
      zoom,
      x: rect.width / 2 - n.x * zoom,
      y: rect.height * (narrow ? 0.12 : 0.18) - n.y * zoom,
    });
  }, [rootId, nodes, onCameraChange]);

  useEffect(() => {
    if (rootId && Object.keys(nodes).length <= 4) {
      requestAnimationFrame(focusRoot);
    }
  }, [rootId]); // eslint-disable-line react-hooks/exhaustive-deps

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
              // Attach below parent plus; land above child cover.
              // Never through covers or through author lines.
              const x1 = from.x;
              const y1 = from.y + metrics.nodeH / 2 + 4;
              const x2 = to.x;
              const y2 = to.y - metrics.nodeH / 2 - 10;
              // Vertical pull emphasises downward progression
              const dy = Math.max(24, y2 - y1);
              const pull = Math.min(dy * 0.55, Math.abs(x2 - x1) * 0.2 + 48);
              const d = `M ${x1} ${y1} C ${x1} ${y1 + pull}, ${x2} ${y2 - pull}, ${x2} ${y2}`;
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
                className="tree-node__plus"
                data-plus
                disabled={n.expanded || isExpanding}
                aria-label={`Grow three branches from ${n.book.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand(n.id);
                }}
                animate={
                  isExpanding && !reduced
                    ? { rotate: 90, opacity: 0.5 }
                    : { rotate: 0, opacity: 1 }
                }
                whileHover={
                  reduced || n.expanded || isExpanding
                    ? undefined
                    : { scale: 1.08 }
                }
                whileTap={reduced || n.expanded ? undefined : { scale: 0.94 }}
                transition={springSoft}
              >
                {isExpanding ? "…" : n.expanded ? "" : "+"}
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
  levelGap: 340,
  siblingGap: 176,
  nodeW: 118,
  nodeH: 276,
  corridor: 64,
};

/** A on centre line; B/C fan outward — closer to centre = closer match */
export function layoutChildren(
  parent: TreeNode,
  children: Array<{ radialRank: 0 | 1 | 2; id: string }>
): Record<string, { x: number; y: number; side: number }> {
  const m = treeMetrics();
  const y = parent.y + m.levelGap;
  const slots: Record<0 | 1 | 2, number> = { 0: 0, 1: -1, 2: 1 };
  const out: Record<string, { x: number; y: number; side: number }> = {};
  // Prefer depth spread k=0.08 (layout pick); clear-floor via siblingGap floors.
  const spread = m.siblingGap * (1 + parent.depth * 0.08);
  for (const ch of children) {
    const side = slots[ch.radialRank];
    const dist = Math.abs(side) === 1 && ch.radialRank === 2 ? 1.28 : 1;
    out[ch.id] = {
      x: parent.x + side * spread * dist,
      y,
      side,
    };
  }
  return out;
}
