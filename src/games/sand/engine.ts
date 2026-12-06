// Bishwash Sand: a falling-block game where the blocks turn to sand.
//
// Pieces fall as solid blocks, but the moment one lands it dissolves into
// coloured grains that flow and pile up like sand. Join a colour from the left
// wall to the right wall, touching end to end, and all of it disappears.
// Whatever was above falls into the gap and can set off a chain.
//
// The world is a W by H grid of grains. A piece cell is CELL by CELL grains.
// Plain data and functions, no DOM.

export const W = 80;
export const H = 160;
export const CELL = 8;

export const COLORS = 4;
// Grid values: 0 empty, 1..COLORS sand, and COLORS + color for a grain that
// belongs to the falling piece. Others treat piece grains as solid, but they
// never move or count towards a connection.
const PIECE = COLORS;

export type Piece = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export const PIECES: Piece[] = ["I", "O", "T", "S", "Z", "J", "L"];
export type Rng = () => number;
type Cells = [row: number, col: number][];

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

const sizeOf = (p: Piece) => BASE[p].length;

// ---------------------------------------------------------------- tuning

const SAND_RATE = 120; // simulation steps per second
const CHECK_EVERY = 10; // steps between looks for a connection
const MOVE_SPEED = 64; // grains per second while a direction is held
const SOFT_SPEED = 260;
const LOCK_DELAY = 0.35;
const MAX_RESETS = 12;
const SPAWN_DELAY = 0.25;
export const FLASH_TIME = 0.35;
const CHAIN_WINDOW = 2;
const POINTS_PER_LEVEL = 1000;

export const fallSpeed = (level: number) => Math.min(120, 36 + 7 * (level - 1));

// ------------------------------------------------------------------ state

export type Active = {
  type: Piece;
  rot: number;
  color: number;
  x: number;
  y: number;
  id: number;
};
export type Banner = { text: string; sub: string; t: number };
export type Queued = { type: Piece; color: number };

export type Game = {
  rng: Rng;
  colors: number;
  cell: Uint8Array;
  shade: Uint8Array;
  flash: Uint8Array;
  active: Active | null;
  queue: Queued[];
  bag: Piece[];
  ghost: number;
  score: number;
  level: number;
  clears: number;
  chain: number;
  lastClearT: number;
  steps: number;
  stepAcc: number;
  fallAcc: number;
  moveAcc: number;
  lockT: number | null;
  lockResets: number;
  spawnT: number | null;
  hDir: -1 | 0 | 1;
  soft: boolean;
  clearing: { idx: number[]; t: number } | null;
  banner: Banner | null;
  pieces: number;
  over: boolean;
  t: number;
  nextId: number;
};

const grainShade = (a: number, b: number, id: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + id * 37.719) * 43758.5453;
  return Math.floor((s - Math.floor(s)) * 3);
};

export const newGame = (rng: Rng = Math.random, colors = COLORS): Game => {
  const g: Game = {
    rng,
    colors,
    cell: new Uint8Array(W * H),
    shade: new Uint8Array(W * H),
    flash: new Uint8Array(W * H),
    active: null,
    queue: [],
    bag: [],
    ghost: 0,
    score: 0,
    level: 1,
    clears: 0,
    chain: 0,
    lastClearT: -99,
    steps: 0,
    stepAcc: 0,
    fallAcc: 0,
    moveAcc: 0,
    lockT: null,
    lockResets: 0,
    spawnT: 0,
    hDir: 0,
    soft: false,
    clearing: null,
    banner: null,
    pieces: 0,
    over: false,
    t: 0,
    nextId: 1,
  };
  refill(g);
  return g;
};

const refill = (g: Game) => {
  while (g.queue.length < 3) {
    if (g.bag.length === 0) {
      g.bag = [...PIECES];
      for (let i = g.bag.length - 1; i > 0; i--) {
        const j = Math.floor(g.rng() * (i + 1));
        [g.bag[i], g.bag[j]] = [g.bag[j], g.bag[i]];
      }
    }
    g.queue.push({
      type: g.bag.pop() as Piece,
      color: 1 + Math.floor(g.rng() * g.colors),
    });
  }
};

// --------------------------------------------------------- piece in grid

const pieceCells = (a: Active) => SHAPES[a.type][a.rot];

// Does the piece fit at (x, y)? Only meaningful while it is not drawn in the
// grid, so callers erase it first.
const fits = (g: Game, type: Piece, rot: number, x: number, y: number) => {
  for (const [r, c] of SHAPES[type][rot]) {
    const x0 = x + c * CELL;
    const y0 = y + r * CELL;
    if (x0 < 0 || y0 < 0 || x0 + CELL > W || y0 + CELL > H) return false;
    for (let yy = y0; yy < y0 + CELL; yy++) {
      const row = yy * W;
      for (let xx = x0; xx < x0 + CELL; xx++)
        if (g.cell[row + xx] !== 0) return false;
    }
  }
  return true;
};

