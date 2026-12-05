import {
  COLS,
  DURATION,
  ROWS,
  multiplier,
  rise,
  type Game,
  type Hole,
} from "./engine";

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

// World units: one hole is 1 wide and CELL_H tall, under a strip for the HUD.
export const HUD_H = 0.7;
export const CELL_H = 1.2;
export const VIEW_W = COLS;
export const VIEW_H = HUD_H + ROWS * CELL_H;

const FONT = '"Fredoka", system-ui, sans-serif';
const MINT = "#a1d1b1";
// How tall a character stands when fully up, in world units.
const CHAR_H = 0.85;
const DIRT = "#6b4a32";
const DIRT_LIGHT = "#8a6140";

// Where the hole at index i sits, in world units.
export const holeCentre = (i: number): [number, number] => {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return [c + 0.5, HUD_H + r * CELL_H + 0.98];
};

// Which hole a point in world units falls in, or null if it is in the HUD.
export const holeAt = (x: number, y: number): number | null => {
  if (y < HUD_H || x < 0 || x >= COLS) return null;
  const r = Math.floor((y - HUD_H) / CELL_H);
  const c = Math.floor(x);
  return r >= 0 && r < ROWS ? r * COLS + c : null;
};

const text = (
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = "center",
  color = "#fff",
) => {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = "rgba(10,14,16,0.75)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
};

function drawRobot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  base: number,
  s: number,
) {
  const w = 0.46 * s;
  const h = 0.52 * s;
  ctx.fillStyle = "#2b3a42";
  ctx.fillRect(cx - 0.05 * s, base - h - 0.2 * s, 0.1 * s, 0.2 * s);
  ctx.fillStyle = "#ff6b6b";
  ctx.beginPath();
  ctx.arc(cx, base - h - 0.22 * s, 0.06 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = MINT;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, base - h, w, h, 0.12 * s);
  ctx.fill();
  ctx.fillStyle = "#141b1e";
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.4, base - h * 0.85, w * 0.8, 0.2 * s, 0.1 * s);
  ctx.fill();
  ctx.fillStyle = "#ff6b6b";
  ctx.fillRect(cx - w * 0.24, base - h * 0.78, 0.08 * s, 0.07 * s);
  ctx.fillRect(cx + w * 0.12, base - h * 0.78, 0.08 * s, 0.07 * s);
  // A "do not" bar across the chest.
  ctx.fillStyle = "#ff6b6b";
  ctx.fillRect(cx - w * 0.3, base - h * 0.35, w * 0.6, 0.07 * s);
}

function drawBishwash(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite | null,
  cx: number,
  base: number,
  s: number,
  golden: boolean,
  t: number,
) {
  const h = CHAR_H * s;
  if (golden) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 9);
    const g = ctx.createRadialGradient(
      cx,
      base - h * 0.5,
      0.05 * s,
      cx,
      base - h * 0.5,
      0.75 * s,
    );
    g.addColorStop(0, `rgba(255, 224, 130, ${0.9 * pulse})`);
    g.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 0.8 * s, base - h - 0.3 * s, 1.6 * s, 1.6 * s);
  }
  if (sprite && sprite.width > 0) {
    const k = h / sprite.height;
    ctx.drawImage(
      sprite.img,
      cx - (sprite.width * k) / 2,
      base - h,
      sprite.width * k,
      h,
    );
  } else {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx, base - h / 2, h / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (golden) {
    // Sparkles.
    ctx.fillStyle = "#fff6d6";
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.6;
      const x = cx + Math.cos(a) * 0.5 * s;
      const y = base - h * 0.55 + Math.sin(a * 1.3) * 0.45 * s;
      const r = 0.016 * s * (1 + Math.sin(t * 8 + i));
      ctx.fillRect(x - r, y - r * 3, r * 2, r * 6);
      ctx.fillRect(x - r * 3, y - r, r * 6, r * 2);
    }
  }
}

