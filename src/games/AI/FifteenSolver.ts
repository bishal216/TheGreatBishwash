// Solver for the 4x4 sliding puzzle. Tiles are 1..15 with 0 as the gap, and
// the goal is 1..15 followed by the gap.
//
// IDA* search with a Manhattan-distance + linear-conflict heuristic. It uses
// little memory (no open list), and `weight` > 1 trades optimal solutions for
// speed: the result is never longer than `weight` times the shortest one.

type State = number[];

const GOAL: State = [...Array(15).keys()].map((i) => i + 1).concat(0);

const goalRow = (tile: number) => (tile - 1) >> 2;
const goalCol = (tile: number) => (tile - 1) & 3;

// MANHATTAN[tile * 16 + position]
const MANHATTAN = new Int8Array(16 * 16);
for (let tile = 1; tile < 16; tile++) {
  for (let pos = 0; pos < 16; pos++) {
    MANHATTAN[tile * 16 + pos] =
      Math.abs((pos >> 2) - goalRow(tile)) +
      Math.abs((pos & 3) - goalCol(tile));
  }
}

// Linear conflicts for one line of four cells. A cell is encoded 0..3 when its
// tile belongs in this line (the number is where it belongs), or 4 when not.
// Tiles that must pass each other cost 2 extra moves per tile that has to
// leave the line, i.e. 2 * (belonging tiles - longest increasing run).
const LINE_CONFLICT = new Int8Array(625);
for (let key = 0; key < 625; key++) {
  const belonging: number[] = [];
  for (let k = key, c = 0; c < 4; c++, k = Math.floor(k / 5)) {
    if (k % 5 !== 4) belonging.push(k % 5);
  }
  const best: number[] = belonging.map(() => 1);
  let longest = 0;
  for (let i = 0; i < belonging.length; i++) {
    for (let j = 0; j < i; j++) {
      if (belonging[j] < belonging[i]) best[i] = Math.max(best[i], best[j] + 1);
    }
    longest = Math.max(longest, best[i]);
  }
  LINE_CONFLICT[key] = 2 * (belonging.length - longest);
}

const rowConflict = (tiles: Int8Array, row: number) => {
  let key = 0;
  for (let c = 3; c >= 0; c--) {
    const tile = tiles[row * 4 + c];
    key = key * 5 + (tile !== 0 && goalRow(tile) === row ? goalCol(tile) : 4);
  }
  return LINE_CONFLICT[key];
};

const colConflict = (tiles: Int8Array, col: number) => {
  let key = 0;
  for (let r = 3; r >= 0; r--) {
    const tile = tiles[r * 4 + col];
    key = key * 5 + (tile !== 0 && goalCol(tile) === col ? goalRow(tile) : 4);
  }
  return LINE_CONFLICT[key];
};

const NEIGHBOURS: number[][] = Array.from({ length: 16 }, (_, i) => {
  const row = i >> 2;
  const col = i & 3;
  const result: number[] = [];
  if (row > 0) result.push(i - 4);
  if (row < 3) result.push(i + 4);
  if (col > 0) result.push(i - 1);
  if (col < 3) result.push(i + 1);
  return result;
});

// Half of all arrangements can never be solved.
const isSolvable = (tiles: State) => {
  let inversions = 0;
  const list = tiles.filter((t) => t !== 0);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++)
      if (list[i] > list[j]) inversions++;
  }
  return (inversions + (tiles.indexOf(0) >> 2)) % 2 === 1;
};

export type SolveOptions = {
  // 1 finds the shortest solution. Larger is faster but may be longer.
  weight?: number;
  // Give up (return null) after visiting this many positions.
  maxNodes?: number;
};

// Returns every board from `start` to the solved board, or null if the board
// is unsolvable or the search gave up.
export const solvePuzzle = (
  start: State,
  { weight = 1, maxNodes = 20_000_000 }: SolveOptions = {},
): State[] | null => {
  if (start.length !== 16 || !isSolvable(start)) return null;
  if (start.every((t, i) => t === GOAL[i])) return [start];

  const tiles = Int8Array.from(start);
  let blank = tiles.indexOf(0);
  const rowLc = [0, 0, 0, 0];
  const colLc = [0, 0, 0, 0];
  let manhattan = 0;
  let conflicts = 0;
  for (let i = 0; i < 16; i++) {
    if (tiles[i]) manhattan += MANHATTAN[tiles[i] * 16 + i];
  }
  for (let k = 0; k < 4; k++) {
    rowLc[k] = rowConflict(tiles, k);
    colLc[k] = colConflict(tiles, k);
    conflicts += rowLc[k] + colLc[k];
  }

  const moves: number[] = []; // position of the tile moved at each step
  let nodes = 0;
  const FOUND = -1;
  const ABORT = -2;

  const dfs = (g: number, bound: number, previousBlank: number): number => {
    const h = manhattan + conflicts;
    const f = g + weight * h;
    if (f > bound) return f;
    if (h === 0) return FOUND;
    if (++nodes > maxNodes) return ABORT;

    let next = Infinity;
    for (const pos of NEIGHBOURS[blank]) {
      if (pos === previousBlank) continue;

      const tile = tiles[pos];
      const from = pos;
      const to = blank;
      const rows = [from >> 2, to >> 2];
      const cols = [from & 3, to & 3];
      const savedManhattan = manhattan;
      const savedConflicts = conflicts;
      const savedRows = [rowLc[rows[0]], rowLc[rows[1]]];
      const savedCols = [colLc[cols[0]], colLc[cols[1]]];

      tiles[to] = tile;
      tiles[from] = 0;
      blank = from;
      manhattan += MANHATTAN[tile * 16 + to] - MANHATTAN[tile * 16 + from];
      for (const r of rows[0] === rows[1] ? [rows[0]] : rows) {
        conflicts -= rowLc[r];
        rowLc[r] = rowConflict(tiles, r);
        conflicts += rowLc[r];
      }
      for (const c of cols[0] === cols[1] ? [cols[0]] : cols) {
        conflicts -= colLc[c];
        colLc[c] = colConflict(tiles, c);
        conflicts += colLc[c];
      }
      moves.push(from);

      const result = dfs(g + 1, bound, to);
      if (result === FOUND || result === ABORT) return result;
      moves.pop();

      tiles[from] = tile;
      tiles[to] = 0;
      blank = to;
      manhattan = savedManhattan;
      conflicts = savedConflicts;
      rowLc[rows[0]] = savedRows[0];
      rowLc[rows[1]] = savedRows[1];
      colLc[cols[0]] = savedCols[0];
      colLc[cols[1]] = savedCols[1];

      if (result < next) next = result;
    }
    return next;
  };

  let bound = weight * (manhattan + conflicts);
  for (;;) {
    const result = dfs(0, bound, -1);
    if (result === FOUND) break;
    if (result === ABORT || !Number.isFinite(result)) return null;
    bound = result;
  }

  // Replay the moves to produce each board along the way.
  const states: State[] = [start];
  const replay = [...start];
  let gap = replay.indexOf(0);
  for (const pos of moves) {
    [replay[gap], replay[pos]] = [replay[pos], replay[gap]];
    gap = pos;
    states.push([...replay]);
  }
  return states;
};

// What the game uses: near-optimal (within 1.5x of the shortest) and almost
// always instant. If a rare board is slow, fall back to a faster, longer
// solution rather than leaving the player waiting.
export const solveQuickly = (start: State): State[] | null =>
  solvePuzzle(start, { weight: 1.5, maxNodes: 4_000_000 }) ??
  solvePuzzle(start, { weight: 2, maxNodes: 20_000_000 });
