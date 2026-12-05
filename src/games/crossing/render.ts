import {
  COLS,
  TRAIN_LEN,
  VIEW_ROWS,
  laneAt,
  moverLeft,
  railState,
  rowF,
  xF,
  type Game,
  type Lane,
  type MovingLane,
} from "./engine";

const GRASS_A = "#a1d1b1";
const GRASS_B = "#97c8a8";
const ROAD = "#3b4048";
const WATER = "#2f7fa3";
const WATER_LIGHT = "#5aa6c4";
const CAR_COLORS = [
  "#e76f51",
  "#f4a261",
  "#e9c46a",
  "#9b5de5",
  "#4cc9f0",
  "#f15bb5",
];

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

const rr = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Pseudo-random but stable per (row, i), for scenery that must not flicker.
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const kindOf = (g: Game, row: number) => laneAt(g.world, row).kind;

function drawLaneBase(
  ctx: CanvasRenderingContext2D,
  g: Game,
  lane: Lane,
  row: number,
  y: number,
  tile: number,
) {
  const w = COLS * tile;
  switch (lane.kind) {
    case "grass":
      for (let c = 0; c < COLS; c++) {
        ctx.fillStyle = (row + c) % 2 === 0 ? GRASS_A : GRASS_B;
        ctx.fillRect(c * tile, y, tile + 1, tile + 1);
      }
      break;
    case "road": {
      ctx.fillStyle = ROAD;
      ctx.fillRect(0, y, w, tile + 1);
      const above = kindOf(g, row + 1);
      const below = kindOf(g, row - 1);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      if (above !== "road") ctx.fillRect(0, y, w, tile * 0.06);
      if (below !== "road") ctx.fillRect(0, y + tile * 0.94, w, tile * 0.06);
      if (above === "road") {
        for (let x = 0; x < COLS; x += 1) {
          ctx.fillRect(
            x * tile + tile * 0.15,
            y - tile * 0.03,
            tile * 0.5,
            tile * 0.06,
          );
        }
      }
      break;
    }
    case "river": {
      ctx.fillStyle = WATER;
      ctx.fillRect(0, y, w, tile + 1);
      ctx.strokeStyle = WATER_LIGHT;
      ctx.lineWidth = tile * 0.05;
      ctx.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const seed = hash(row, i);
        const x =
          ((((seed * 20 + g.t * lane.dir * lane.speed * 0.5) % (COLS + 2)) +
            COLS +
            2) %
            (COLS + 2)) -
          1;
        const yy = y + tile * (0.2 + 0.6 * hash(i, row));
        ctx.beginPath();
        ctx.moveTo(x * tile, yy);
        ctx.lineTo((x + 0.7) * tile, yy);
        ctx.stroke();
      }
      break;
    }
    case "rail": {
      ctx.fillStyle = "#7a746c";
      ctx.fillRect(0, y, w, tile + 1);
      ctx.fillStyle = "#4a3f35";
      for (let x = 0; x < COLS * 2; x++) {
        ctx.fillRect(
          x * tile * 0.5 + tile * 0.15,
          y + tile * 0.1,
          tile * 0.16,
          tile * 0.8,
        );
      }
      ctx.fillStyle = "#d3d8df";
      ctx.fillRect(0, y + tile * 0.28, w, tile * 0.08);
      ctx.fillRect(0, y + tile * 0.64, w, tile * 0.08);
      const s = railState(lane, g.t);
      if (s.warning) {
        const on = Math.floor(g.t * 4) % 2 === 0;
        ctx.fillStyle = on ? "rgba(230,57,70,0.16)" : "rgba(230,57,70,0.05)";
        ctx.fillRect(0, y, w, tile + 1);
      }
      break;
    }
  }
}

