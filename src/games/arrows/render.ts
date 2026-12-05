import {
  FLASH_TIME,
  HINT_TIME,
  DELTA,
  leaveDist,
  pathLength,
  ray,
  type Arrow,
  type Game,
} from "./engine";

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

const COLORS = [
  "#a1d1b1",
  "#8ecae6",
  "#ffd6a5",
  "#cdb4db",
  "#ffadad",
  "#caffbf",
];
const BOARD = "#141b1e";
const DOT = "rgba(255,255,255,0.09)";

type Pt = [number, number];

// Points `s` cells along a polyline measured from its start.
const pointAt = (pts: Pt[], s: number): Pt => {
  let left = s;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(
      pts[i][0] - pts[i - 1][0],
      pts[i][1] - pts[i - 1][1],
    );
    if (left <= len) {
      const k = len === 0 ? 0 : left / len;
      return [
        pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k,
        pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k,
      ];
    }
    left -= len;
  }
  return pts[pts.length - 1];
};

// The part of the polyline between two distances along it.
const subPath = (pts: Pt[], s0: number, s1: number): Pt[] => {
  const out: Pt[] = [pointAt(pts, s0)];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc > s0 && acc < s1) out.push(pts[i]);
  }
  out.push(pointAt(pts, s1));
  return out;
};

function strokeArrow(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  tile: number,
  color: string,
  width = 0.26,
) {
  // Direction of the final step, for the head. Skip zero-length steps.
  let ux = 0;
  let uy = 0;
  for (let i = pts.length - 1; i > 0; i--) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    const len = Math.hypot(dx, dy);
    if (len > 1e-6) {
      ux = dx / len;
      uy = dy / len;
      break;
    }
  }
  const [hx, hy] = pts[pts.length - 1];

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = tile * width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * tile, pts[0][1] * tile);
  for (let i = 1; i < pts.length - 1; i++) {
    ctx.lineTo(pts[i][0] * tile, pts[i][1] * tile);
  }
  ctx.lineTo((hx - ux * 0.1) * tile, (hy - uy * 0.1) * tile);
  ctx.stroke();

  // Head: a triangle whose tip reaches half a cell past the head's centre.
  const w = Math.max(width * 1.25, 0.34);
  ctx.beginPath();
  ctx.moveTo((hx + ux * 0.5) * tile, (hy + uy * 0.5) * tile);
  ctx.lineTo(
    (hx - ux * 0.12 - uy * w) * tile,
    (hy - uy * 0.12 + ux * w) * tile,
  );
  ctx.lineTo(
    (hx - ux * 0.12 + uy * w) * tile,
    (hy - uy * 0.12 - ux * w) * tile,
  );
  ctx.closePath();
  ctx.fill();
}

// Cell centres in cell units, as x then y.
const centres = (a: Arrow): Pt[] =>
  a.cells.map(([r, c]) => [c + 0.5, r + 0.5] as Pt);

// Draw one frame. `tile` is the size of a cell in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  tile: number,
  sprite: Sprite | null,
) {
  const { rows, cols, mask, arrows } = g.puzzle;
  const w = cols * tile;
  const h = rows * tile;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = BOARD;
  ctx.fillRect(0, 0, w, h);

  // Dots mark the shape; a faint Bishwash behind it comes into focus as the
  // board is cleared.
  const progress = 1 - g.alive.size / arrows.length;
  if (sprite && sprite.width > 0) {
    const k = (h * 0.96) / Math.max(sprite.width, sprite.height);
    ctx.globalAlpha = 0.06 + 0.55 * progress;
    ctx.drawImage(
      sprite.img,
      (w - sprite.width * k) / 2,
      (h - sprite.height * k) / 2,
      sprite.width * k,
      sprite.height * k,
    );
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = DOT;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mask[r][c]) continue;
      ctx.beginPath();
      ctx.arc((c + 0.5) * tile, (r + 0.5) * tile, tile * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const flashOf = (id: number) => g.flashes.find((f) => f.id === id);
  const blockerFlash = (id: number) => g.flashes.find((f) => f.blocker === id);

  // Underlays: hint glow and the arrow that was in the way.
  if (g.hint && g.alive.has(g.hint.id)) {
    const pulse = 0.35 + 0.3 * Math.sin(g.hint.t * 9);
    const fade = Math.min(1, (HINT_TIME - g.hint.t) * 2);
    strokeArrow(
      ctx,
      centres(arrows[g.hint.id]),
      tile,
      `rgba(255,255,255,${pulse * fade})`,
      0.62,
    );
  }
  for (const id of g.alive) {
    const f = blockerFlash(id);
    if (f) {
      strokeArrow(
        ctx,
        centres(arrows[id]),
        tile,
        `rgba(255,90,90,${0.55 * (1 - f.t / FLASH_TIME)})`,
        0.62,
      );
    }
  }

  // Arrows still on the board.
  for (const id of g.alive) {
    const f = flashOf(id);
    let pts = centres(arrows[id]);
    let color = COLORS[id % COLORS.length];
    if (f) {
      const k = 1 - f.t / FLASH_TIME;
      // Bump back and forth along the direction it tried to go, then settle.
      const [dr, dc] = DELTA[arrows[id].dir];
      const off = Math.sin(f.t * 38) * 0.14 * k;
      pts = pts.map(([x, y]) => [x + dc * off, y + dr * off] as Pt);
      color = "#ff6b6b";
    }
    strokeArrow(ctx, pts, tile, color);
  }

  // Arrows sliding out: the arrow's path, extended straight off the board.
  for (const l of g.leaving) {
    const a = arrows[l.id];
    const base = centres(a);
    const head = base[base.length - 1];
    const [dr, dc] = DELTA[a.dir];
    const reach = ray(g, l.id).length + 2 * pathLength(a) + 3;
    const full: Pt[] = [...base, [head[0] + dc * reach, head[1] + dr * reach]];
    const d = leaveDist(l.t);
    const len = pathLength(a);
    ctx.globalAlpha = Math.max(0, 1 - d / (reach + len));
    strokeArrow(
      ctx,
      subPath(full, d, d + len),
      tile,
      COLORS[l.id % COLORS.length],
    );
    ctx.globalAlpha = 1;
  }
}
