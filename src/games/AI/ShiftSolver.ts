// Solver for Shift mode: push a row or column one step, wrapping around.
//
// Weighted IDA* using torus distance as the heuristic. One move shifts four
// tiles by one cell each, so the total distance can drop by at most 4 per
// move, which makes ceil(total / 4) a safe lower bound. A weight above 1
// trades the shortest solution for speed.

import { SIZE, shiftLine } from "../puzzle/engine";

type State = number[];
const CELLS = SIZE * SIZE;

// Moves come in pairs so that `move ^ 1` is always the opposite move.
type Move = { axis: "row" | "col"; index: number; step: 1 | -1 };
const MOVES: Move[] = [];
for (const axis of ["row", "col"] as const) {
  for (let index = 0; index < SIZE; index++) {
    MOVES.push({ axis, index, step: 1 }, { axis, index, step: -1 });
  }
}

// Ask the game's own rules where each tile goes, so the solver can't drift
// out of step with them. POS: the 4 cells a move changes. SRC: for each of
// those, which of the 4 it takes its tile from.
const POS = new Int8Array(MOVES.length * SIZE);
const SRC = new Int8Array(MOVES.length * SIZE);
const identity = Array.from({ length: CELLS }, (_, i) => i + 1);
MOVES.forEach((m, k) => {
  const after = shiftLine(identity, m.axis, m.index, m.step);
  const changed = after
    .map((v, j) => (v !== j + 1 ? j : -1))
    .filter((j) => j >= 0);
  changed.forEach((cell, i) => {
    POS[k * SIZE + i] = cell;
    SRC[k * SIZE + i] = changed.indexOf(after[cell] - 1);
  });
});

const torus = (a: number, b: number) => {
  const dr = Math.abs((a >> 2) - (b >> 2));
  const dc = Math.abs((a & 3) - (b & 3));
  return Math.min(dr, SIZE - dr) + Math.min(dc, SIZE - dc);
};
// DIST[(tile - 1) * 16 + cell]
const DIST = new Uint8Array(CELLS * CELLS);
for (let tile = 1; tile <= CELLS; tile++) {
  for (let cell = 0; cell < CELLS; cell++) {
    DIST[(tile - 1) * CELLS + cell] = torus(cell, tile - 1);
  }
}

const search = (
  start: State,
  weight: number,
  maxNodes: number,
): number[] | null => {
  const tiles = Uint8Array.from(start);
  const saved = new Uint8Array(SIZE * 128);
  const path: number[] = [];
  let nodes = 0;
  let total = 0;
  for (let cell = 0; cell < CELLS; cell++) {
    total += DIST[(tiles[cell] - 1) * CELLS + cell];
  }

  const FOUND = -1;
  const ABORT = -2;

  const dfs = (g: number, bound: number, last: number): number => {
    const h = Math.ceil(total / 4);
    const f = g + weight * h;
    if (f > bound) return f;
    if (h === 0) return FOUND;
    if (++nodes > maxNodes || g >= 127) return ABORT;

    let smallest = Infinity;
    const s = g * SIZE;
    for (let m = 0; m < MOVES.length; m++) {
      if (last >= 0 && m === (last ^ 1)) continue;
      const b = m * SIZE;

      let delta = 0;
      for (let i = 0; i < SIZE; i++) saved[s + i] = tiles[POS[b + i]];
      for (let i = 0; i < SIZE; i++) {
        const tile = saved[s + SRC[b + i]];
        const to = POS[b + i];
        const from = POS[b + SRC[b + i]];
        tiles[to] = tile;
        delta +=
          DIST[(tile - 1) * CELLS + to] - DIST[(tile - 1) * CELLS + from];
      }
      total += delta;
      path.push(m);

      const result = dfs(g + 1, bound, m);
      if (result === FOUND || result === ABORT) return result;

      path.pop();
      total -= delta;
      for (let i = 0; i < SIZE; i++) tiles[POS[b + i]] = saved[s + i];
      if (result < smallest) smallest = result;
    }
    return smallest;
  };

  let bound = weight * Math.ceil(total / 4);
  for (;;) {
    const result = dfs(0, bound, -1);
    if (result === FOUND) return path;
    if (result === ABORT || !Number.isFinite(result)) return null;
    bound = result;
  }
};

// Different weights get stuck on different boards, so try each in a short
// burst and keep the first to finish. If none does, give every weight a bigger
// budget and go round again. Lower weights give shorter solutions, so they go
// first.
const WEIGHTS = [2, 3, 4, 5];
const BUDGETS = [50_000, 200_000, 800_000, 3_000_000, 12_000_000, 48_000_000];

export const solveShift = (start: State): State[] | null => {
  const states: State[] = [start];
  if (start.every((t, i) => t === i + 1)) return states;

  for (const maxNodes of BUDGETS) {
    for (const weight of WEIGHTS) {
      const moves = search(start, weight, maxNodes);
      if (!moves) continue;
      let board = start;
      for (const m of moves) {
        board = shiftLine(board, MOVES[m].axis, MOVES[m].index, MOVES[m].step);
        states.push(board);
      }
      return states;
    }
  }
  return null;
};
