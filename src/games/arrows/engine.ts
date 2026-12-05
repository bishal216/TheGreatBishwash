// Bishwash Arrows: a board packed with bendy arrows. Tap one and it slides
// out of the board in the direction its head points, body following along
// the path it was lying on. It can only go if nothing is in the way; tap a
// blocked arrow and it bumps and costs a heart. Clear the board.
//
// Plain data and functions, no DOM.

export type Dir = "up" | "down" | "left" | "right";
export type Cell = readonly [row: number, col: number];
export type Rng = () => number;

export const DELTA: Record<Dir, readonly [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};
const DIRS: Dir[] = ["up", "down", "left", "right"];

// Cells are listed tail to head. The arrow leaves in the direction of the
// last step, so `dir` is always the direction from cells[n-2] to cells[n-1].
export type Arrow = { id: number; cells: Cell[]; dir: Dir };
export type Puzzle = {
  rows: number;
  cols: number;
  mask: boolean[][];
  arrows: Arrow[];
  level: number;
  shape: ShapeName;
};

export const START_LIVES = 3;
export const START_HINTS = 3;
export const FLASH_TIME = 0.5;
export const HINT_TIME = 2;

const int = (rng: Rng, lo: number, hi: number) =>
  lo + Math.floor(rng() * (hi - lo + 1));

// ---------------------------------------------------------------- shapes

export type ShapeName =
  | "circle"
  | "diamond"
  | "ring"
  | "plus"
  | "heart"
  | "block";
const SHAPES: ShapeName[] = [
  "circle",
  "diamond",
  "ring",
  "plus",
  "heart",
  "block",
];

export const shapeMask = (shape: ShapeName, n: number): boolean[][] => {
  const c = (n - 1) / 2;
  const half = n / 2;
  const mask: boolean[][] = [];
  for (let r = 0; r < n; r++) {
    const row: boolean[] = [];
    for (let k = 0; k < n; k++) {
      const dr = r - c;
      const dk = k - c;
      const d = Math.hypot(dr, dk);
      let on = true;
      switch (shape) {
        case "circle":
          on = d <= half - 0.3;
          break;
        case "diamond":
          on = Math.abs(dr) + Math.abs(dk) <= c + 0.4;
          break;
        case "ring":
          on = d <= half - 0.3 && d >= n * 0.2;
          break;
        case "plus":
          on = Math.abs(dr) <= n * 0.2 || Math.abs(dk) <= n * 0.2;
          break;
        case "heart": {
          const x = (dk / half) * 1.15;
          const y = (-dr / half) * 1.15 - 0.15;
          on = (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
          break;
        }
        case "block":
          on = true;
          break;
      }
      row.push(on);
    }
    mask.push(row);
  }
  return mask;
};

// ------------------------------------------------------------- generation

// The cells an arrow has to cross to leave: everything from just past its
// head to the edge of the board.
const rayFrom = (head: Cell, dir: Dir, rows: number, cols: number): Cell[] => {
  const [dr, dc] = DELTA[dir];
  const out: Cell[] = [];
  let r = head[0] + dr;
  let c = head[1] + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    out.push([r, c]);
    r += dr;
    c += dc;
  }
  return out;
};

const dirBetween = (a: Cell, b: Cell): Dir =>
  b[0] < a[0] ? "up" : b[0] > a[0] ? "down" : b[1] < a[1] ? "left" : "right";

