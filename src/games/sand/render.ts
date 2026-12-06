import { CELL, H, SHAPES, W, type Game, type Piece } from "./engine";

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

// The sand is drawn one pixel per grain into a small off-screen buffer and
// then scaled up, which is far cheaper than drawing thousands of rectangles.
export type Raster = {
  canvas: CanvasImageSource;
  ctx: CanvasRenderingContext2D;
  image: ImageData;
};

export const createRaster = (canvas: {
  width: number;
  height: number;
  getContext: (id: "2d") => CanvasRenderingContext2D | null;
}): Raster | null => {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return {
    canvas: canvas as unknown as CanvasImageSource,
    ctx,
    image: ctx.createImageData(W, H),
  };
};

// Grain units. The board is W wide; a side panel sits to its right.
const GAP = 4;
const PANEL = 26;
export const VIEW_W = W + GAP + PANEL;
export const VIEW_H = H;

const FONT = '"Fredoka", system-ui, sans-serif';

// Base colours, then three slightly different shades per colour so the sand
// has some texture.
const BASE: [number, number, number][] = [
  [0, 0, 0],
  [255, 107, 107],
  [128, 237, 153],
  [76, 201, 240],
  [255, 209, 102],
];
const SHADE = [1, 0.9, 0.8];
const css = (c: number) => {
  const [r, g, b] = BASE[c];
  return `rgb(${r}, ${g}, ${b})`;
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

function preview(
  ctx: CanvasRenderingContext2D,
  type: Piece,
  color: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  k: number,
  s: number,
) {
  const cells = SHAPES[type][0];
  const rs = cells.map(([r]) => r);
  const cs = cells.map(([, c]) => c);
  const r0 = Math.min(...rs);
  const c0 = Math.min(...cs);
  const h = Math.max(...rs) - r0 + 1;
  const w = Math.max(...cs) - c0 + 1;
  const ox = bx + (bw - w * k) / 2;
  const oy = by + (bh - h * k) / 2;
  ctx.fillStyle = css(color);
  for (const [r, c] of cells) {
    ctx.fillRect(
      (ox + (c - c0) * k) * s,
      (oy + (r - r0) * k) * s,
      k * s - 1,
      k * s - 1,
    );
  }
}

// Draw one frame. `s` is the size of a grain in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  s: number,
  sprite: Sprite | null,
  raster: Raster | null,
) {
  ctx.clearRect(0, 0, VIEW_W * s, VIEW_H * s);
  ctx.fillStyle = "#0e1417";
  ctx.fillRect(0, 0, VIEW_W * s, VIEW_H * s);

  // --- board
  ctx.fillStyle = "#141b1e";
  ctx.fillRect(0, 0, W * s, H * s);
  if (sprite && sprite.width > 0) {
    const k = (H * s * 0.9) / sprite.height;
    ctx.globalAlpha = Math.min(0.34, 0.06 + (g.level - 1) * 0.03);
    ctx.drawImage(
      sprite.img,
      (W * s - sprite.width * k) / 2,
      H * s - sprite.height * k,
      sprite.width * k,
      sprite.height * k,
    );
    ctx.globalAlpha = 1;
  }

  // Sand and the falling piece, one pixel per grain.
  if (raster) {
    const data = raster.image.data;
    const pulse = 0.55 + 0.45 * Math.sin(g.t * 45);
    for (let i = 0; i < g.cell.length; i++) {
      const v = g.cell[i];
      const o = i * 4;
      if (v === 0) {
        data[o + 3] = 0;
        continue;
      }
      const piece = v > 4;
      const [r, gr, b] = BASE[piece ? v - 4 : v];
      const f = SHADE[g.shade[i]] * (piece ? 1.1 : 1);
      let R = Math.min(255, r * f);
      let G = Math.min(255, gr * f);
      let B = Math.min(255, b * f);
      if (g.flash[i]) {
        R += (255 - R) * pulse;
        G += (255 - G) * pulse;
        B += (255 - B) * pulse;
      }
      data[o] = R;
      data[o + 1] = G;
      data[o + 2] = B;
      data[o + 3] = 255;
    }
    raster.ctx.putImageData(raster.image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(raster.canvas, 0, 0, W, H, 0, 0, W * s, H * s);
  }

  // Where the piece will land.
  const a = g.active;
  if (a && g.ghost > CELL / 2) {
    ctx.strokeStyle = css(a.color);
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = Math.max(1, s * 0.6);
    for (const [r, c] of SHAPES[a.type][a.rot]) {
      ctx.strokeRect(
        (a.x + c * CELL) * s + 0.5,
        (a.y + g.ghost + r * CELL) * s + 0.5,
        CELL * s - 1,
        CELL * s - 1,
      );
    }
    ctx.globalAlpha = 1;
  }

  // If sand piles up past this line there is no room for the next piece.
  ctx.strokeStyle = "rgba(255, 107, 107, 0.35)";
  ctx.lineWidth = Math.max(1, s * 0.5);
  ctx.setLineDash([s * 3, s * 3]);
  ctx.beginPath();
  ctx.moveTo(0, CELL * 4 * s);
  ctx.lineTo(W * s, CELL * 4 * s);
  ctx.stroke();
  ctx.setLineDash([]);

  if (g.banner) {
    const k = g.banner.t / 1.3;
    ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
    const y = H * s * 0.4 - k * s * 10;
    text(ctx, g.banner.text, (W * s) / 2, y, s * 11, "center", "#ffe08a");
    if (g.banner.sub)
      text(ctx, g.banner.sub, (W * s) / 2, y + s * 9, s * 6, "center");
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W * s - 2, H * s - 2);

  // --- side panel
  const px = W + GAP;
  const cx = (px + PANEL / 2) * s;
  text(ctx, "NEXT", cx, 7 * s, 5 * s, "center", "#9fb3ba", false);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.beginPath();
  ctx.roundRect(px * s, 12 * s, PANEL * s, 46 * s, 3 * s);
  ctx.fill();
  const q = g.queue;
  if (q[0]) preview(ctx, q[0].type, q[0].color, px, 12, PANEL, 26, 5, s);
  if (q[1]) preview(ctx, q[1].type, q[1].color, px, 36, PANEL, 20, 3.2, s);

  const stat = (label: string, value: string, y: number) => {
    text(ctx, label, px * s, y * s, 4 * s, "left", "#9fb3ba", false);
    let size = 7 * s;
    ctx.font = `700 ${size}px ${FONT}`;
    const room = (PANEL - 1) * s;
    const w = ctx.measureText(value).width;
    if (w > room) size *= room / w;
    text(ctx, value, (px + PANEL - 0.5) * s, (y + 7) * s, size, "right");
  };
  stat("SCORE", String(g.score), 76);
  stat("LEVEL", String(g.level), 100);
  stat("CLEARS", String(g.clears), 124);
}
