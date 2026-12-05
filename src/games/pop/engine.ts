// Bishwash Pop: a shooter at the bottom fires a rope straight up. Bouncing
// bubbles split into two smaller ones when popped; clear them all before the
// clock runs out, and without touching any. Plain data and functions, no DOM.
//
// Coordinates are world units: x runs 0..W left to right, y runs 0..H from the
// floor up. The renderer shows a little ground below y = 0.

export const W = 16;
export const H = 10;
export const GROUND = 0.5;

const G = 14;
export type Lvl = 1 | 2 | 3 | 4;
export const RADII: Record<Lvl, number> = { 1: 0.3, 2: 0.5, 3: 0.8, 4: 1.2 };
// Height of the centre at the top of each bounce, so bigger bubbles go higher.
const APEX: Record<Lvl, number> = { 1: 3.4, 2: 4.6, 3: 6.0, 4: 7.4 };
const POINTS: Record<Lvl, number> = { 1: 300, 2: 200, 3: 150, 4: 100 };

export const PLAYER_HALF = 0.32;
export const PLAYER_H = 1.0;
const PLAYER_SPEED = 6.5;
const ROPE_SPEED = 16;
const ROPE_HOLD = 0.25;
const INTRO = 1.3;
const DEAD = 1.5;
const CLEAR = 2.2;
const FREEZE_TIME = 4;
const START_LIVES = 3;

export type Rng = () => number;
export type Bubble = { x: number; y: number; vx: number; vy: number; lvl: Lvl };
export type Rope = { x: number; top: number; hold: number; done: boolean };
export type DropKind = "double" | "shield" | "freeze" | "life";
export type Drop = { kind: DropKind; x: number; y: number; age: number };
export type Burst = { x: number; y: number; lvl: Lvl; t: number };
export type Phase = "intro" | "play" | "dead" | "clear" | "over";

export type Game = {
  rng: Rng;
  level: number;
  lives: number;
  score: number;
  timeLeft: number;
  timeTotal: number;
  phase: Phase;
  phaseT: number;
  deadBy: "hit" | "time";
  bonus: number;
  px: number;
  facing: 1 | -1;
  left: boolean;
  right: boolean;
  fireHeld: boolean;
  fireQ: boolean;
  bubbles: Bubble[];
  ropes: Rope[];
  drops: Drop[];
  bursts: Burst[];
  speed: number;
  double: boolean;
  shield: boolean;
  freeze: number;
  invuln: number;
  t: number;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------- levels

const PLANS: Lvl[][] = [
  [2, 2],
  [3],
  [3, 3],
  [4],
  [4, 3],
  [4, 4],
  [4, 3, 3],
  [4, 4, 3],
  [4, 4, 4],
];

export const levelPlan = (level: number): Lvl[] => {
  if (level <= PLANS.length) return PLANS[level - 1];
  const n = Math.min(6, 3 + Math.floor((level - PLANS.length) / 2));
  return new Array<Lvl>(n).fill(4);
};

// A lvl-L bubble takes 2^L - 1 pops to clear completely.
const pops = (plan: Lvl[]) => plan.reduce((n, l) => n + 2 ** l - 1, 0);

const setupLevel = (g: Game) => {
  const plan = levelPlan(g.level);
  g.speed = 2 + Math.min(1.6, g.level * 0.14);
  g.bubbles = plan.map((lvl, i) => ({
    lvl,
    x: (W * (i + 1)) / (plan.length + 1),
    y: H * 0.62,
    vx: (i % 2 === 0 ? 1 : -1) * g.speed,
    vy: 0,
  }));
  g.timeTotal = Math.min(150, Math.round(35 + pops(plan) * 1.6));
  g.timeLeft = g.timeTotal;
  g.ropes = [];
  g.drops = [];
  g.freeze = 0;
  g.invuln = 0;
  g.px = W / 2;
  g.phase = "intro";
  g.phaseT = 0;
};

export const newGame = (rng: Rng = Math.random): Game => {
  const g: Game = {
    rng,
    level: 1,
    lives: START_LIVES,
    score: 0,
    timeLeft: 0,
    timeTotal: 1,
    phase: "intro",
    phaseT: 0,
    deadBy: "hit",
    bonus: 0,
    px: W / 2,
    facing: 1,
    left: false,
    right: false,
    fireHeld: false,
    fireQ: false,
    bubbles: [],
    ropes: [],
    drops: [],
    bursts: [],
    speed: 2,
    double: false,
    shield: false,
    freeze: 0,
    invuln: 0,
    t: 0,
  };
  setupLevel(g);
  return g;
};

// ----------------------------------------------------------------- input

export const setMove = (g: Game, side: "left" | "right", down: boolean) => {
  g[side] = down;
};
export const setFire = (g: Game, down: boolean) => {
  g.fireHeld = down;
  if (down) g.fireQ = true;
};

// ------------------------------------------------------------ simulation

const bounceSpeed = (lvl: Lvl) => Math.sqrt(2 * G * (APEX[lvl] - RADII[lvl]));

const burst = (g: Game, b: Bubble) =>
  g.bursts.push({ x: b.x, y: b.y, lvl: b.lvl, t: 0 });

const maybeDrop = (g: Game, b: Bubble) => {
  if (g.rng() > 0.13) return;
  let roll = g.rng() * 8.7;
  let kind: DropKind = "life";
  const table: [DropKind, number][] = [
    ["double", 3],
    ["shield", 3],
    ["freeze", 2],
  ];
  for (const [k, w] of table) {
    if ((roll -= w) < 0) {
      kind = k;
      break;
    }
  }
  g.drops.push({ kind, x: b.x, y: b.y, age: 0 });
};

const pop = (g: Game, i: number) => {
  const [b] = g.bubbles.splice(i, 1);
  g.score += POINTS[b.lvl];
  burst(g, b);
  maybeDrop(g, b);
  if (b.lvl > 1) {
    const lvl = (b.lvl - 1) as Lvl;
    for (const dir of [-1, 1]) {
      g.bubbles.push({
        lvl,
        x: b.x + dir * 0.1,
        y: b.y,
        vx: dir * g.speed,
        vy: 3.5,
      });
    }
  }
};

const circleHitsBox = (
  b: Bubble,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
) => {
  const cx = clamp(b.x, x0, x1);
  const cy = clamp(b.y, y0, y1);
  return Math.hypot(b.x - cx, b.y - cy) <= RADII[b.lvl];
};

const hurt = (g: Game, by: "hit" | "time") => {
  g.lives--;
  g.deadBy = by;
  g.phase = "dead";
  g.phaseT = 0;
  g.fireQ = false;
  g.double = false;
  g.shield = false;
};

const stepBubble = (b: Bubble, dt: number) => {
  const r = RADII[b.lvl];
  b.vy -= G * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x - r < 0) {
    b.x = r;
    b.vx = Math.abs(b.vx);
  } else if (b.x + r > W) {
    b.x = W - r;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y - r < 0) {
    b.y = r;
    b.vy = bounceSpeed(b.lvl);
  } else if (b.y + r > H) {
    b.y = H - r;
    b.vy = -Math.abs(b.vy) * 0.5;
  }
};