// Fill the shape from the middle outwards. Every arrow is placed with a clear
// way out past everything already on the board, so removing them in reverse
// order of placement always works: the puzzle is solvable by construction.
// Arrows placed later can sit in the way of earlier ones, which is what
// makes it a puzzle.
const attemptFill = (
  mask: boolean[][],
  maxLen: number,
  rng: Rng,
): { arrows: Arrow[]; covered: number } => {
  const rows = mask.length;
  const cols = mask[0].length;
  const grid: number[][] = mask.map((row) => row.map(() => -1));
  const arrows: Arrow[] = [];
  const cr = (rows - 1) / 2;
  const cc = (cols - 1) / 2;

  const inMask = (r: number, c: number) =>
    r >= 0 && r < rows && c >= 0 && c < cols && mask[r][c];

  const order: Cell[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) if (mask[r][c]) order.push([r, c]);
  const weight = new Map<Cell, number>();
  for (const cell of order)
    weight.set(cell, Math.hypot(cell[0] - cr, cell[1] - cc) + rng() * 1.6);
  order.sort((a, b) => (weight.get(a) as number) - (weight.get(b) as number));

  let covered = 0;
  for (const start of order) {
    if (grid[start[0]][start[1]] !== -1) continue;

    // Gather a few valid placements and take the one with the longest way
    // out across empty shape. Those empty cells get filled by later arrows,
    // which then block this one, so long rays make for deeper puzzles.
    let pick: { cells: Cell[]; score: number } | null = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      // A random walk through empty cells, leaning towards going straight.
      const path: Cell[] = [start];
      const used = new Set<number>([start[0] * cols + start[1]]);
      const want = int(rng, 2, maxLen);
      let last: Dir | null = null;
      while (path.length < want) {
        const [r, c] = path[path.length - 1];
        const options = DIRS.filter((d) => {
          const nr = r + DELTA[d][0];
          const nc = c + DELTA[d][1];
          return (
            inMask(nr, nc) && grid[nr][nc] === -1 && !used.has(nr * cols + nc)
          );
        });
        if (options.length === 0) break;
        const dir: Dir =
          last && options.includes(last) && rng() < 0.55
            ? last
            : options[int(rng, 0, options.length - 1)];
        const next: Cell = [r + DELTA[dir][0], c + DELTA[dir][1]];
        path.push(next);
        used.add(next[0] * cols + next[1]);
        last = dir;
      }
      if (path.length < 2) continue;

      // Either end can be the head. Keep the ones whose way out is clear.
      for (const cells of [path, [...path].reverse()]) {
        const dir = dirBetween(
          cells[cells.length - 2],
          cells[cells.length - 1],
        );
        const way = rayFrom(cells[cells.length - 1], dir, rows, cols);
        if (
          !way.every(([r, c]) => grid[r][c] === -1 && !used.has(r * cols + c))
        )
          continue;
        const score = way.filter(([r, c]) => mask[r][c]).length + rng() * 2;
        if (!pick || score > pick.score) pick = { cells, score };
      }
    }
    if (!pick) continue;

    const id = arrows.length;
    for (const [r, c] of pick.cells) grid[r][c] = id;
    covered += pick.cells.length;
    arrows.push({
      id,
      cells: pick.cells,
      dir: dirBetween(
        pick.cells[pick.cells.length - 2],
        pick.cells[pick.cells.length - 1],
      ),
    });
  }
  return { arrows, covered };
};

export const boardSize = (level: number) =>
  Math.min(14, 6 + Math.floor((level - 1) * 0.8));

export const generate = (level: number, rng: Rng = Math.random): Puzzle => {
  const n = boardSize(level);
  const shape: ShapeName =
    level === 1 ? "circle" : SHAPES[int(rng, 0, SHAPES.length - 1)];
  const mask = shapeMask(shape, n);
  const total = mask.flat().filter(Boolean).length;
  const maxLen = Math.min(7, 3 + Math.floor(level / 3));

  let best = attemptFill(mask, maxLen, rng);
  for (let i = 0; i < 25 && best.covered < total * 0.97; i++) {
    const next = attemptFill(mask, maxLen, rng);
    if (next.covered > best.covered) best = next;
  }
  return { rows: n, cols: n, mask, arrows: best.arrows, level, shape };
};

// -------------------------------------------------------------- the game

export type Leaving = { id: number; t: number };
export type Flash = { id: number; blocker: number; t: number };
export type Status = "playing" | "won" | "lost";

