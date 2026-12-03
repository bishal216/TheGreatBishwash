import { type Game, LINES, outcomeOf, statusesOf } from "./engine";

export type Level = "easy" | "medium" | "hard";
export const LEVELS: Level[] = ["easy", "medium", "hard"];

export const LEVEL_INFO: Record<Level, { label: string; hint: string }> = {
  easy: { label: "Easy", hint: "Plays mostly at random." },
  medium: {
    label: "Medium",
    hint: "Takes wins, blocks threats and avoids giving you a free move.",
  },
  hard: { label: "Hard", hint: "Thinks ahead for about a second per move." },
};

// How long Hard thinks per move.
const HARD_THINK_MS = 1200;

// ---- A small, fast, mutable copy of the game for searching ----------------
// Marks are 1 (X) and 2 (O). A move is board * 9 + cell.

const OPEN = 0;
const DRAW = 3;

type Sim = {
  cells: Int8Array; // 81
  status: Int8Array; // 9: 0 open, 1 X, 2 O, 3 draw
  filled: Int8Array; // 9: marks on each small board
  forced: number; // board the mover must play in, or -1 for any
  turn: number;
  result: number; // 0 playing, 1 X won, 2 O won, 3 draw
};

const LINES_BY_CELL: number[][][] = Array.from({ length: 9 }, (_, cell) =>
  LINES.filter((line) => line.includes(cell)),
);

const copy = (s: Sim): Sim => ({
  cells: s.cells.slice(),
  status: s.status.slice(),
  filled: s.filled.slice(),
  forced: s.forced,
  turn: s.turn,
  result: s.result,
});

// Does `who` own a full line through `cell` in this 9-long section?
const completesLine = (
  values: Int8Array,
  offset: number,
  cell: number,
  who: number,
) => {
  for (const [a, b, c] of LINES_BY_CELL[cell]) {
    if (
      values[offset + a] === who &&
      values[offset + b] === who &&
      values[offset + c] === who
    ) {
      return true;
    }
  }
  return false;
};

const apply = (s: Sim, board: number, cell: number) => {
  const who = s.turn;
  s.cells[board * 9 + cell] = who;
  s.filled[board]++;
  if (completesLine(s.cells, board * 9, cell, who)) {
    s.status[board] = who;
    if (completesLine(s.status, 0, board, who)) s.result = who;
  } else if (s.filled[board] === 9) {
    s.status[board] = DRAW;
  }
  if (s.result === 0 && s.status.every((v) => v !== OPEN)) s.result = DRAW;
  s.forced = s.status[cell] === OPEN ? cell : -1;
  s.turn = 3 - who;
};

const legalMoves = (s: Sim): number[] => {
  const moves: number[] = [];
  if (s.result !== 0) return moves;
  for (let board = 0; board < 9; board++) {
    if (s.status[board] !== OPEN) continue;
    if (s.forced >= 0 && s.forced !== board) continue;
    for (let cell = 0; cell < 9; cell++) {
      if (s.cells[board * 9 + cell] === 0) moves.push(board * 9 + cell);
    }
  }
  return moves;
};

const scratch = new Int8Array(81);
const randomMove = (s: Sim): number => {
  let n = 0;
  for (let board = 0; board < 9; board++) {
    if (s.status[board] !== OPEN) continue;
    if (s.forced >= 0 && s.forced !== board) continue;
    for (let cell = 0; cell < 9; cell++) {
      if (s.cells[board * 9 + cell] === 0) scratch[n++] = board * 9 + cell;
    }
  }
  return scratch[Math.floor(Math.random() * n)];
};

const fromGame = (game: Game): Sim => {
  const cells = new Int8Array(81);
  const filled = new Int8Array(9);
  game.cells.forEach((row, b) =>
    row.forEach((v, c) => {
      if (v) {
        cells[b * 9 + c] = v === "X" ? 1 : 2;
        filled[b]++;
      }
    }),
  );
  const status = Int8Array.from(
    statusesOf(game.cells).map((v) =>
      v === "X" ? 1 : v === "O" ? 2 : v === "draw" ? DRAW : OPEN,
    ),
  );
  const outcome = outcomeOf(statusesOf(game.cells));
  return {
    cells,
    status,
    filled,
    forced: game.forced ?? -1,
    turn: game.turn === "X" ? 1 : 2,
    result: outcome.winner
      ? outcome.winner === "X"
        ? 1
        : 2
      : outcome.draw
        ? DRAW
        : 0,
  };
};

// Would `who` complete a line on this small board by playing `cell`?
const winsBoard = (s: Sim, board: number, cell: number, who: number) => {
  const index = board * 9 + cell;
  s.cells[index] = who;
  const wins = completesLine(s.cells, board * 9, cell, who);
  s.cells[index] = 0;
  return wins;
};

const canWinBoard = (s: Sim, board: number, who: number) => {
  for (let cell = 0; cell < 9; cell++) {
    if (s.cells[board * 9 + cell] === 0 && winsBoard(s, board, cell, who)) {
      return true;
    }
  }
  return false;
};

