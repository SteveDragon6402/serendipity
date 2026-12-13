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

/** Cover-forward footprint (approx 2:3) */
const NODE_W = 118;
const NODE_H = 210;

/** Cover height + title/author block under the cover — edges start below all text. */
function coverHeightPx(): number {
  if (typeof window === "undefined") return 168;
  if (window.innerWidth < 480) return 132;
  if (window.innerWidth < 700) return 144;
  return 168;
}

function metaClearancePx(): number {
  // gap + up to 2 title lines + author line + padding
  if (typeof window === "undefined") return 62;
  if (window.innerWidth < 480) return 56;
  if (window.innerWidth < 700) return 58;
  return 62;
}

function levelGapPx(): number {
  if (typeof window === "undefined") return TREE_LAYOUT.levelGap;
  // Extra vertical room on phones so fan + meta + plus stay clear
  if (window.innerWidth < 480) return 268;
  if (window.innerWidth < 700) return 256;
  return TREE_LAYOUT.levelGap;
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
    const narrow = rect.width < 480;
    // Fit three sibling covers (+ padding) into the viewport width.
    const needed = siblingGap() * 2.6;
    const zoom = narrow ? Math.min(0.78, Math.max(0.55, (rect.width - 24) / needed)) : 1;
    onCameraChange({
      zoom,
      x: rect.width / 2 - n.x * zoom,
      y: rect.height * (narrow ? 0.14 : 0.2) - n.y * zoom,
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
              // Attach below parent title+author text; land above child cover.
              // Never through covers or through author lines (e.g. SALLY ROONEY).
              const coverH = coverHeightPx();
              const metaH = metaClearancePx();
              const x1 = from.x;
              const y1 = from.y - NODE_H / 2 + coverH + metaH;
              const x2 = to.x;
              const y2 = to.y - NODE_H / 2 - 12;
              // Slight S-curve — constellation / root, not hard elbows
              const pull = Math.min(90, Math.abs(x2 - x1) * 0.22 + 36);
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
              style={{ width: NODE_W }}
              initial={
                reduced ? false : { opacity: 0, scale: 0.94, y: n.y - NODE_H / 2 + 12 }
              }
              animate={{
                opacity: 1,
                scale: 1,
                x: n.x - NODE_W / 2,
                y: n.y - NODE_H / 2,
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
  levelGap: 248,
  siblingGap: 168,
  nodeW: NODE_W,
  nodeH: NODE_H,
};

function siblingGap(): number {
  // Must clear cover footprint (NODE_W) so siblings never overlap.
  if (typeof window !== "undefined" && window.innerWidth < 480) return 138;
  if (typeof window !== "undefined" && window.innerWidth < 700) return 152;
  return TREE_LAYOUT.siblingGap;
}

/** A on centre line; B/C fan outward — closer to centre = closer match */
export function layoutChildren(
  parent: TreeNode,
  children: Array<{ radialRank: 0 | 1 | 2; id: string }>
): Record<string, { x: number; y: number; side: number }> {
  const y = parent.y + levelGapPx();
  const slots: Record<0 | 1 | 2, number> = { 0: 0, 1: -1, 2: 1 };
  const out: Record<string, { x: number; y: number; side: number }> = {};
  // Prefer depth spread k=0.08 (layout pick); clear-floor via siblingGap floors.
  const spread = siblingGap() * (1 + parent.depth * 0.08);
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
