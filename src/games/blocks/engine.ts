// Bishwash Blocks: falling-block stacking on a 10 by 20 board, following the
// usual modern rules: a 7-bag randomizer, SRS rotation with wall kicks, a
// hold slot, a next queue, a ghost piece and a lock delay. Plain data and
// functions, no DOM.
//
// The board is ROWS tall with the top HIDDEN rows above the visible area, so
// pieces can spawn off screen. Row 0 is the top. Cells hold 0 for empty or
// 1..7 for the piece that filled them.

export const COLS = 10;
export const ROWS = 22;
export const HIDDEN = 2;

export type Piece = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export const PIECES: Piece[] = ["I", "O", "T", "S", "Z", "J", "L"];
export type Rot = 0 | 1 | 2 | 3;
export type Rng = () => number;
type Cells = [row: number, col: number][];

export const DAS = 0.16;
export const ARR = 0.04;
const LOCK_DELAY = 0.5;
const MAX_RESETS = 15;
export const CLEAR_TIME = 0.32;
const QUEUE_MIN = 7;

// ---------------------------------------------------------------- shapes

const BASE: Record<Piece, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const rotateCw = (m: number[][]) => {
  const n = m.length;
  const out = m.map(() => new Array<number>(n).fill(0));
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) out[c][n - 1 - r] = m[r][c];
  return out;
};

// SHAPES[piece][rotation] is the list of filled [row, col] cells.
export const SHAPES: Record<Piece, Cells[]> = Object.fromEntries(
  PIECES.map((p) => {
    const rots: Cells[] = [];
    let m = BASE[p];
    for (let i = 0; i < 4; i++) {
      const cells: Cells = [];
      m.forEach((row, r) => row.forEach((v, c) => v && cells.push([r, c])));
      rots.push(cells);
      m = rotateCw(m);
    }
    return [p, rots];
  }),
) as Record<Piece, Cells[]>;

export const colorIndex = (p: Piece) => PIECES.indexOf(p) + 1;

