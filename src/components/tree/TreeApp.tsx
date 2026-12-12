"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTheme } from "@/components/themes/ThemeProvider";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { CursorField } from "./CursorField";
import { TreeView, layoutChildren } from "./TreeView";
import { BookFloat } from "./BookFloat";
import { BookFullscreen } from "./BookFullscreen";
import {
  springExpand,
  springSoft,
  tweenFade,
  tweenSoft,
} from "./motion";
import { isThemeId, type ThemeId } from "@/lib/themes/definitions";
import type { CameraState, TreeBook, TreeBranch, TreeNode } from "./types";

type FloatState = {
  nodeId: string;
  book: TreeBook;
  reason?: string;
  buy?: { bookshop: string; publisher: string | null };
};

type HistorySnap =
  | { view: "tree" }
  | { view: "fullscreen"; bookId: string; nodeId: string };

export function TreeApp() {
  const { theme, setTheme, reducedMotion: themeReduced } = useTheme();
  const prefersReduced = useReducedMotion();
  const reduced = themeReduced || !!prefersReduced;

  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandingId, setExpandingId] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Record<string, TreeNode>>({});
  const [rootId, setRootId] = useState<string | null>(null);
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, zoom: 1 });
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  const [float, setFloat] = useState<FloatState | null>(null);
  const [fullscreen, setFullscreen] = useState<{
    bookId: string;
    nodeId: string;
  } | null>(null);

  // Persist camera across fullscreen so back restores exact position
  const savedCamera = useRef<CameraState | null>(null);

  const allIds = useMemo(() => Object.keys(nodes), [nodes]);

  const applyTheme = useCallback(
    (key?: string | null) => {
      if (isThemeId(key)) setTheme(key);
    },
    [setTheme]
  );

  const plantRoot = useCallback(
    async (q: string) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/tree/place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");

        const rootBook = data.root as TreeBook;
        const branches = data.branches as TreeBranch[];
        if (!branches || branches.length !== 3) {
          throw new Error("Expected exactly 3 branches");
        }

        const root: TreeNode = {
          id: rootBook.id,
          book: rootBook,
          parentId: null,
          depth: 0,
          side: 0,
          childrenIds: [],
          expanded: true,
          x: 0,
          y: 0,
        };

        const childMeta = branches.map((b) => ({
          radialRank: b.radialRank,
          id: b.book.id,
        }));
        const laid = layoutChildren(root, childMeta);
        const childNodes: Record<string, TreeNode> = {};
        for (const b of branches) {
          const pos = laid[b.book.id];
          childNodes[b.book.id] = {
            id: b.book.id,
            book: b.book,
            parentId: root.id,
            depth: 1,
            side: pos.side,
            branchKind: b.kind,
            radialRank: b.radialRank,
            reason: b.reason,
            vibeSim: b.vibeSim,
            vibeDist: b.vibeDist,
            traitSim: b.traitSim,
            buy: b.buy,
            childrenIds: [],
            expanded: false,
            // start near origin so branches grow outward
            x: reduced ? pos.x : root.x,
            y: reduced ? pos.y : root.y + 20,
          };
        }
        root.childrenIds = branches.map((b) => b.book.id);

        setNodes({ [root.id]: root, ...childNodes });
        setRootId(root.id);
        applyTheme(data.themeKey || rootBook.themeKey);
        setFloat(null);
        setFullscreen(null);
        window.history.replaceState({ view: "tree" } satisfies HistorySnap, "");

        if (!reduced) {
          requestAnimationFrame(() => {
            setNodes((prev) => {
              const next = { ...prev };
              for (const b of branches) {
                const pos = laid[b.book.id];
                if (next[b.book.id] && pos) {
                  next[b.book.id] = {
                    ...next[b.book.id],
                    x: pos.x,
                    y: pos.y,
                    side: pos.side,
                  };
                }
              }
              return next;
            });
          });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setBusy(false);
      }
    },
    [applyTheme, reduced]
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q || busy) return;
    void plantRoot(q);
  };

  const onExpand = useCallback(
    async (nodeId: string) => {
      const node = nodes[nodeId];
      if (!node || node.expanded || expandingId) return;
      setExpandingId(nodeId);
      setError(null);
      try {
        const excludeIds = allIds;
        const res = await fetch("/api/tree/expand", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: node.book.id, excludeIds }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Expand failed");
        const branches = data.branches as TreeBranch[];
        if (!branches || branches.length !== 3) {
          throw new Error("Expected exactly 3 branches");
        }

        applyTheme(data.themeKey || node.book.themeKey);

        setNodes((prev) => {
          const parent = prev[nodeId];
          if (!parent) return prev;
          const laid = layoutChildren(
            parent,
            branches.map((b) => ({ radialRank: b.radialRank, id: b.book.id }))
          );
          const next = { ...prev };
          const childIds: string[] = [];
          for (const b of branches) {
            const pos = laid[b.book.id];
            childIds.push(b.book.id);
            next[b.book.id] = {
              id: b.book.id,
              book: b.book,
              parentId: nodeId,
              depth: parent.depth + 1,
              side: pos.side,
              branchKind: b.kind,
              radialRank: b.radialRank,
              reason: b.reason,
              vibeSim: b.vibeSim,
              vibeDist: b.vibeDist,
              traitSim: b.traitSim,
              buy: b.buy,
              childrenIds: [],
              expanded: false,
              // start near parent for grow-in animation
              x: reduced ? pos.x : parent.x,
              y: reduced ? pos.y : parent.y + 24,
            };
          }
          next[nodeId] = {
            ...parent,
            expanded: true,
            childrenIds: childIds,
          };
          return next;
        });

        // settle into final fan positions on next frame
        if (!reduced) {
          requestAnimationFrame(() => {
            setNodes((prev) => {
              const parent = prev[nodeId];
              if (!parent) return prev;
              const laid = layoutChildren(
                parent,
                parent.childrenIds.map((id) => ({
                  radialRank: (prev[id]?.radialRank ?? 0) as 0 | 1 | 2,
                  id,
                }))
              );
              const next = { ...prev };
              for (const id of parent.childrenIds) {
                const pos = laid[id];
                if (next[id] && pos) {
                  next[id] = { ...next[id], x: pos.x, y: pos.y, side: pos.side };
                }
              }
              return next;
            });
          });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Expand failed");
      } finally {
        setExpandingId(null);
      }
    },
    [nodes, expandingId, allIds, applyTheme, reduced]
  );

  const openFloat = (nodeId: string) => {
    const n = nodes[nodeId];
    if (!n) return;
    setFloat({
      nodeId,
      book: n.book,
      reason: n.reason,
      buy: n.buy,
    });
  };

  const closeFloat = () => setFloat(null);

  const openFullscreen = () => {
    if (!float) return;
    savedCamera.current = cameraRef.current;
    const snap: HistorySnap = {
      view: "fullscreen",
      bookId: float.book.id,
      nodeId: float.nodeId,
    };
    window.history.pushState(snap, "", `?book=${encodeURIComponent(float.book.id)}`);
    setFullscreen({ bookId: float.book.id, nodeId: float.nodeId });
    setFloat(null);
  };

  const backToTree = useCallback(() => {
    setFullscreen(null);
    if (savedCamera.current) setCamera(savedCamera.current);
    if (window.history.state?.view === "fullscreen") {
      window.history.back();
    } else {
      window.history.replaceState({ view: "tree" } satisfies HistorySnap, "", "/");
    }
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = e.state as HistorySnap | null;
      if (!s || s.view === "tree") {
        setFullscreen(null);
        if (savedCamera.current) setCamera(savedCamera.current);
      } else if (s.view === "fullscreen") {
        setFullscreen({ bookId: s.bookId, nodeId: s.nodeId });
        setFloat(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const reset = () => {
    setNodes({});
    setRootId(null);
    setFloat(null);
    setFullscreen(null);
    setQuery("");
    setError(null);
    setTheme("celestial");
    setCamera({ x: 0, y: 0, zoom: 1 });
    window.history.replaceState({ view: "tree" } satisfies HistorySnap, "", "/");
  };

  const floatNode = float ? nodes[float.nodeId] : null;
  const fsNode = fullscreen ? nodes[fullscreen.nodeId] : null;

  return (
    <div className="tree-app">
      <CursorField enabled={!fullscreen && !reduced} />

      <header className="topbar tree-topbar">
        <button type="button" className="brand" onClick={reset}>
          Serendipity
        </button>
        <div className="topbar__right">
          <SoundToggle />
          <motion.span
            className="theme-pill"
            key={theme}
            initial={reduced ? false : { opacity: 0.4, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={tweenFade}
          >
            {theme.replace(/-/g, " ")}
          </motion.span>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {!rootId && (
          <motion.section
            key="empty"
            className="tree-empty"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={tweenSoft}
          >
            <motion.h1
              className="landing__brand"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...tweenSoft, delay: 0.05 }}
            >
              Serendipity
            </motion.h1>
            <motion.p
              className="landing__lede tree-empty__lede"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...tweenSoft, delay: 0.12 }}
            >
              Plant a book. Watch three indie branches grow — closer to the
              centre, closer in feel.
            </motion.p>
            <motion.form
              className="plant-bar"
              onSubmit={onSubmit}
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...tweenSoft, delay: 0.18 }}
            >
              <label className="sr-only" htmlFor="plant-query">
                Book title
              </label>
              <input
                id="plant-query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type any book title"
                autoFocus
                autoComplete="off"
                disabled={busy}
              />
              <motion.button
                type="submit"
                className="plant-plus"
                disabled={busy || !query.trim()}
                whileHover={reduced ? undefined : { scale: 1.04 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={springSoft}
                aria-label="Place book and grow three branches"
              >
                {busy ? "…" : "+"}
              </motion.button>
            </motion.form>
            {error && <p className="error">{error}</p>}
            <p className="landing__credit">Aryan · local only</p>
          </motion.section>
        )}
      </AnimatePresence>

      {rootId && !fullscreen && (
        <>
          <motion.div
            className="plant-bar plant-bar--compact"
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={tweenFade}
          >
            <form onSubmit={onSubmit}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Plant another book"
                disabled={busy}
              />
              <button
                type="submit"
                className="plant-plus"
                disabled={busy || !query.trim()}
                aria-label="Replant"
              >
                +
              </button>
            </form>
          </motion.div>
          <TreeView
            nodes={nodes}
            rootId={rootId}
            camera={camera}
            onCameraChange={setCamera}
            expandingId={expandingId}
            onExpand={onExpand}
            onOpenBook={openFloat}
          />
          {error && <p className="error tree-error">{error}</p>}
        </>
      )}

      <AnimatePresence mode="sync">
        {float && !fullscreen && (
          <BookFloat
            key={`float-${float.book.id}`}
            book={float.book}
            reason={float.reason}
            buy={float.buy}
            onClose={closeFloat}
            onExpand={openFullscreen}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {fullscreen && (
          <motion.div
            key={`fs-${fullscreen.bookId}`}
            className="fs-motion"
            layoutId={reduced ? undefined : `book-shell-${fullscreen.bookId}`}
            initial={reduced ? false : { opacity: 0.85, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.985 }}
            transition={springExpand}
          >
            <BookFullscreen
              bookId={fullscreen.bookId}
              fallback={fsNode?.book || floatNode?.book}
              reason={fsNode?.reason}
              onBack={backToTree}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
