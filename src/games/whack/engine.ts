// Whack-a-Bishwash: nine holes, and Bishwash pops out of them. Whack him
// before he ducks back down. Plain data and functions, no DOM.
//
// Hits in a row build a score multiplier. Golden Bishwashes are worth more
// and add time. Robots are decoys: whack one and you lose points and time.

export const COLS = 3;
export const ROWS = 3;
export const HOLES = COLS * ROWS;
export const DURATION = 45;

const RISE = 0.14;
const FALL = 0.16;
const HIT_TIME = 0.35;
// A hole this close to going back down can no longer be whacked.
const GRACE = 0.08;

export type Kind = "bishwash" | "golden" | "robot";
export type Rng = () => number;

export type Hole = {
  kind: Kind | null;
  // Seconds since it came up, and how long it stays up in total.
  t: number;
  life: number;
  hit: boolean;
  hitT: number;
};
export type Float = {
  hole: number;
  text: string;
  tone: "good" | "bad" | "gold" | "miss";
  t: number;
};
export type Swing = { hole: number; t: number };

export type Game = {
  rng: Rng;
  t: number;
  timeLeft: number;
  score: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  escapes: number;
  holes: Hole[];
  nextSpawn: number;
  floats: Float[];
  swings: Swing[];
  // Brief red flash on the whole board after a robot is whacked.
  flash: number;
  over: boolean;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const multiplier = (combo: number) =>
  Math.min(5, 1 + Math.floor(combo / 5));

export const newGame = (rng: Rng = Math.random): Game => ({
  rng,
  t: 0,
  timeLeft: DURATION,
  score: 0,
  combo: 0,
  bestCombo: 0,
  hits: 0,
  misses: 0,
  escapes: 0,
  holes: Array.from({ length: HOLES }, () => ({
    kind: null,
    t: 0,
    life: 0,
    hit: false,
    hitT: 0,
  })),
  nextSpawn: 0.5,
  floats: [],
  swings: [],
  flash: 0,
  over: false,
});

// How far a hole has risen: 0 is hidden, 1 is fully up.
export const rise = (h: Hole): number => {
  if (h.kind === null) return 0;
  if (h.hit) return Math.max(0, 1 - h.hitT / HIT_TIME);
  if (h.t < RISE) return h.t / RISE;
  const left = h.life - h.t;
  return left < FALL ? Math.max(0, left / FALL) : 1;
};

const say = (g: Game, hole: number, text: string, tone: Float["tone"]) =>
  g.floats.push({ hole, text, tone, t: 0 });

export const accuracy = (g: Game) => {
  const taps = g.hits + g.misses;
  return taps === 0 ? 0 : g.hits / taps;
};

export const whack = (
  g: Game,
  i: number,
): "hit" | "bonus" | "robot" | "miss" | "none" => {
  if (g.over) return "none";
  g.swings.push({ hole: i, t: 0 });
  const h = g.holes[i];

  if (h.kind !== null && h.hit) return "none";
  if (h.kind === null || h.life - h.t < GRACE) {
    g.misses++;
    g.combo = 0;
    say(g, i, "miss", "miss");
    return "miss";
  }

  h.hit = true;
  h.hitT = 0;
  if (h.kind === "robot") {
    g.combo = 0;
    g.score = Math.max(0, g.score - 15);
    g.timeLeft = Math.max(0, g.timeLeft - 3);
    g.flash = 0.35;
    say(g, i, "-15  -3s", "bad");
    return "robot";
  }

  g.hits++;
  g.combo++;
  g.bestCombo = Math.max(g.bestCombo, g.combo);
  const m = multiplier(g.combo);
  if (h.kind === "golden") {
    g.score += 50 * m;
    g.timeLeft += 2;
    say(g, i, `+${50 * m}  +2s`, "gold");
    return "bonus";
  }
  g.score += 10 * m;
  say(g, i, m > 1 ? `+${10 * m}  x${m}` : "+10", "good");
  return "hit";
};

const spawn = (g: Game) => {
  const d = Math.min(1, g.t / DURATION);
  const up = g.holes.filter((h) => h.kind !== null).length;
  const maxUp = d < 0.2 ? 2 : d < 0.5 ? 3 : 4;
  if (up >= maxUp) return;

  const empty = g.holes
    .map((h, i) => (h.kind === null ? i : -1))
    .filter((i) => i >= 0);
  if (empty.length === 0) return;
  const i = empty[Math.floor(g.rng() * empty.length)];

  const roll = g.rng();
  const kind: Kind =
    g.t > 8 && roll < 0.06
      ? "golden"
      : g.t > 4 && roll < 0.06 + 0.16
        ? "robot"
        : "bishwash";
  const life = lerp(1.4, 0.62, d) * (0.85 + g.rng() * 0.3);
  g.holes[i] = {
    kind,
    t: 0,
    life: kind === "robot" ? life * 1.15 : life,
    hit: false,
    hitT: 0,
  };
};

export const update = (g: Game, dt: number) => {
  g.t += dt;
  for (const f of g.floats) f.t += dt;
  g.floats = g.floats.filter((f) => f.t < 0.8);
  for (const s of g.swings) s.t += dt;
  g.swings = g.swings.filter((s) => s.t < 0.3);
  if (g.flash > 0) g.flash -= dt;

  // Holes keep animating after the buzzer so the board settles.
  for (const h of g.holes) {
    if (h.kind === null) continue;
    if (h.hit) {
      h.hitT += dt;
      if (h.hitT >= HIT_TIME) h.kind = null;
      continue;
    }
    h.t += dt;
    if (h.t >= h.life) {
      // He got away.
      if (h.kind !== "robot") {
        g.escapes++;
        g.combo = 0;
      }
      h.kind = null;
    }
  }
  if (g.over) return;

  g.timeLeft -= dt;
  if (g.timeLeft <= 0) {
    g.timeLeft = 0;
    g.over = true;
    return;
  }

  g.nextSpawn -= dt;
  if (g.nextSpawn <= 0) {
    spawn(g);
    const d = Math.min(1, g.t / DURATION);
    g.nextSpawn = lerp(0.9, 0.36, d) * (0.8 + g.rng() * 0.4);
  }
};