// SRS wall kicks, keyed by "from" + "to" rotation (0 spawn, 1 right, 2 flipped,
// 3 left). Offsets are [x, y] with y pointing up, as in the published tables.
const KICKS_JLSTZ: Record<string, [number, number][]> = {
  "01": [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  "10": [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  "12": [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  "21": [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  "23": [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  "32": [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  "30": [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  "03": [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
};
const KICKS_I: Record<string, [number, number][]> = {
  "01": [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ],
  "10": [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ],
  "12": [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ],
  "21": [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ],
  "23": [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ],
  "32": [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ],
  "30": [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ],
  "03": [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ],
};

// ------------------------------------------------------------------ state

export type Active = { type: Piece; rot: Rot; x: number; y: number };
export type Banner = { text: string; sub: string; t: number };

export type Game = {
  rng: Rng;
  board: number[][];
  active: Active | null;
  queue: Piece[];
  hold: Piece | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  combo: number;
  b2b: boolean;
  pieces: number;
  fallT: number;
  // Seconds spent resting on something, or null while still falling.
  lockT: number | null;
  lockResets: number;
  lowestY: number;
  hDir: -1 | 0 | 1;
  hT: number;
  hRepeat: boolean;
  soft: boolean;
  clearing: { rows: number[]; t: number } | null;
  banner: Banner | null;
  over: boolean;
  t: number;
};

export const gravity = (level: number) =>
  Math.max(0.001, Math.pow(0.8 - (level - 1) * 0.007, level - 1));

const emptyBoard = () =>
  Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));

const collides = (board: number[][], cells: Cells, x: number, y: number) =>
  cells.some(([r, c]) => {
    const br = y + r;
    const bc = x + c;
    return bc < 0 || bc >= COLS || br < 0 || br >= ROWS || board[br][bc] !== 0;
  });

const hits = (g: Game, a: Active, dx = 0, dy = 0) =>
  collides(g.board, SHAPES[a.type][a.rot], a.x + dx, a.y + dy);

const refill = (g: Game) => {
  while (g.queue.length < QUEUE_MIN) {
    const bag = [...PIECES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(g.rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    g.queue.push(...bag);
  }
};

export const newGame = (rng: Rng = Math.random): Game => {
  const g: Game = {
    rng,
    board: emptyBoard(),
    active: null,
    queue: [],
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    combo: -1,
    b2b: false,
    pieces: 0,
    fallT: 0,
    lockT: null,
    lockResets: 0,
    lowestY: 0,
    hDir: 0,
    hT: 0,
    hRepeat: false,
    soft: false,
    clearing: null,
    banner: null,
    over: false,
    t: 0,
  };
  refill(g);
  spawn(g);
  return g;
};

// Bring in a piece (the next one, unless a type is given). If it has no room,
// the game is over.
const spawn = (g: Game, type?: Piece) => {
  const p = type ?? (g.queue.shift() as Piece);
  refill(g);
  const a: Active = { type: p, rot: 0, x: p === "O" ? 4 : 3, y: 0 };
  g.canHold = true;
  g.fallT = 0;
  g.lockT = null;
  g.lockResets = 0;
  if (hits(g, a)) {
    g.active = a;
    g.over = true;
    return;
  }
  // Pieces start one row into the board.
  if (!hits(g, a, 0, 1)) a.y = 1;
  g.active = a;
  g.lowestY = a.y;
};

// -------------------------------------------------------------- movement

const grounded = (g: Game) => g.active !== null && hits(g, g.active, 0, 1);

// Called after a successful move or turn: a piece sitting on something gets
// its lock timer wound back, a limited number of times.
const settle = (g: Game) => {
  const a = g.active as Active;
  if (a.y > g.lowestY) {
    g.lowestY = a.y;
    g.lockResets = 0;
  }
  if (grounded(g)) {
    if (g.lockT === null) g.lockT = 0;
    else if (g.lockResets < MAX_RESETS) {
      g.lockT = 0;
      g.lockResets++;
    }
  } else {
    g.lockT = null;
  }
};

const live = (g: Game) => !g.over && g.clearing === null && g.active !== null;

export const move = (g: Game, dx: -1 | 1): boolean => {
  if (!live(g)) return false;
  const a = g.active as Active;
  if (hits(g, a, dx, 0)) return false;
  a.x += dx;
  settle(g);
  return true;
};

export const rotate = (g: Game, dir: 1 | -1): boolean => {
  if (!live(g)) return false;
  const a = g.active as Active;
  if (a.type === "O") return false;
  const to = ((a.rot + dir + 4) % 4) as Rot;
  const kicks = (a.type === "I" ? KICKS_I : KICKS_JLSTZ)[`${a.rot}${to}`];
  for (const [kx, ky] of kicks) {
    const next: Active = { ...a, rot: to, x: a.x + kx, y: a.y - ky };
    if (!hits(g, next)) {
      g.active = next;
      settle(g);
      return true;
    }
  }
  return false;
};

export const setSoft = (g: Game, on: boolean) => {
  g.soft = on;
};

// Hold a direction: moves once straight away, then repeats after a delay.
export const setHorizontal = (g: Game, dir: -1 | 0 | 1) => {
  if (dir === g.hDir) return;
  g.hDir = dir;
  g.hT = 0;
  g.hRepeat = false;
  if (dir !== 0) move(g, dir);
};

export const ghostDrop = (g: Game): number => {
  if (!g.active) return 0;
  let d = 0;
  while (!hits(g, g.active, 0, d + 1)) d++;
  return d;
};

export const hardDrop = (g: Game) => {
  if (!live(g)) return;
  const d = ghostDrop(g);
  (g.active as Active).y += d;
  g.score += 2 * d;
  lock(g);
};

export const holdPiece = (g: Game): boolean => {
  if (!live(g) || !g.canHold) return false;
  const cur = (g.active as Active).type;
  const swap = g.hold;
  g.hold = cur;
  spawn(g, swap ?? undefined);
  g.canHold = false;
  return true;
};

// ---------------------------------------------------------------- locking

const LINE_POINTS = [0, 100, 300, 500, 800];

const lock = (g: Game) => {
  const a = g.active as Active;
  for (const [r, c] of SHAPES[a.type][a.rot]) {
    g.board[a.y + r][a.x + c] = colorIndex(a.type);
  }
  g.pieces++;
  g.active = null;
  g.lockT = null;

  // Locking completely above the visible board ends the game.
  if (SHAPES[a.type][a.rot].every(([r]) => a.y + r < HIDDEN)) {
    g.over = true;
    return;
  }

  const rows: number[] = [];
  for (let r = 0; r < ROWS; r++)
    if (g.board[r].every((v) => v !== 0)) rows.push(r);
  if (rows.length === 0) {
    g.combo = -1;
    spawn(g);
    return;
  }

  const n = rows.length;
  let pts = LINE_POINTS[n] * g.level;
  const b2b = n === 4 && g.b2b;
  if (b2b) pts = Math.floor(pts * 1.5);
  g.b2b = n === 4;
  g.combo++;
  if (g.combo > 0) pts += 50 * g.combo * g.level;
  g.score += pts;
  g.lines += n;
  g.level = 1 + Math.floor(g.lines / 10);
  g.clearing = { rows, t: 0 };

  const names = ["", "", "Double", "Triple", "BISHWASH!"];
  const subs: string[] = [];
  if (b2b) subs.push("Back-to-back");
  if (g.combo > 0) subs.push(`Combo x${g.combo + 1}`);
  if (n >= 2 || subs.length) {
    g.banner = { text: names[n] || "Single", sub: subs.join("  "), t: 0 };
  }
};

const finishClear = (g: Game) => {
  const rows = (g.clearing as { rows: number[] }).rows;
  const kept = g.board.filter((_, r) => !rows.includes(r));
  const fresh = Array.from({ length: rows.length }, () =>
    new Array<number>(COLS).fill(0),
  );
  g.board = [...fresh, ...kept];
  g.clearing = null;
  spawn(g);
};

export const update = (g: Game, dt: number) => {
  g.t += dt;
  if (g.banner) {
    g.banner.t += dt;
    if (g.banner.t > 1.4) g.banner = null;
  }
  if (g.over) return;

  if (g.clearing) {
    g.clearing.t += dt;
    if (g.clearing.t >= CLEAR_TIME) finishClear(g);
    return;
  }
  if (!g.active) return;

  // Held left or right: wait, then repeat.
  if (g.hDir !== 0) {
    g.hT += dt;
    if (!g.hRepeat) {
      if (g.hT >= DAS) {
        g.hRepeat = true;
        g.hT = 0;
        move(g, g.hDir);
      }
    } else {
      while (g.hT >= ARR) {
        g.hT -= ARR;
        if (!move(g, g.hDir)) {
          g.hT = 0;
          break;
        }
      }
    }
  }
  if (!g.active) return;

  // Gravity, twenty times faster while soft dropping.
  const grav = gravity(g.level);
  const interval = g.soft ? grav / 20 : grav;
  g.fallT += dt;
  for (let i = 0; i < 40 && g.fallT >= interval; i++) {
    const a = g.active;
    if (hits(g, a, 0, 1)) {
      g.fallT = 0;
      break;
    }
    a.y++;
    g.fallT -= interval;
    if (g.soft) g.score++;
    if (a.y > g.lowestY) {
      g.lowestY = a.y;
      g.lockResets = 0;
    }
  }

  if (grounded(g)) {
    g.lockT = (g.lockT ?? 0) + dt;
    if (g.lockT >= LOCK_DELAY) lock(g);
  } else {
    g.lockT = null;
  }
};
