// Pure Quoridor rules + a small AI. No React in here so it is easy to test.

export const SIZE = 9;
export const WALL_GRID = SIZE - 1; // walls sit on an 8x8 grid of intersections
export const WALLS_PER_PLAYER = 10;

export type PlayerId = 0 | 1;
export type Orientation = "h" | "v";

export interface Pos {
  r: number;
  c: number;
}

// (r, c) is the intersection at the bottom-right corner of cell (r, c).
// "h" blocks movement between rows r and r+1 across columns c and c+1.
// "v" blocks movement between columns c and c+1 across rows r and r+1.
export interface Wall {
  r: number;
  c: number;
  o: Orientation;
}

export interface GameState {
  pawns: [Pos, Pos];
  wallsLeft: [number, number];
  hWalls: boolean[][];
  vWalls: boolean[][];
  turn: PlayerId;
  winner: PlayerId | null;
}

export type Move = { type: "move"; to: Pos } | { type: "wall"; wall: Wall };

export type WallStatus = "ok" | "no-walls" | "overlap" | "blocks-path";

const DIRS: Pos[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
];

// Player 0 starts at the bottom and heads to row 0; player 1 is the reverse.
export const goalRow = (p: PlayerId): number => (p === 0 ? 0 : SIZE - 1);

const emptyGrid = (): boolean[][] =>
  Array.from({ length: WALL_GRID }, () =>
    Array<boolean>(WALL_GRID).fill(false),
  );

export function createGame(): GameState {
  return {
    pawns: [
      { r: SIZE - 1, c: 4 },
      { r: 0, c: 4 },
    ],
    wallsLeft: [WALLS_PER_PLAYER, WALLS_PER_PLAYER],
    hWalls: emptyGrid(),
    vWalls: emptyGrid(),
    turn: 0,
    winner: null,
  };
}

const inBounds = (p: Pos) => p.r >= 0 && p.r < SIZE && p.c >= 0 && p.c < SIZE;
const same = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c;
const other = (p: PlayerId): PlayerId => (p === 0 ? 1 : 0);

// Is the step between two orthogonally adjacent cells blocked by a wall?
export function isBlocked(s: GameState, a: Pos, b: Pos): boolean {
  if (a.c === b.c) {
    const r = Math.min(a.r, b.r);
    const c = a.c;
    return !!(s.hWalls[r]?.[c] || s.hWalls[r]?.[c - 1]);
  }
  const c = Math.min(a.c, b.c);
  const r = a.r;
  return !!(s.vWalls[r]?.[c] || s.vWalls[r - 1]?.[c]);
}

// Squares the given player's pawn may step to, including jumps.
export function pawnMoves(s: GameState, p: PlayerId): Pos[] {
  const me = s.pawns[p];
  const opp = s.pawns[other(p)];
  const out: Pos[] = [];

  for (const d of DIRS) {
    const n = { r: me.r + d.r, c: me.c + d.c };
    if (!inBounds(n) || isBlocked(s, me, n)) continue;

    if (!same(n, opp)) {
      out.push(n);
      continue;
    }

    // Opponent is adjacent: jump straight over if possible...
    const j = { r: n.r + d.r, c: n.c + d.c };
    if (inBounds(j) && !isBlocked(s, n, j)) {
      out.push(j);
      continue;
    }

    // ...otherwise step diagonally around them.
    for (const sd of DIRS) {
      if (sd.r * d.r + sd.c * d.c !== 0) continue; // perpendicular only
      const t = { r: n.r + sd.r, c: n.c + sd.c };
      if (inBounds(t) && !isBlocked(s, n, t)) out.push(t);
    }
  }
  return out;
}

// BFS shortest path to the goal row, ignoring pawns. Infinity if sealed off.
export function pathLength(s: GameState, p: PlayerId): number {
  const start = s.pawns[p];
  const goal = goalRow(p);
  const dist = new Array<number>(SIZE * SIZE).fill(-1);
  const queue: number[] = [start.r * SIZE + start.c];
  dist[queue[0]] = 0;

  for (let head = 0; head < queue.length; head++) {
    const idx = queue[head];
    const cur = { r: Math.floor(idx / SIZE), c: idx % SIZE };
    if (cur.r === goal) return dist[idx];
    for (const d of DIRS) {
      const n = { r: cur.r + d.r, c: cur.c + d.c };
      if (!inBounds(n) || isBlocked(s, cur, n)) continue;
      const ni = n.r * SIZE + n.c;
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[idx] + 1;
      queue.push(ni);
    }
  }
  return Infinity;
}

