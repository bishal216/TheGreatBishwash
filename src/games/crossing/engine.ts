// Bishwash Crossing: hop forward across endless lanes of grass, road, river
// and rail. Everything here is plain data and functions (no DOM), so it can be
// tested on its own and drawn by render.ts.
//
// Coordinates: x is in tiles from the left edge (a tile spans x..x+1), and rows
// count upwards, so "up" is row + 1. The camera sits at `cam`, the row at the
// bottom edge of the screen.

export const COLS = 11;
export const VIEW_ROWS = 13;
export const HOP_TIME = 0.11;
export const START_COL = 5;
// Rows of screen kept below the player while they are ahead of the creep.
const CAM_LEAD = 4;

export const TRAIN_LEN = 12;
const TRAIN_SPEED = 30;
const TRAIN_WARN = 1.3;

export type Dir = "up" | "down" | "left" | "right";
export type Rng = () => number;

export type Mover = { x0: number; len: number; tint: number };
export type GrassLane = { kind: "grass"; trees: boolean[] };
// Roads carry cars, rivers carry logs. Both are a ring of movers that wraps
// around, so the lane never runs out and never empties.
export type MovingLane = {
  kind: "road" | "river";
  dir: 1 | -1;
  speed: number;
  ring: number;
  seam: number;
  movers: Mover[];
};
export type RailLane = {
  kind: "rail";
  dir: 1 | -1;
  wait: number;
  cycle: number;
  offset: number;
};
export type Lane = GrassLane | MovingLane | RailLane;
type Kind = Lane["kind"];

type Block = { kind: Kind; left: number; dir: 1 | -1 };
export type World = {
  lanes: Map<number, Lane>;
  top: number;
  block: Block;
  rng: Rng;
};