// ---- Easy -----------------------------------------------------------------

const easyMove = (s: Sim): number => {
  const moves = legalMoves(s);
  // Half the time, grab a small board if one is there for the taking.
  if (Math.random() < 0.5) {
    const grabs = moves.filter((m) =>
      winsBoard(s, Math.floor(m / 9), m % 9, s.turn),
    );
    if (grabs.length) return grabs[Math.floor(Math.random() * grabs.length)];
  }
  return moves[Math.floor(Math.random() * moves.length)];
};

// ---- Medium: rules of thumb, one move ahead --------------------------------

const CORNERS = [0, 2, 6, 8];

const mediumMove = (s: Sim): number => {
  const me = s.turn;
  const opponent = 3 - me;
  let best = -Infinity;
  let bestMove = -1;

  for (const move of legalMoves(s)) {
    const board = Math.floor(move / 9);
    const cell = move % 9;
    let score = Math.random() * 3;

    const next = copy(s);
    apply(next, board, cell);
    if (next.result === me) return move;
    if (next.result === 3 - me) score -= 1000;

    if (winsBoard(s, board, cell, me)) {
      score += 100 + (board === 4 ? 15 : CORNERS.includes(board) ? 8 : 0);
    }
    if (winsBoard(s, board, cell, opponent)) score += 60;

    if (next.result === 0) {
      // Don't hand the opponent a free choice or an easy board.
      if (next.forced === -1) score -= 35;
      else if (canWinBoard(next, next.forced, opponent)) score -= 90;
      // Never allow an immediate loss.
      for (const reply of legalMoves(next)) {
        const after = copy(next);
        apply(after, Math.floor(reply / 9), reply % 9);
        if (after.result === opponent) {
          score -= 1000;
          break;
        }
      }
    }

    score += cell === 4 ? 6 : CORNERS.includes(cell) ? 3 : 0;
    if (score > best) {
      best = score;
      bestMove = move;
    }
  }
  return bestMove;
};

// ---- Hard: Monte Carlo tree search -----------------------------------------
// Try moves by playing thousands of random games to the end, and keep
// investing in the moves that win most often.

type Node = {
  parent: Node | null;
  move: number;
  mover: number; // who made `move` to reach this node
  state: Sim;
  untried: number[];
  children: Node[];
  visits: number;
  wins: number;
};

const makeNode = (
  parent: Node | null,
  move: number,
  mover: number,
  state: Sim,
): Node => ({
  parent,
  move,
  mover,
  state,
  untried: legalMoves(state),
  children: [],
  visits: 0,
  wins: 0,
});

const EXPLORATION = 1.4;

const hardMove = (root: Sim, thinkMs: number): number => {
  const rootMoves = legalMoves(root);
  if (rootMoves.length === 1) return rootMoves[0];
  for (const move of rootMoves) {
    const trial = copy(root);
    apply(trial, Math.floor(move / 9), move % 9);
    if (trial.result === root.turn) return move; // wins on the spot
  }

  const rootNode = makeNode(null, -1, 3 - root.turn, root);
  const deadline = performance.now() + thinkMs;

  for (let i = 0; ; i++) {
    if ((i & 63) === 0 && performance.now() > deadline) break;

    // Walk down to a node that still has an untried move.
    let node = rootNode;
    while (node.untried.length === 0 && node.children.length > 0) {
      const logVisits = Math.log(node.visits);
      let pick = node.children[0];
      let pickScore = -Infinity;
      for (const child of node.children) {
        const score =
          child.wins / child.visits +
          EXPLORATION * Math.sqrt(logVisits / child.visits);
        if (score > pickScore) {
          pickScore = score;
          pick = child;
        }
      }
      node = pick;
    }

    if (node.untried.length > 0) {
      const at = Math.floor(Math.random() * node.untried.length);
      const move = node.untried[at];
      node.untried[at] = node.untried[node.untried.length - 1];
      node.untried.pop();
      const state = copy(node.state);
      apply(state, Math.floor(move / 9), move % 9);
      const child = makeNode(node, move, node.state.turn, state);
      node.children.push(child);
      node = child;
    }

    const game = copy(node.state);
    while (game.result === 0) {
      const move = randomMove(game);
      apply(game, Math.floor(move / 9), move % 9);
    }

    for (let n: Node | null = node; n; n = n.parent) {
      n.visits++;
      if (game.result === n.mover) n.wins += 1;
      else if (game.result === DRAW) n.wins += 0.5;
    }
  }

  let best = rootNode.children[0];
  for (const child of rootNode.children) {
    if (child.visits > best.visits) best = child;
  }
  return best.move;
};

// ---- Entry point -----------------------------------------------------------

export const chooseMove = (
  game: Game,
  level: Level,
  thinkMs = HARD_THINK_MS,
): { board: number; cell: number } => {
  const sim = fromGame(game);
  const move =
    level === "easy"
      ? easyMove(sim)
      : level === "medium"
        ? mediumMove(sim)
        : hardMove(sim, thinkMs);
  return { board: Math.floor(move / 9), cell: move % 9 };
};