const paint = (g: Game, a: Active, on: boolean) => {
  for (const [r, c] of pieceCells(a)) {
    for (let j = 0; j < CELL; j++) {
      for (let i = 0; i < CELL; i++) {
        const idx = (a.y + r * CELL + j) * W + a.x + c * CELL + i;
        if (on) {
          g.cell[idx] = PIECE + a.color;
          g.shade[idx] = grainShade(c * CELL + i, r * CELL + j, a.id);
        } else {
          g.cell[idx] = 0;
        }
      }
    }
  }
};

const withPieceLifted = <T>(g: Game, fn: (a: Active) => T): T => {
  const a = g.active as Active;
  paint(g, a, false);
  try {
    return fn(a);
  } finally {
    paint(g, a, true);
  }
};

const resting = (g: Game) =>
  withPieceLifted(g, (a) => !fits(g, a.type, a.rot, a.x, a.y + 1));

const refreshGhost = (g: Game) => {
  if (!g.active) {
    g.ghost = 0;
    return;
  }
  g.ghost = withPieceLifted(g, (a) => {
    let d = 0;
    while (fits(g, a.type, a.rot, a.x, a.y + d + 1)) d++;
    return d;
  });
};

const spawn = (g: Game) => {
  const q = g.queue.shift() as Queued;
  refill(g);
  const n = sizeOf(q.type);
  const rows = SHAPES[q.type][0].map(([r]) => r);
  const a: Active = {
    type: q.type,
    rot: 0,
    color: q.color,
    x: Math.floor((W - n * CELL) / 2),
    y: -Math.min(...rows) * CELL,
    id: g.nextId++,
  };
  if (!fits(g, a.type, a.rot, a.x, a.y)) {
    g.over = true;
    return;
  }
  g.active = a;
  paint(g, a, true);
  g.fallAcc = 0;
  g.lockT = null;
  g.lockResets = 0;
  g.spawnT = null;
  refreshGhost(g);
};

export const tryMove = (g: Game, dx: number, dy: number): boolean => {
  if (!g.active || g.over) return false;
  const a = g.active;
  const ok = withPieceLifted(g, () =>
    fits(g, a.type, a.rot, a.x + dx, a.y + dy),
  );
  if (!ok) return false;
  paint(g, a, false);
  a.x += dx;
  a.y += dy;
  paint(g, a, true);
  if (dx !== 0 && g.lockT !== null && g.lockResets < MAX_RESETS && resting(g)) {
    g.lockT = 0;
    g.lockResets++;
  }
  refreshGhost(g);
  return true;
};

const KICK_X = [0, -2, 2, -4, 4, -8, 8, -12, 12, -16, 16];
const KICK_Y = [0, -4, -8];

export const rotate = (g: Game, dir: 1 | -1 = 1): boolean => {
  if (!g.active || g.over || g.active.type === "O") return false;
  const a = g.active;
  const to = (a.rot + dir + 4) % 4;
  const found = withPieceLifted(g, () => {
    for (const ky of KICK_Y)
      for (const kx of KICK_X)
        if (fits(g, a.type, to, a.x + kx, a.y + ky)) return [kx, ky];
    return null;
  });
  if (!found) return false;
  paint(g, a, false);
  a.rot = to;
  a.x += found[0];
  a.y += found[1];
  paint(g, a, true);
  if (g.lockT !== null && g.lockResets < MAX_RESETS && resting(g)) {
    g.lockT = 0;
    g.lockResets++;
  }
  refreshGhost(g);
  return true;
};

export const setHorizontal = (g: Game, dir: -1 | 0 | 1) => {
  if (dir === g.hDir) return;
  g.hDir = dir;
  g.moveAcc = 0;
  if (dir !== 0) tryMove(g, dir * 2, 0);
};
export const setSoft = (g: Game, on: boolean) => {
  g.soft = on;
};

export const hardDrop = (g: Game) => {
  if (!g.active || g.over) return;
  const d = g.ghost;
  paint(g, g.active, false);
  g.active.y += d;
  paint(g, g.active, true);
  lock(g);
};

// The piece lets go: its grains become ordinary sand.
const lock = (g: Game) => {
  const a = g.active as Active;
  for (const [r, c] of pieceCells(a)) {
    for (let j = 0; j < CELL; j++)
      for (let i = 0; i < CELL; i++) {
        const idx = (a.y + r * CELL + j) * W + a.x + c * CELL + i;
        g.cell[idx] = a.color;
      }
  }
  g.active = null;
  g.ghost = 0;
  g.pieces++;
  g.lockT = null;
  g.spawnT = SPAWN_DELAY;
};

