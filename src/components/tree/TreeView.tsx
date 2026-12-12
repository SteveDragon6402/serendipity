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

const NODE_W = 176;
const NODE_H = 72;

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
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    onCameraChange({
      ...camera,
      x: drag.current.cx + dx,
      y: drag.current.cy + dy,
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
      2.2,
      Math.max(0.35, camera.zoom * (e.deltaY > 0 ? 0.92 : 1.08))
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
    onCameraChange({
      zoom: 1,
      x: rect.width / 2 - n.x,
      y: rect.height * 0.26 - n.y,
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
          {/* SVG canvas is offset -4000,-4000 so paths need matching translate */}
          <g transform="translate(4000, 4000)">
            {edges.map(({ from, to }) => {
              const x1 = from.x;
              const y1 = from.y + NODE_H / 2 - 4;
              const x2 = to.x;
              const y2 = to.y - NODE_H / 2 + 4;
              const midY = (y1 + y2) / 2;
              const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
              const delay = reduced ? 0 : branchDelay(to.radialRank);
              return (
                <motion.path
                  key={`${from.id}-${to.id}`}
                  d={d}
                  className={`tree-edge tree-edge--${to.branchKind || "A"}`}
                  fill="none"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    pathLength: { ...tweenBranch, delay },
                    opacity: {
                      duration: 0.35,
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
              ? 0.05 + branchDelay(n.radialRank)
              : 0;
          const isExpanding = expandingId === n.id;
          return (
            <motion.div
              key={n.id}
              className="tree-node"
              data-node
              style={{ width: NODE_W }}
              initial={
                reduced
                  ? false
                  : { opacity: 0, scale: 0.94, filter: "blur(2px)" }
              }
              animate={{
                opacity: 1,
                scale: 1,
                filter: "blur(0px)",
                x: n.x - NODE_W / 2,
                y: n.y - NODE_H / 2,
              }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      x: springSettle,
                      y: springSettle,
                      opacity: { duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] },
                      scale: { ...springSettle, delay },
                      filter: { duration: 0.45, delay },
                    }
              }
            >
              <motion.button
                type="button"
                className="tree-node__book"
                onClick={() => onOpenBook(n.id)}
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.985 }}
                transition={springSoft}
              >
                <span className="tree-node__kind">
                  {n.branchKind ? `Branch ${n.branchKind}` : "Origin"}
                </span>
                <span className="tree-node__title">{n.book.title}</span>
                <span className="tree-node__author">{n.book.author}</span>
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
                    ? { rotate: 90, opacity: 0.55 }
                    : { rotate: 0, opacity: 1 }
                }
                whileHover={
                  reduced || n.expanded || isExpanding
                    ? undefined
                    : { scale: 1.06 }
                }
                whileTap={
                  reduced || n.expanded ? undefined : { scale: 0.94 }
                }
                transition={springSoft}
              >
                {isExpanding ? "…" : n.expanded ? "·" : "+"}
              </motion.button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export const TREE_LAYOUT = {
  levelGap: 156,
  siblingGap: 220,
  nodeW: NODE_W,
  nodeH: NODE_H,
};

function siblingGap(): number {
  if (typeof window !== "undefined" && window.innerWidth < 480) return 148;
  if (typeof window !== "undefined" && window.innerWidth < 700) return 180;
  return TREE_LAYOUT.siblingGap;
}

/** A on centre line; B/C fan outward — closer to centre = closer match */
export function layoutChildren(
  parent: TreeNode,
  children: Array<{ radialRank: 0 | 1 | 2; id: string }>
): Record<string, { x: number; y: number; side: number }> {
  const y = parent.y + TREE_LAYOUT.levelGap;
  const slots: Record<0 | 1 | 2, number> = {
    0: 0,
    1: -1,
    2: 1,
  };
  const out: Record<string, { x: number; y: number; side: number }> = {};
  const spread = siblingGap() * (1 + parent.depth * 0.06);
  for (const ch of children) {
    const side = slots[ch.radialRank];
    // Push C further from the global centre line than B
    const dist = Math.abs(side) === 1 && ch.radialRank === 2 ? 1.35 : 1;
    out[ch.id] = {
      x: parent.x + side * spread * dist,
      y,
      side,
    };
  }
  return out;
}
