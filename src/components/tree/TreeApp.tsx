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
  easeOutExpo,
  springExpand,
  springSoft,
} from "./motion";
import { resolveThemeId } from "@/lib/themes/definitions";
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
  const { setTheme, reducedMotion: themeReduced } = useTheme();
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
      // ?theme= wins for design gallery captures of the real tree.
      const forced = new URLSearchParams(window.location.search).get("theme");
      const forcedId = resolveThemeId(forced);
      if (forcedId) {
        setTheme(forcedId);
        return;
      }
      const id = resolveThemeId(key);
      if (id) setTheme(id);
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
          const childMeta = branches.map((b) => ({
            radialRank: b.radialRank,
            id: b.book.id,
          }));
          // Pass forest so cousin clear-floor can step the triad down.
          const laid = layoutChildren(parent, childMeta, Object.values(prev));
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

        // settle into final fan positions on next frame (TreeView soft-pans if needed)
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
                })),
                Object.values(prev)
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

      {/* Quiet chrome — no theme name, no system labels */}
      <header className={`serp-chrome ${!rootId ? "serp-chrome--landing" : ""}`}>
        {rootId ? (
          <button type="button" className="serp-mark" onClick={reset}>
            Serendipity
          </button>
        ) : (
          <span className="serp-chrome__spacer" aria-hidden />
        )}
        <div className="serp-chrome__right">
          <SoundToggle />
        </div>
      </header>

      <AnimatePresence mode="wait">
        {!rootId && (
          <motion.section
            key="empty"
            className="serp-landing"
            aria-label="Plant a book"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              reduced
                ? undefined
                : { opacity: 0, y: -14, filter: "blur(2px)" }
            }
            transition={{ duration: 0.42, ease: easeOutExpo }}
          >
            {/* Empty void — atmosphere well only; no illustration */}
            <div className="serp-landing__void" aria-hidden="true" />

            <div className="serp-landing__compose">
              <motion.h1
                className="serp-landing__mark"
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: easeOutExpo, delay: 0 }}
              >
                Serendipity
              </motion.h1>
              <motion.p
                className="serp-landing__whisper"
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: easeOutExpo, delay: 0.08 }}
              >
                Name a book. Three indie companions grow from how it feels.
              </motion.p>
              <motion.form
                className="serp-typebar"
                onSubmit={onSubmit}
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: easeOutExpo, delay: 0.16 }}
                aria-busy={busy || undefined}
              >
                <label className="sr-only" htmlFor="plant-query">
                  Book title
                </label>
                <input
                  id="plant-query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name a book…"
                  autoFocus
                  autoComplete="off"
                  disabled={busy}
                />
                <motion.button
                  type="submit"
                  className="serp-typebar__go"
                  disabled={busy || !query.trim()}
                  whileHover={reduced ? undefined : { scale: 1.02 }}
                  whileTap={reduced ? undefined : { scale: 0.985 }}
                  transition={springSoft}
                  aria-label="Plant book"
                >
                  {busy ? "…" : "→"}
                </motion.button>
              </motion.form>
              {error && (
                <p className="error serp-landing__error" role="alert">
                  {error}
                </p>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {rootId && !fullscreen && (
        <>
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