function drawSignal(
  ctx: CanvasRenderingContext2D,
  g: Game,
  lane: Lane,
  y: number,
  tile: number,
) {
  if (lane.kind !== "rail") return;
  const s = railState(lane, g.t);
  const on = s.warning && Math.floor(g.t * 4) % 2 === 0;
  const alt = s.warning && !on;
  const x = tile * 0.28;
  ctx.fillStyle = "#2b2f36";
  ctx.fillRect(x - tile * 0.04, y + tile * 0.1, tile * 0.08, tile * 0.8);
  ctx.fillStyle = "#1c1f24";
  rr(
    ctx,
    x - tile * 0.14,
    y + tile * 0.08,
    tile * 0.28,
    tile * 0.5,
    tile * 0.08,
  );
  ctx.fill();
  for (const [i, lit] of [on, alt].entries()) {
    ctx.fillStyle = lit ? "#ff4d5a" : "#5a2328";
    ctx.beginPath();
    ctx.arc(x, y + tile * (0.22 + i * 0.2), tile * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLogs(
  ctx: CanvasRenderingContext2D,
  g: Game,
  lane: MovingLane,
  y: number,
  tile: number,
) {
  for (const m of lane.movers) {
    const l = moverLeft(lane, m, g.t);
    if (l + m.len < 0 || l > COLS) continue;
    const x = l * tile;
    const w = m.len * tile;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    rr(
      ctx,
      x + tile * 0.04,
      y + tile * 0.2,
      w - tile * 0.08,
      tile * 0.7,
      tile * 0.3,
    );
    ctx.fill();
    ctx.fillStyle = "#8a5a3b";
    rr(
      ctx,
      x + tile * 0.04,
      y + tile * 0.12,
      w - tile * 0.08,
      tile * 0.72,
      tile * 0.3,
    );
    ctx.fill();
    ctx.fillStyle = "#a06c47";
    rr(
      ctx,
      x + tile * 0.12,
      y + tile * 0.18,
      w - tile * 0.24,
      tile * 0.2,
      tile * 0.1,
    );
    ctx.fill();
    ctx.strokeStyle = "#6e4529";
    ctx.lineWidth = tile * 0.05;
    for (const ex of [x + tile * 0.3, x + w - tile * 0.3]) {
      ctx.beginPath();
      ctx.ellipse(
        ex,
        y + tile * 0.48,
        tile * 0.1,
        tile * 0.22,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
  }
}

function drawTrees(
  ctx: CanvasRenderingContext2D,
  lane: Lane,
  y: number,
  tile: number,
) {
  if (lane.kind !== "grass") return;
  lane.trees.forEach((tree, c) => {
    if (!tree) return;
    const cx = (c + 0.5) * tile;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(
      cx,
      y + tile * 0.82,
      tile * 0.36,
      tile * 0.14,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = "#6b4a32";
    ctx.fillRect(cx - tile * 0.07, y + tile * 0.5, tile * 0.14, tile * 0.32);
    ctx.fillStyle = "#2f6f4f";
    ctx.beginPath();
    ctx.arc(cx, y + tile * 0.42, tile * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3f8a63";
    ctx.beginPath();
    ctx.arc(cx - tile * 0.08, y + tile * 0.34, tile * 0.22, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  dir: 1 | -1,
  tint: number,
  tile: number,
) {
  const w = len * tile - tile * 0.08;
  const h = tile * 0.7;
  const left = x + tile * 0.04;
  const top = y + tile * 0.15;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  rr(ctx, left, top + tile * 0.08, w, h, tile * 0.18);
  ctx.fill();
  // Wheels peek out top and bottom.
  ctx.fillStyle = "#15181c";
  const wheels = len === 2 ? [0.2, 1.55] : [0.18, 0.62];
  for (const wx of wheels) {
    const px =
      left + (dir === 1 ? wx : len - wx - 0.3) * tile - (len === 2 ? 0 : 0);
    ctx.fillRect(px, top - tile * 0.04, tile * 0.26, tile * 0.1);
    ctx.fillRect(px, top + h - tile * 0.06, tile * 0.26, tile * 0.1);
  }
  if (len === 2) {
    // Truck: coloured cab at the front, pale trailer behind.
    const cabW = tile * 0.8;
    const cabX = dir === 1 ? left + w - cabW : left;
    const trailX = dir === 1 ? left : left + cabW;
    ctx.fillStyle = "#d9dee5";
    rr(ctx, trailX, top, w - cabW + tile * 0.06, h, tile * 0.12);
    ctx.fill();
    ctx.fillStyle = CAR_COLORS[tint % CAR_COLORS.length];
    rr(ctx, cabX, top, cabW, h, tile * 0.16);
    ctx.fill();
    ctx.fillStyle = "#bfe3f0";
    const gx = dir === 1 ? cabX + cabW - tile * 0.28 : cabX + tile * 0.06;
    rr(ctx, gx, top + tile * 0.1, tile * 0.22, h - tile * 0.2, tile * 0.06);
    ctx.fill();
  } else {
    ctx.fillStyle = CAR_COLORS[tint % CAR_COLORS.length];
    rr(ctx, left, top, w, h, tile * 0.2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(left + tile * 0.1, top + h * 0.78, w - tile * 0.2, h * 0.14);
    ctx.fillStyle = "#bfe3f0";
    const gx = dir === 1 ? left + w * 0.52 : left + w * 0.12;
    rr(ctx, gx, top + tile * 0.1, w * 0.36, h - tile * 0.2, tile * 0.06);
    ctx.fill();
  }
}

function drawTrain(
  ctx: CanvasRenderingContext2D,
  left: number,
  y: number,
  dir: 1 | -1,
  tile: number,
) {
  const x = left * tile;
  const w = TRAIN_LEN * tile;
  const top = y + tile * 0.1;
  const h = tile * 0.8;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  rr(ctx, x, top + tile * 0.08, w, h, tile * 0.12);
  ctx.fill();
  ctx.fillStyle = "#cfd6de";
  rr(ctx, x, top, w, h, tile * 0.12);
  ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.fillRect(x, top + h * 0.62, w, h * 0.12);
  ctx.fillStyle = "#34404c";
  for (let i = 0; i < TRAIN_LEN - 2; i++) {
    const wx = dir === 1 ? x + (i + 0.2) * tile : x + (i + 2.2) * tile;
    ctx.fillRect(wx, top + h * 0.18, tile * 0.6, h * 0.3);
  }
  // Engine.
  const ex = dir === 1 ? x + w - tile * 2 : x;
  ctx.fillStyle = "#3d4852";
  rr(ctx, ex, top, tile * 2, h, tile * 0.14);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(
    dir === 1 ? ex + tile * 1.85 : ex + tile * 0.15,
    top + h * 0.5,
    tile * 0.1,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  g: Game,
  tile: number,
  sprite: Sprite | null,
) {
  const xf = xF(g);
  const rf = rowF(g);
  const arc = g.hop ? Math.sin(Math.PI * g.hop.p) : 0;
  const cx = (xf + 0.5) * tile;
  const baseY = (g.cam + VIEW_ROWS - (rf + 0.5)) * tile;

  let alpha = 1;
  let sx = 1;
  let sy = 1;
  let lift = arc * 0.38 * tile;
  const size = tile * 1.02 * (1 + 0.14 * arc);

  if (g.over === "car" || g.over === "train") {
    sy = 0.22;
    sx = 1.25;
    lift = -tile * 0.28;
  } else if (g.over === "water" || g.over === "swept") {
    alpha = Math.max(0, 1 - g.overT * 2.2);
    sx = sy = Math.max(0.2, 1 - g.overT * 1.2);
    // Splash rings.
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.8 - g.overT * 1.6)})`;
    ctx.lineWidth = tile * 0.06;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(
        cx,
        baseY + tile * 0.15,
        tile * (0.3 + g.overT * (1.2 + i * 0.5)),
        tile * (0.14 + g.overT * 0.5),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
  }

  // Shadow stays on the ground while the player is in the air.
  if (!g.over || g.over === "behind") {
    ctx.fillStyle = `rgba(0,0,0,${0.28 * (1 - 0.4 * arc)})`;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      baseY + tile * 0.3,
      tile * 0.32 * (1 - 0.25 * arc),
      tile * 0.1,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, baseY - lift);
  ctx.scale(g.facing * sx, sy);
  if (sprite && sprite.width > 0) {
    const k = size / Math.max(sprite.width, sprite.height);
    ctx.drawImage(
      sprite.img,
      (-sprite.width * k) / 2,
      (-sprite.height * k) / 2,
      sprite.width * k,
      sprite.height * k,
    );
  } else {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Draw one frame. `tile` is the size of a tile in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  tile: number,
  sprite: Sprite | null,
) {
  ctx.clearRect(0, 0, COLS * tile, VIEW_ROWS * tile);
  const first = Math.floor(g.cam) - 1;
  const last = Math.ceil(g.cam + VIEW_ROWS) + 1;
  const yOf = (row: number) => (g.cam + VIEW_ROWS - (row + 1)) * tile;

  for (let r = first; r <= last; r++) {
    drawLaneBase(ctx, g, laneAt(g.world, r), r, yOf(r), tile);
  }
  for (let r = first; r <= last; r++) {
    const lane = laneAt(g.world, r);
    if (lane.kind === "river") drawLogs(ctx, g, lane, yOf(r), tile);
    drawTrees(ctx, lane, yOf(r), tile);
    drawSignal(ctx, g, lane, yOf(r), tile);
  }

  drawPlayer(ctx, g, tile, sprite);

  for (let r = first; r <= last; r++) {
    const lane = laneAt(g.world, r);
    const y = yOf(r);
    if (lane.kind === "road") {
      for (const m of lane.movers) {
        const l = moverLeft(lane, m, g.t);
        if (l + m.len < 0 || l > COLS) continue;
        drawCar(ctx, l * tile, y, m.len, lane.dir, m.tint, tile);
      }
    } else if (lane.kind === "rail") {
      const s = railState(lane, g.t);
      if (s.left !== null) drawTrain(ctx, s.left, y, lane.dir, tile);
    }
  }
}
