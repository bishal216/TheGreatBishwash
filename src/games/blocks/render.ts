import {
  CLEAR_TIME,
  COLS,
  HIDDEN,
  PIECES,
  ROWS,
  SHAPES,
  ghostDrop,
  type Game,
  type Piece,
} from "./engine";

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

// World units: one cell is 1. The board is on the left, a side panel on the
// right holding the hold slot, the next pieces and the score.
const PANEL_X = COLS + 0.5;
const PANEL_W = 4;
export const VIEW_W = PANEL_X + PANEL_W;
export const VIEW_H = ROWS - HIDDEN;

const FONT = '"Fredoka", system-ui, sans-serif';
const COLORS: Record<Piece, string> = {
  I: "#4cc9f0",
  O: "#ffd166",
  T: "#b388eb",
  S: "#80ed99",
  Z: "#ff6b6b",
  J: "#5b8def",
  L: "#f4a261",
};

const text = (
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = "left",
  color = "#fff",
  outline = true,
) => {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (outline) {
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.18;
    ctx.strokeStyle = "rgba(10,14,16,0.75)";
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
};

function cell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
  alpha = 1,
) {
  const pad = s * 0.04;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x + pad, y + pad, s - pad * 2, s - pad * 2);
  // A light top edge and a dark bottom edge give each block some body.
  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.fillRect(x + pad, y + pad, s - pad * 2, s * 0.14);
  ctx.fillRect(x + pad, y + pad, s * 0.12, s - pad * 2);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x + pad, y + s - pad - s * 0.14, s - pad * 2, s * 0.14);
  ctx.fillRect(x + s - pad - s * 0.12, y + pad, s * 0.12, s - pad * 2);
  ctx.globalAlpha = 1;
}

// A piece drawn centred in a box, for the hold slot and the next queue.
function preview(
  ctx: CanvasRenderingContext2D,
  p: Piece,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  s: number,
  alpha = 1,
) {
  const cells = SHAPES[p][0];
  const rs = cells.map(([r]) => r);
  const cs = cells.map(([, c]) => c);
  const r0 = Math.min(...rs);
  const c0 = Math.min(...cs);
  const h = Math.max(...rs) - r0 + 1;
  const w = Math.max(...cs) - c0 + 1;
  const k = 0.62;
  const ox = bx + (bw - w * k) / 2;
  const oy = by + (bh - h * k) / 2;
  for (const [r, c] of cells) {
    cell(
      ctx,
      (ox + (c - c0) * k) * s,
      (oy + (r - r0) * k) * s,
      k * s,
      COLORS[p],
      alpha,
    );
  }
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  s: number,
) {
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.beginPath();
  ctx.roundRect(x * s, y * s, w * s, h * s, 0.3 * s);
  ctx.fill();
}

// Draw one frame. `s` is the size of a cell in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  s: number,
  sprite: Sprite | null,
) {
  ctx.clearRect(0, 0, VIEW_W * s, VIEW_H * s);
  ctx.fillStyle = "#0e1417";
  ctx.fillRect(0, 0, VIEW_W * s, VIEW_H * s);

  // --- board
  const bw = COLS * s;
  const bh = VIEW_H * s;
  ctx.fillStyle = "#141b1e";
  ctx.fillRect(0, 0, bw, bh);

  // A faint Bishwash behind the stack that comes into focus as you level up.
  if (sprite && sprite.width > 0) {
    const k = (bh * 0.9) / sprite.height;
    ctx.globalAlpha = Math.min(0.34, 0.05 + (g.level - 1) * 0.03);
    ctx.drawImage(
      sprite.img,
      (bw - sprite.width * k) / 2,
      bh - sprite.height * k,
      sprite.width * k,
      sprite.height * k,
    );
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < COLS; c++) {
    ctx.moveTo(c * s, 0);
    ctx.lineTo(c * s, bh);
  }
  for (let r = 1; r < VIEW_H; r++) {
    ctx.moveTo(0, r * s);
    ctx.lineTo(bw, r * s);
  }
  ctx.stroke();

  // Settled blocks.
  for (let r = HIDDEN; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = g.board[r][c];
      if (v) cell(ctx, c * s, (r - HIDDEN) * s, s, COLORS[PIECES[v - 1]]);
    }
  }

  // Ghost, then the falling piece.
  const a = g.active;
  if (a && !g.over) {
    const drop = ghostDrop(g);
    for (const [r, c] of SHAPES[a.type][a.rot]) {
      const gr = a.y + r + drop - HIDDEN;
      if (gr < 0) continue;
      ctx.strokeStyle = COLORS[a.type];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1.5, s * 0.07);
      ctx.strokeRect(
        (a.x + c) * s + s * 0.1,
        gr * s + s * 0.1,
        s * 0.8,
        s * 0.8,
      );
      ctx.globalAlpha = 1;
    }
    // Dim slightly while it is about to lock.
    const dim = g.lockT !== null ? 1 - 0.35 * Math.min(1, g.lockT / 0.5) : 1;
    for (const [r, c] of SHAPES[a.type][a.rot]) {
      const br = a.y + r - HIDDEN;
      if (br < 0) continue;
      cell(ctx, (a.x + c) * s, br * s, s, COLORS[a.type], dim);
    }
  }

  // Rows being cleared flash white.
  if (g.clearing) {
    const k = g.clearing.t / CLEAR_TIME;
    ctx.fillStyle = `rgba(255,255,255,${0.95 * (1 - k)})`;
    for (const r of g.clearing.rows) {
      if (r >= HIDDEN) ctx.fillRect(0, (r - HIDDEN) * s, bw, s);
    }
  }

  if (g.banner) {
    const k = g.banner.t / 1.4;
    ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
    const y = bh * 0.3 - k * s * 1.2;
    text(ctx, g.banner.text, bw / 2, y, s * 1.35, "center", "#ffe08a");
    if (g.banner.sub)
      text(ctx, g.banner.sub, bw / 2, y + s * 1.1, s * 0.6, "center");
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, bw - 2, bh - 2);

  // --- side panel
  const px = PANEL_X;
  text(
    ctx,
    "HOLD",
    (px + PANEL_W / 2) * s,
    0.6 * s,
    0.6 * s,
    "center",
    "#9fb3ba",
    false,
  );
  panel(ctx, px, 1.1, PANEL_W, 2.6, s);
  if (g.hold)
    preview(ctx, g.hold, px, 1.1, PANEL_W, 2.6, s, g.canHold ? 1 : 0.3);

  text(
    ctx,
    "NEXT",
    (px + PANEL_W / 2) * s,
    4.4 * s,
    0.6 * s,
    "center",
    "#9fb3ba",
    false,
  );
  panel(ctx, px, 4.9, PANEL_W, 8.4, s);
  for (let i = 0; i < 4; i++) {
    preview(ctx, g.queue[i], px, 4.9 + i * 2.1, PANEL_W, 2.1, s);
  }

  const stat = (label: string, value: string, y: number) => {
    text(ctx, label, px * s, y * s, 0.5 * s, "left", "#9fb3ba", false);
    // Shrink long numbers to fit the panel instead of running off the edge.
    let size = 0.9 * s;
    ctx.font = `700 ${size}px ${FONT}`;
    const room = (PANEL_W - 0.2) * s;
    const width = ctx.measureText(value).width;
    if (width > room) size *= room / width;
    text(ctx, value, (px + PANEL_W - 0.1) * s, (y + 0.75) * s, size, "right");
  };
  stat("SCORE", String(g.score), 14.2);
  stat("LINES", String(g.lines), 16.2);
  stat("LEVEL", String(g.level), 18.2);
}