export type Game = {
  puzzle: Puzzle;
  alive: Set<number>;
  lives: number;
  hints: number;
  moves: number;
  status: Status;
  endT: number;
  t: number;
  leaving: Leaving[];
  flashes: Flash[];
  hint: { id: number; t: number } | null;
};

export const newGame = (puzzle: Puzzle): Game => ({
  puzzle,
  alive: new Set(puzzle.arrows.map((a) => a.id)),
  lives: START_LIVES,
  hints: START_HINTS,
  moves: 0,
  status: "playing",
  endT: 0,
  t: 0,
  leaving: [],
  flashes: [],
  hint: null,
});

const occupancy = (g: Game, skip = -1): Map<number, number> => {
  const occ = new Map<number, number>();
  for (const a of g.puzzle.arrows) {
    if (!g.alive.has(a.id) || a.id === skip) continue;
    for (const [r, c] of a.cells) occ.set(r * g.puzzle.cols + c, a.id);
  }
  return occ;
};

export const ray = (g: Game, id: number): Cell[] => {
  const a = g.puzzle.arrows[id];
  return rayFrom(
    a.cells[a.cells.length - 1],
    a.dir,
    g.puzzle.rows,
    g.puzzle.cols,
  );
};

// The first arrow in the way, or null if this one can leave.
export const blockerOf = (
  g: Game,
  id: number,
  occ = occupancy(g, id),
): number | null => {
  for (const [r, c] of ray(g, id)) {
    const hit = occ.get(r * g.puzzle.cols + c);
    if (hit !== undefined) return hit;
  }
  return null;
};

export const removable = (g: Game): number[] => {
  const out: number[] = [];
  for (const id of g.alive) if (blockerOf(g, id) === null) out.push(id);
  return out;
};

export const tap = (g: Game, id: number): "removed" | "blocked" | "ignored" => {
  if (g.status !== "playing" || !g.alive.has(id)) return "ignored";
  const blocker = blockerOf(g, id);
  if (blocker !== null) {
    g.lives--;
    g.flashes = g.flashes.filter((f) => f.id !== id);
    g.flashes.push({ id, blocker, t: 0 });
    if (g.lives <= 0) g.status = "lost";
    return "blocked";
  }
  g.alive.delete(id);
  g.leaving.push({ id, t: 0 });
  g.moves++;
  if (g.hint?.id === id) g.hint = null;
  if (g.alive.size === 0) g.status = "won";
  return "removed";
};

export const takeHint = (g: Game): boolean => {
  if (g.status !== "playing" || g.hints <= 0) return false;
  const ids = removable(g);
  if (ids.length === 0) return false;
  g.hints--;
  g.hint = { id: ids[0], t: 0 };
  return true;
};

// Which arrow, if any, is under a point given in cell units (a cell's centre
// is at row + 0.5, col + 0.5). Generous, so fingers can hit thin arrows.
export const arrowAtPoint = (g: Game, y: number, x: number): number | null => {
  let best: number | null = null;
  let bestD = 0.75;
  for (const id of g.alive) {
    for (const [r, c] of g.puzzle.arrows[id].cells) {
      const d = Math.hypot(r + 0.5 - y, c + 0.5 - x);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
  }
  return best;
};

// --- leaving animation. Distances are in cells along the arrow's path
// extended straight past the board.

export const pathLength = (a: Arrow) => a.cells.length - 1;
export const travel = (g: Game, id: number) =>
  ray(g, id).length + 2 * pathLength(g.puzzle.arrows[id]) + 3;
export const leaveDist = (t: number) => 6 * t + 34 * t * t;

export const update = (g: Game, dt: number) => {
  g.t += dt;
  if (g.status !== "playing") g.endT += dt;
  for (const l of g.leaving) l.t += dt;
  g.leaving = g.leaving.filter((l) => leaveDist(l.t) < travel(g, l.id));
  for (const f of g.flashes) f.t += dt;
  g.flashes = g.flashes.filter((f) => f.t < FLASH_TIME);
  if (g.hint) {
    g.hint.t += dt;
    if (g.hint.t > HINT_TIME) g.hint = null;
  }
};