export type Cause = "car" | "train" | "water" | "swept" | "behind";
export type Hop = {
  fromX: number;
  fromRow: number;
  toX: number;
  toRow: number;
  p: number;
};
export type Game = {
  world: World;
  t: number;
  x: number;
  row: number;
  hop: Hop | null;
  queue: Dir | null;
  facing: 1 | -1;
  started: boolean;
  score: number;
  cam: number;
  autoCam: number;
  over: Cause | null;
  overT: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const int = (rng: Rng, lo: number, hi: number) =>
  lo + Math.floor(rng() * (hi - lo + 1));

// ---------------------------------------------------------------- lanes

const makeGrass = (rng: Rng, safe: boolean): GrassLane => {
  const trees = new Array<boolean>(COLS).fill(false);
  const count = safe ? 2 : int(rng, 0, 4);
  for (let i = 0; i < count; i++) {
    const c = int(rng, 0, COLS - 1);
    // Keep the spawn point clear.
    if (safe && Math.abs(c - START_COL) <= 1) continue;
    trees[c] = true;
  }
  return { kind: "grass", trees };
};

// Lay movers around a ring. Wrapping happens between `seam` and `seam + ring`,
// both of which are off screen, so nothing pops in or out.
const makeMoving = (
  rng: Rng,
  kind: "road" | "river",
  dir: 1 | -1,
  speed: number,
  maxLen: number,
  len: () => number,
  gap: () => number,
): MovingLane => {
  const seam = -(maxLen + 1);
  const minRing = COLS + 2 * (maxLen + 1);
  const movers: Mover[] = [];
  let cursor = 0;
  while (cursor < minRing) {
    const l = len();
    movers.push({ x0: seam + cursor, len: l, tint: int(rng, 0, 5) });
    cursor += l + gap();
  }
  const shift = rng() * cursor;
  for (const m of movers) m.x0 += shift;
  return { kind, dir, speed, ring: cursor, seam, movers };
};

const makeRoad = (rng: Rng, dir: 1 | -1, d: number): MovingLane =>
  makeMoving(
    rng,
    "road",
    dir,
    (1.4 + rng() * 2.4) * (1 + d * 0.7),
    2,
    () => (rng() < 0.3 ? 2 : 1),
    () => 2.2 + rng() * (3.6 - d * 1.4),
  );

const makeRiver = (rng: Rng, dir: 1 | -1, d: number): MovingLane =>
  makeMoving(
    rng,
    "river",
    dir,
    (0.8 + rng() * 1.4) * (1 + d * 0.5),
    4,
    () => int(rng, 2, 4),
    () => 1.2 + rng() * 1.6,
  );

const makeRail = (rng: Rng, dir: 1 | -1): RailLane => {
  const wait = 1.8 + rng() * 3.2;
  const cycle = wait + TRAIN_WARN + (COLS + TRAIN_LEN) / TRAIN_SPEED;
  return { kind: "rail", dir, wait, cycle, offset: rng() * cycle };
};

const pickKind = (rng: Rng, row: number, prev: Kind, d: number): Kind => {
  // Every hazard block is followed by a breather of grass.
  if (prev !== "grass") return "grass";
  const road = 5;
  const river = 3 + 2 * d;
  const rail = row > 10 ? 1.5 + 1.5 * d : 0;
  let roll = rng() * (road + river + rail);
  if ((roll -= road) < 0) return "road";
  if ((roll -= river) < 0) return "river";
  return "rail";
};

const blockLength = (rng: Rng, kind: Kind, d: number) => {
  switch (kind) {
    case "grass":
      return rng() < 0.35 ? 2 : 1;
    case "road":
      return int(rng, 1, 3 + Math.round(d));
    case "river":
      return int(rng, 1, 2 + Math.round(d));
    case "rail":
      return rng() < 0.4 ? 2 : 1;
  }
};

const generateRow = (world: World, row: number): Lane => {
  const { rng, block } = world;
  const d = Math.min(1, row / 80);
  if (row <= 1) return makeGrass(rng, true);

  if (block.left === 0) {
    block.kind = pickKind(rng, row, block.kind, d);
    block.left = blockLength(rng, block.kind, d);
    block.dir = rng() < 0.5 ? 1 : -1;
  }
  block.left--;
  // Neighbouring lanes flow in opposite directions.
  block.dir = block.dir === 1 ? -1 : 1;

  switch (block.kind) {
    case "road":
      return makeRoad(rng, block.dir, d);
    case "river":
      return makeRiver(rng, block.dir, d);
    case "rail":
      return makeRail(rng, block.dir);
    default:
      return makeGrass(rng, false);
  }
};

export const createWorld = (rng: Rng): World => ({
  lanes: new Map(),
  top: 1,
  block: { kind: "grass", left: 0, dir: 1 },
  rng,
});

export const laneAt = (world: World, row: number): Lane => {
  if (row <= 1) {
    let lane = world.lanes.get(row);
    if (!lane) {
      lane = makeGrass(world.rng, true);
      world.lanes.set(row, lane);
    }
    return lane;
  }
  while (world.top < row) {
    world.top++;
    world.lanes.set(world.top, generateRow(world, world.top));
  }
  return world.lanes.get(row) as Lane;
};

// ------------------------------------------------------------- hazards

export const moverLeft = (lane: MovingLane, m: Mover, t: number): number => {
  const p = m.x0 + lane.dir * lane.speed * t;
  return ((((p - lane.seam) % lane.ring) + lane.ring) % lane.ring) + lane.seam;
};

export const railState = (lane: RailLane, t: number) => {
  const phase = (t + lane.offset) % lane.cycle;
  const warning = phase >= lane.wait;
  const run = phase - lane.wait - TRAIN_WARN;
  let left: number | null = null;
  if (run >= 0) {
    const u = run * TRAIN_SPEED;
    left = lane.dir === 1 ? -TRAIN_LEN + u : COLS - u;
  }
  return { warning, left };
};

const overlaps = (aL: number, aR: number, bL: number, bR: number) =>
  aL < bR && aR > bL;

export const hazardHit = (lane: Lane, t: number, x: number): boolean => {
  const pl = x + 0.2;
  const pr = x + 0.8;
  if (lane.kind === "road") {
    return lane.movers.some((m) => {
      const l = moverLeft(lane, m, t);
      return overlaps(l + 0.06, l + m.len - 0.06, pl, pr);
    });
  }
  if (lane.kind === "rail") {
    const s = railState(lane, t);
    return s.left !== null && overlaps(s.left, s.left + TRAIN_LEN, pl, pr);
  }
  return false;
};

export const onLog = (lane: Lane, t: number, x: number): boolean => {
  if (lane.kind !== "river") return false;
  const cx = x + 0.5;
  return lane.movers.some((m) => {
    const l = moverLeft(lane, m, t);
    return cx >= l && cx <= l + m.len;
  });
};

// ---------------------------------------------------------------- game

export const newGame = (rng: Rng = Math.random): Game => ({
  world: createWorld(rng),
  t: 0,
  x: START_COL,
  row: 0,
  hop: null,
  queue: null,
  facing: 1,
  started: false,
  score: 0,
  cam: -CAM_LEAD,
  autoCam: -CAM_LEAD,
  over: null,
  overT: 0,
});

export const rowF = (g: Game) =>
  g.hop ? lerp(g.hop.fromRow, g.hop.toRow, g.hop.p) : g.row;
export const xF = (g: Game) =>
  g.hop ? lerp(g.hop.fromX, g.hop.toX, g.hop.p) : g.x;

// How fast the screen creeps forward. It never stops, so dithering is deadly.
export const creepSpeed = (score: number) => Math.min(1.1, 0.4 + score * 0.01);

export const queueMove = (g: Game, dir: Dir) => {
  if (!g.over) g.queue = dir;
};

const die = (g: Game, cause: Cause) => {
  g.over = cause;
  g.overT = 0;
  g.queue = null;
};

const tryHop = (g: Game, dir: Dir): boolean => {
  let toRow = g.row;
  let toX = g.x;
  if (dir === "up") toRow++;
  else if (dir === "down") toRow--;
  else toX += dir === "left" ? -1 : 1;

  const target = laneAt(g.world, toRow);
  if (target.kind !== "river") {
    toX = Math.min(COLS - 1, Math.max(0, Math.round(toX)));
  } else if (dir === "left" || dir === "right") {
    if (toX < 0 || toX > COLS - 1) return false;
  }
  if (target.kind === "grass" && target.trees[toX]) return false;

  g.hop = { fromX: g.x, fromRow: g.row, toX, toRow, p: 0 };
  if (dir === "left") g.facing = -1;
  if (dir === "right") g.facing = 1;
  g.started = true;
  return true;
};

const land = (g: Game) => {
  const h = g.hop as Hop;
  g.hop = null;
  g.x = h.toX;
  g.row = h.toRow;
  const lane = laneAt(g.world, g.row);
  if (lane.kind === "river" && !onLog(lane, g.t, g.x)) {
    die(g, "water");
    return;
  }
  if (g.row > g.score) g.score = g.row;
  if (g.queue) {
    const d = g.queue;
    g.queue = null;
    tryHop(g, d);
  }
};

export const update = (g: Game, dt: number) => {
  g.t += dt;
  if (g.over) {
    g.overT += dt;
    return;
  }

  if (!g.hop && g.queue) {
    const d = g.queue;
    g.queue = null;
    tryHop(g, d);
  }

  if (g.hop) {
    g.hop.p += dt / HOP_TIME;
    if (g.hop.p >= 1) land(g);
  } else {
    // Standing on a log: ride it.
    const lane = laneAt(g.world, g.row);
    if (lane.kind === "river") {
      g.x += lane.dir * lane.speed * dt;
      if (g.x < -0.5 || g.x > COLS - 0.5) die(g, "swept");
    }
  }
  if (g.over) return;

  const rf = rowF(g);
  const lane = laneAt(g.world, Math.round(rf));
  if (hazardHit(lane, g.t, xF(g))) {
    die(g, lane.kind === "rail" ? "train" : "car");
    return;
  }

  if (g.started) g.autoCam += creepSpeed(g.score) * dt;
  const target = Math.max(rf - CAM_LEAD, g.autoCam);
  if (target > g.cam) g.cam += (target - g.cam) * Math.min(1, dt * 7);
  if (rf + 0.5 < g.cam) die(g, "behind");

  // Keep the world generated a little past the top of the screen.
  laneAt(g.world, Math.ceil(g.cam) + VIEW_ROWS + 2);
};