function drawHole(
  ctx: CanvasRenderingContext2D,
  h: Hole,
  i: number,
  s: number,
  sprite: Sprite | null,
  t: number,
) {
  const [ux, uy] = holeCentre(i);
  const cx = ux * s;
  const cy = uy * s;

  // Back of the mound and the dark hole.
  ctx.fillStyle = DIRT;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 0.03 * s, 0.46 * s, 0.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a110b";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 0.36 * s, 0.14 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const up = rise(h);
  if (h.kind && up > 0) {
    // Only draw what is above the front lip, so he rises out of the hole.
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 0.8 * s, cy - 1.6 * s, 1.6 * s, 1.6 * s + 0.01 * s);
    ctx.clip();
    const sink = (1 - up) * (CHAR_H + 0.1) * s;
    const base = cy + 0.02 * s + sink;
    if (h.hit) {
      // Squashed, with stars going round his head.
      ctx.translate(cx, base);
      ctx.scale(1.15, 0.62);
      ctx.translate(-cx, -base);
    }
    if (h.kind === "robot") drawRobot(ctx, cx, base, s);
    else drawBishwash(ctx, sprite, cx, base, s, h.kind === "golden", t);
    ctx.restore();

    if (h.hit) {
      ctx.fillStyle = "#ffe08a";
      for (let k = 0; k < 3; k++) {
        const a = h.hitT * 14 + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(a) * 0.3 * s,
          cy - 0.75 * s * up + Math.sin(a) * 0.08 * s,
          0.045 * s,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  // Front lip of the mound, drawn last so it covers his feet.
  ctx.fillStyle = DIRT_LIGHT;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 0.03 * s, 0.46 * s, 0.2 * s, 0, 0, Math.PI);
  ctx.ellipse(cx, cy, 0.36 * s, 0.14 * s, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
}

function drawMallet(
  ctx: CanvasRenderingContext2D,
  hole: number,
  age: number,
  s: number,
) {
  const [ux, uy] = holeCentre(hole);
  // Raised and to the right, swung down onto the hole, then gone.
  const swing = Math.min(1, age / 0.09);
  const angle = -1.4 + swing * 1.85;
  const alpha = age < 0.17 ? 1 : Math.max(0, 1 - (age - 0.17) / 0.13);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate((ux + 0.45) * s, (uy - 0.9) * s);
  ctx.rotate(angle);
  ctx.fillStyle = "#c99a62";
  ctx.fillRect(-0.04 * s, 0, 0.08 * s, 0.95 * s);
  ctx.fillStyle = "#8a5a3b";
  ctx.beginPath();
  ctx.roundRect(-0.3 * s, 0.78 * s, 0.6 * s, 0.32 * s, 0.08 * s);
  ctx.fill();
  ctx.fillStyle = "#e9c46a";
  ctx.fillRect(-0.3 * s, 0.84 * s, 0.6 * s, 0.05 * s);
  ctx.restore();
}

// Draw one frame. `s` is the size of a world unit in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  s: number,
  sprite: Sprite | null,
) {
  const w = VIEW_W * s;
  const h = VIEW_H * s;
  ctx.clearRect(0, 0, w, h);

  // Lawn with faint mowing stripes.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#3f7d4e");
  grad.addColorStop(1, "#2c5e3a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let r = 0; r < ROWS; r += 2) {
    ctx.fillRect(0, (HUD_H + r * CELL_H) * s, w, CELL_H * s);
  }

  // Holes go back to front so lower rows overlap upper ones.
  g.holes.forEach((hole, i) => drawHole(ctx, hole, i, s, sprite, g.t));
  for (const sw of g.swings) drawMallet(ctx, sw.hole, sw.t, s);

  for (const f of g.floats) {
    const [ux, uy] = holeCentre(f.hole);
    const k = f.t / 0.8;
    ctx.globalAlpha = 1 - k * k;
    const color =
      f.tone === "good"
        ? "#b8f5c6"
        : f.tone === "gold"
          ? "#ffe08a"
          : f.tone === "bad"
            ? "#ff8a8a"
            : "#c7ccd1";
    const size = 0.26 * s;
    ctx.font = `700 ${size}px ${FONT}`;
    const half = ctx.measureText(f.text).width / 2 + size * 0.2;
    const x = Math.min(w - half, Math.max(half, ux * s));
    text(ctx, f.text, x, (uy - 0.8 - k * 0.5) * s, size, "center", color);
    ctx.globalAlpha = 1;
  }

  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 60, ${Math.min(0.35, g.flash)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // HUD.
  ctx.fillStyle = "rgba(10, 18, 14, 0.55)";
  ctx.fillRect(0, 0, w, HUD_H * s);
  const frac = Math.min(1, g.timeLeft / DURATION);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 0, w, 0.12 * s);
  ctx.fillStyle = frac > 0.25 ? "#80ed99" : "#ff6b6b";
  ctx.fillRect(0, 0, w * frac, 0.12 * s);
  text(ctx, String(g.score), 0.15 * s, 0.38 * s, 0.34 * s, "left");
  text(
    ctx,
    `${Math.ceil(g.timeLeft)}s`,
    w - 0.15 * s,
    0.38 * s,
    0.3 * s,
    "right",
  );
  if (g.combo >= 2) {
    const m = multiplier(g.combo);
    if (m > 1)
      text(ctx, `x${m}`, w / 2, 0.34 * s, 0.3 * s, "center", "#ffe08a");
    text(
      ctx,
      `${g.combo} in a row`,
      w / 2,
      0.58 * s,
      0.15 * s,
      "center",
      "#e8f3ec",
    );
  }
}