export const update = (g: Game, dt: number) => {
  g.t += dt;
  g.phaseT += dt;
  for (const f of g.bursts) f.t += dt;
  g.bursts = g.bursts.filter((f) => f.t < 0.5);

  switch (g.phase) {
    case "intro":
      if (g.phaseT >= INTRO) {
        g.phase = "play";
        g.phaseT = 0;
      }
      return;
    case "dead":
      if (g.phaseT >= DEAD) {
        if (g.lives <= 0) g.phase = "over";
        else setupLevel(g);
      }
      return;
    case "clear":
      if (g.phaseT >= CLEAR) {
        g.level++;
        setupLevel(g);
      }
      return;
    case "over":
      return;
  }

  // --- play
  const dir = (g.right ? 1 : 0) - (g.left ? 1 : 0);
  if (dir) g.facing = dir as 1 | -1;
  g.px = clamp(g.px + dir * PLAYER_SPEED * dt, PLAYER_HALF, W - PLAYER_HALF);

  if ((g.fireQ || g.fireHeld) && g.ropes.length < (g.double ? 2 : 1)) {
    g.ropes.push({ x: g.px, top: 0, hold: ROPE_HOLD, done: false });
  }
  g.fireQ = false;

  for (const r of g.ropes) {
    if (r.top < H) r.top = Math.min(H, r.top + ROPE_SPEED * dt);
    else r.hold -= dt;
  }
  for (const r of g.ropes) {
    if (r.done) continue;
    for (let i = 0; i < g.bubbles.length; i++) {
      const b = g.bubbles[i];
      const cy = clamp(b.y, 0, r.top);
      if (Math.hypot(b.x - r.x, b.y - cy) <= RADII[b.lvl]) {
        pop(g, i);
        r.done = true;
        break;
      }
    }
  }
  g.ropes = g.ropes.filter((r) => !r.done && r.hold > 0);

  if (g.freeze > 0) g.freeze -= dt;
  else for (const b of g.bubbles) stepBubble(b, dt);

  for (const d of g.drops) {
    d.age += dt;
    d.y = Math.max(0.3, d.y - 3 * dt);
  }
  g.drops = g.drops.filter((d) => {
    if (d.age > 9) return false;
    if (Math.abs(d.x - g.px) < PLAYER_HALF + 0.3 && d.y < PLAYER_H + 0.2) {
      if (d.kind === "double") g.double = true;
      else if (d.kind === "shield") g.shield = true;
      else if (d.kind === "freeze") g.freeze = FREEZE_TIME;
      else g.lives++;
      return false;
    }
    return true;
  });

  if (g.invuln > 0) g.invuln -= dt;
  else {
    const hit = g.bubbles.some((b) =>
      circleHitsBox(b, g.px - PLAYER_HALF, g.px + PLAYER_HALF, 0, PLAYER_H),
    );
    if (hit) {
      if (g.shield) {
        g.shield = false;
        g.invuln = 1.5;
      } else {
        hurt(g, "hit");
        return;
      }
    }
  }

  g.timeLeft -= dt;
  if (g.timeLeft <= 0) {
    g.timeLeft = 0;
    hurt(g, "time");
    return;
  }

  if (g.bubbles.length === 0) {
    g.bonus = Math.ceil(g.timeLeft) * 10;
    g.score += g.bonus;
    g.phase = "clear";
    g.phaseT = 0;
  }
};
