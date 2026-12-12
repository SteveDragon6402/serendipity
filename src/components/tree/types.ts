export type BranchKind = "A" | "B" | "C";

export interface TreeBook {
  id: string;
  title: string;
  author: string;
  genre: string;
  subgenre: string;
  coverUrl?: string | null;
  publisherName?: string | null;
  publisherUrl?: string | null;
  description?: string | null;
  themeKey?: string | null;
  isbn13?: string | null;
  traits?: string[];
  indie?: boolean;
  vibes?: Record<string, number>;
}

export interface TreeBranch {
  kind: BranchKind;
  radialRank: 0 | 1 | 2;
  reason: string;
  vibeSim: number;
  vibeDist: number;
  traitSim: number;
  relaxationLevel: number;
  book: TreeBook;
  buy: { bookshop: string; publisher: string | null };
}

export interface TreeNode {
  id: string;
  book: TreeBook;
  parentId: string | null;
  depth: number;
  /** -1 left, 0 centre, 1 right-ish — derived from radialRank for layout */
  side: number;
  branchKind?: BranchKind;
  radialRank?: 0 | 1 | 2;
  reason?: string;
  vibeSim?: number;
  vibeDist?: number;
  traitSim?: number;
  buy?: { bookshop: string; publisher: string | null };
  childrenIds: string[];
  expanded: boolean;
  x: number;
  y: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}