const setWall = (s: GameState, w: Wall, value: boolean) => {
  (w.o === "h" ? s.hWalls : s.vWalls)[w.r][w.c] = value;
};

export function wallStatus(
  s: GameState,
  w: Wall,
  p: PlayerId = s.turn,
): WallStatus {
  if (s.wallsLeft[p] <= 0) return "no-walls";
  if (w.r < 0 || w.r >= WALL_GRID || w.c < 0 || w.c >= WALL_GRID)
    return "overlap";

  // Same spot, or the other orientation through the same intersection (a cross).
  if (s.hWalls[w.r][w.c] || s.vWalls[w.r][w.c]) return "overlap";
  // Collinear walls that would share a segment.
  if (w.o === "h") {
    if (s.hWalls[w.r][w.c - 1] || s.hWalls[w.r][w.c + 1]) return "overlap";
  } else {
    if (s.vWalls[w.r - 1]?.[w.c] || s.vWalls[w.r + 1]?.[w.c]) return "overlap";
  }

  // A wall may never seal either pawn off from its goal row.
  // Place it temporarily, test, then undo (synchronous, so safe).
  setWall(s, w, true);
  const blocked =
    pathLength(s, 0) === Infinity || pathLength(s, 1) === Infinity;
  setWall(s, w, false);
  return blocked ? "blocks-path" : "ok";
}

export const canPlaceWall = (s: GameState, w: Wall, p: PlayerId = s.turn) =>
  wallStatus(s, w, p) === "ok";

// Returns a new state; the move is assumed to be legal.
export function applyMove(s: GameState, m: Move): GameState {
  const p = s.turn;
  const next: GameState = {
    pawns: [s.pawns[0], s.pawns[1]],
    wallsLeft: [s.wallsLeft[0], s.wallsLeft[1]],
    hWalls: s.hWalls.map((row) => row.slice()),
    vWalls: s.vWalls.map((row) => row.slice()),
    turn: other(p),
    winner: null,
  };

  if (m.type === "move") {
    next.pawns[p] = m.to;
    if (m.to.r === goalRow(p)) {
      next.winner = p;
      next.turn = p;
    }
  } else {
    setWall(next, m.wall, true);
    next.wallsLeft[p] -= 1;
  }
  return next;
}

// ---------------------------------------------------------------- AI

const WIN_SCORE = 1000;

function evaluate(s: GameState, me: PlayerId): number {
  if (s.winner !== null) return s.winner === me ? WIN_SCORE : -WIN_SCORE;
  const opp = other(me);
  return (
    (pathLength(s, opp) - pathLength(s, me)) * 10 +
    (s.wallsLeft[me] - s.wallsLeft[opp])
  );
}

// Pawn moves, plus only those walls that actually lengthen the opponent's path.
function candidateMoves(s: GameState): Move[] {
  const p = s.turn;
  const moves: Move[] = pawnMoves(s, p).map((to) => ({ type: "move", to }));
  if (s.wallsLeft[p] <= 0) return moves;

  const opp = other(p);
  const base = pathLength(s, opp);
  for (const o of ["h", "v"] as const) {
    for (let r = 0; r < WALL_GRID; r++) {
      for (let c = 0; c < WALL_GRID; c++) {
        const wall: Wall = { r, c, o };
        if (!canPlaceWall(s, wall)) continue;
        setWall(s, wall, true);
        const gain = pathLength(s, opp) > base;
        setWall(s, wall, false);
        if (gain) moves.push({ type: "wall", wall });
      }
    }
  }
  return moves;
}

function search(
  s: GameState,
  me: PlayerId,
  depth: number,
  alpha: number,
  beta: number,
): number {
  if (depth === 0 || s.winner !== null) return evaluate(s, me);

  const maximizing = s.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const m of candidateMoves(s)) {
    const score = search(applyMove(s, m), me, depth - 1, alpha, beta);
    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }
  return best;
}

// Picks a move for whoever's turn it is. Depth 2 = my move, then their best reply.
export function chooseMove(s: GameState, depth = 2): Move | null {
  const me = s.turn;
  let bestMove: Move | null = null;
  let bestScore = -Infinity;

  for (const m of candidateMoves(s)) {
    // An immediate win is always best.
    const next = applyMove(s, m);
    if (next.winner === me) return m;
    const score = search(next, me, depth - 1, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}