// ----------------------------------------------------------------- sand

// One step of falling sand. Grains fall straight down if they can, otherwise
// slide diagonally. Returns how many grains moved.
export const stepSand = (g: Game): number => {
  const { cell, shade, flash } = g;
  let moved = 0;
  for (let y = H - 2; y >= 0; y--) {
    const ltr = ((g.steps + y) & 1) === 0;
    for (let k = 0; k < W; k++) {
      const x = ltr ? k : W - 1 - k;
      const i = y * W + x;
      const c = cell[i];
      if (c === 0 || c > PIECE || flash[i] !== 0) continue;
      const below = i + W;
      let to = -1;
      if (cell[below] === 0) to = below;
      else {
        const d = g.rng() < 0.5 ? -1 : 1;
        const x1 = x + d;
        const x2 = x - d;
        if (x1 >= 0 && x1 < W && cell[below + d] === 0) to = below + d;
        else if (x2 >= 0 && x2 < W && cell[below - d] === 0) to = below - d;
      }
      if (to >= 0) {
        cell[to] = c;
        shade[to] = shade[i];
        cell[i] = 0;
        moved++;
      }
    }
  }
  g.steps++;
  return moved;
};

// Find every run of one colour that touches both walls. Grains touch when they
// are next to each other, diagonals included, since sand piles that way.
export const findConnections = (g: Game): number[] => {
  const { cell, flash } = g;
  const seen = new Uint8Array(W * H);
  const stack: number[] = [];
  const out: number[] = [];
  for (let start = 0; start < W * H; start++) {
    const color = cell[start];
    if (color === 0 || color > PIECE || seen[start] || flash[start]) continue;
    const comp: number[] = [];
    let minX = W;
    let maxX = -1;
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop() as number;
      comp.push(i);
      const x = i % W;
      const y = (i - x) / W;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= W || (dx === 0 && dy === 0)) continue;
          const j = ny * W + nx;
          if (!seen[j] && cell[j] === color && !flash[j]) {
            seen[j] = 1;
            stack.push(j);
          }
        }
      }
    }
    if (minX === 0 && maxX === W - 1) out.push(...comp);
  }
  return out;
};

const startClear = (g: Game, idx: number[]) => {
  for (const i of idx) g.flash[i] = 1;
  g.clearing = { idx, t: 0 };
  g.chain = g.t - g.lastClearT <= CHAIN_WINDOW ? g.chain + 1 : 1;
  g.lastClearT = g.t;
  g.clears++;
  const pts = Math.round(idx.length / 8) * g.chain;
  g.score += pts;
  g.level = 1 + Math.floor(g.score / POINTS_PER_LEVEL);
  g.banner = {
    text: `+${pts}`,
    sub: g.chain > 1 ? `Chain x${g.chain}` : "",
    t: 0,
  };
};

export const update = (g: Game, dt: number) => {
  g.t += dt;
  if (g.banner) {
    g.banner.t += dt;
    if (g.banner.t > 1.3) g.banner = null;
  }
  if (g.over) return;

  // Sand runs at a fixed rate, whatever the frame rate.
  g.stepAcc += dt * SAND_RATE;
  let n = 0;
  while (g.stepAcc >= 1 && n++ < 6) {
    g.stepAcc -= 1;
    stepSand(g);
    if (g.steps % CHECK_EVERY === 0 && !g.clearing) {
      const hit = findConnections(g);
      if (hit.length) startClear(g, hit);
    }
  }
  if (g.stepAcc > 6) g.stepAcc = 0;

  if (g.clearing) {
    g.clearing.t += dt;
    if (g.clearing.t >= FLASH_TIME) {
      for (const i of g.clearing.idx) {
        g.cell[i] = 0;
        g.flash[i] = 0;
      }
      g.clearing = null;
    }
  }

  if (!g.active) {
    if (g.spawnT !== null) {
      g.spawnT -= dt;
      if (g.spawnT <= 0) spawn(g);
    }
    return;
  }

  if (g.hDir !== 0) {
    g.moveAcc += MOVE_SPEED * dt;
    while (g.moveAcc >= 1) {
      g.moveAcc -= 1;
      if (!tryMove(g, g.hDir, 0)) {
        g.moveAcc = 0;
        break;
      }
    }
  }

  const speed = g.soft ? SOFT_SPEED : fallSpeed(g.level);
  g.fallAcc += speed * dt;
  while (g.fallAcc >= 1) {
    if (!tryMove(g, 0, 1)) {
      g.fallAcc = 0;
      break;
    }
    g.fallAcc -= 1;
  }

  if (resting(g)) {
    g.lockT = (g.lockT ?? 0) + dt;
    if (g.lockT >= LOCK_DELAY) lock(g);
  } else {
    g.lockT = null;
  }
};
