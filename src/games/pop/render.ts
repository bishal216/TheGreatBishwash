import {
  GROUND,
  H,
  PLAYER_H,
  PLAYER_HALF,
  RADII,
  W,
  type Bubble,
  type DropKind,
  type Game,
  type Lvl,
} from "./engine";

export type Sprite = {
  img: CanvasImageSource;
  width: number;
  height: number;
};

// World is W by (H + GROUND) units.
export const VIEW_H = H + GROUND;

const BUBBLE_COLORS: Record<Lvl, string> = {
  1: "#4cc9f0",
  2: "#80ed99",
  3: "#ffd166",
  4: "#ff6b6b",
};
const MINT = "#a1d1b1";
const FONT = '"Fredoka", system-ui, sans-serif';

function drawBackground(ctx: CanvasRenderingContext2D, g: Game, s: number) {
  const hue = (215 + g.level * 23) % 360;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * s);
  grad.addColorStop(0, `hsl(${hue}, 45%, 16%)`);
  grad.addColorStop(1, `hsl(${(hue + 25) % 360}, 50%, 30%)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W * s, VIEW_H * s);

  // Soft vertical light shafts so the room isn't flat.
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let i = 0; i < 6; i++) {
    const x = ((i * 3.1 + 1.2) % W) * s;
    ctx.fillRect(x, 0, 1.1 * s, H * s);
  }

  // Ground.
  const gy = H * s;
  ctx.fillStyle = "#141b1e";
  ctx.fillRect(0, gy, W * s, GROUND * s + 1);
  ctx.fillStyle = MINT;
  ctx.fillRect(0, gy, W * s, 0.09 * s);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let x = 0; x < W; x += 1) {
    ctx.fillRect(x * s + 0.04 * s, gy + 0.18 * s, 0.9 * s, 0.26 * s);
  }
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  b: Bubble,
  s: number,
  sprite: Sprite | null,
  frozen: boolean,
) {
  const r = RADII[b.lvl] * s;
  const cx = b.x * s;
  const cy = (H - b.y) * s;
  const color = frozen ? "#bfe9ff" : BUBBLE_COLORS[b.lvl];

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (sprite && sprite.width > 0) {
    // A Bishwash trapped in each bubble.
    const k = (r * 2.3) / Math.max(sprite.width, sprite.height);
    ctx.globalAlpha = 0.92;
    ctx.drawImage(
      sprite.img,
      cx - (sprite.width * k) / 2,
      cy - (sprite.height * k) / 2,
      sprite.width * k,
      sprite.height * k,
    );
    ctx.globalAlpha = 1;
  }
  // Tint and gloss over the top so it still reads as a bubble.
  const tint = ctx.createRadialGradient(
    cx - r * 0.35,
    cy - r * 0.4,
    r * 0.1,
    cx,
    cy,
    r,
  );
  tint.addColorStop(0, "rgba(255,255,255,0.35)");
  tint.addColorStop(0.55, `${color}33`);
  tint.addColorStop(1, `${color}aa`);
  ctx.fillStyle = tint;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(
    cx - r * 0.42,
    cy - r * 0.45,
    r * 0.2,
    r * 0.11,
    -0.7,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

function drawRope(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  s: number,
) {
  const px = x * s;
  const y0 = H * s;
  const y1 = (H - top) * s;
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 0.14 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(px, y0);
  ctx.lineTo(px, y1);
  ctx.stroke();
  ctx.strokeStyle = "#ffe08a";
  ctx.lineWidth = 0.08 * s;
  ctx.beginPath();
  ctx.moveTo(px, y0);
  ctx.lineTo(px, y1);
  ctx.stroke();
  // Twist marks along the rope.
  ctx.strokeStyle = "#e0a84a";
  ctx.lineWidth = 0.04 * s;
  for (let y = y0; y > y1; y -= 0.3 * s) {
    ctx.beginPath();
    ctx.moveTo(px - 0.04 * s, y);
    ctx.lineTo(px + 0.04 * s, y - 0.14 * s);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff6d6";
  ctx.beginPath();
  ctx.moveTo(px, y1 - 0.1 * s);
  ctx.lineTo(px - 0.1 * s, y1 + 0.12 * s);
  ctx.lineTo(px + 0.1 * s, y1 + 0.12 * s);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx: CanvasRenderingContext2D, g: Game, s: number) {
  const dead = g.phase === "dead" || g.phase === "over";
  const moving = g.left !== g.right && g.phase === "play";
  const bob = moving ? Math.sin(g.t * 24) * 0.04 : 0;
  const cx = g.px * s;
  const baseY = H * s;
  const blink = g.invuln > 0 && Math.floor(g.t * 14) % 2 === 0;

  ctx.save();
  if (blink) ctx.globalAlpha = 0.4;
  if (dead) {
    ctx.translate(cx, baseY - 0.1 * s);
    ctx.rotate(g.facing * Math.min(1.5, g.phaseT * 5));
    ctx.translate(-cx, -(baseY - 0.1 * s));
  }
  const x = cx - PLAYER_HALF * s;
  const w = PLAYER_HALF * 2 * s;
  const top = baseY - PLAYER_H * s + bob * s;

  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 0.04 * s, w * 0.6, 0.07 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Feet.
  ctx.fillStyle = "#2b3a42";
  ctx.fillRect(x + w * 0.1, baseY - 0.16 * s, w * 0.32, 0.16 * s);
  ctx.fillRect(x + w * 0.58, baseY - 0.16 * s, w * 0.32, 0.16 * s);
  // Body.
  ctx.fillStyle = MINT;
  ctx.beginPath();
  ctx.roundRect(x, top + 0.28 * s, w, PLAYER_H * s - 0.4 * s, 0.14 * s);
  ctx.fill();
  // Head dome.
  ctx.beginPath();
  ctx.arc(cx, top + 0.34 * s, w * 0.62, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Visor and eyes.
  ctx.fillStyle = "#141b1e";
  ctx.beginPath();
  ctx.roundRect(x + w * 0.08, top + 0.18 * s, w * 0.84, 0.2 * s, 0.1 * s);
  ctx.fill();
  ctx.fillStyle = "#e8f3ec";
  const ex = g.facing * w * 0.1;
  ctx.fillRect(cx - w * 0.22 + ex, top + 0.23 * s, 0.07 * s, 0.1 * s);
  ctx.fillRect(cx + w * 0.1 + ex, top + 0.23 * s, 0.07 * s, 0.1 * s);
  // Rope launcher on top.
  ctx.fillStyle = "#2b3a42";
  ctx.fillRect(cx - 0.05 * s, top - 0.1 * s, 0.1 * s, 0.18 * s);
  ctx.restore();

  if (g.shield) {
    ctx.strokeStyle = `rgba(120, 220, 255, ${0.6 + 0.3 * Math.sin(g.t * 6)})`;
    ctx.lineWidth = 0.07 * s;
    ctx.beginPath();
    ctx.arc(cx, baseY - 0.5 * s, 0.72 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(120, 220, 255, 0.12)";
    ctx.fill();
  }
}

function drawDropIcon(
  ctx: CanvasRenderingContext2D,
  kind: DropKind,
  cx: number,
  cy: number,
  u: number,
) {
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = u * 0.1;
  ctx.lineCap = "round";
  if (kind === "double") {
    ctx.fillRect(cx - u * 0.3, cy - u * 0.28, u * 0.16, u * 0.56);
    ctx.fillRect(cx + u * 0.14, cy - u * 0.28, u * 0.16, u * 0.56);
  } else if (kind === "shield") {
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.28, cy - u * 0.28);
    ctx.lineTo(cx + u * 0.28, cy - u * 0.28);
    ctx.lineTo(cx + u * 0.28, cy + u * 0.02);
    ctx.quadraticCurveTo(cx + u * 0.2, cy + u * 0.28, cx, cy + u * 0.36);
    ctx.quadraticCurveTo(
      cx - u * 0.2,
      cy + u * 0.28,
      cx - u * 0.28,
      cy + u * 0.02,
    );
    ctx.closePath();
    ctx.fill();
  } else if (kind === "freeze") {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * u * 0.34, cy - Math.sin(a) * u * 0.34);
      ctx.lineTo(cx + Math.cos(a) * u * 0.34, cy + Math.sin(a) * u * 0.34);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy + u * 0.32);
    ctx.bezierCurveTo(
      cx - u * 0.55,
      cy - u * 0.05,
      cx - u * 0.25,
      cy - u * 0.4,
      cx,
      cy - u * 0.12,
    );
    ctx.bezierCurveTo(
      cx + u * 0.25,
      cy - u * 0.4,
      cx + u * 0.55,
      cy - u * 0.05,
      cx,
      cy + u * 0.32,
    );
    ctx.fill();
  }
}

const DROP_COLORS: Record<DropKind, string> = {
  double: "#e76f51",
  shield: "#2a9df4",
  freeze: "#4cc9f0",
  life: "#e63973",
};

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = "center",
  color = "#fff",
) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = "rgba(10,14,16,0.75)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawHud(ctx: CanvasRenderingContext2D, g: Game, s: number) {
  // Time bar.
  const frac = Math.max(0, g.timeLeft / g.timeTotal);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 0, W * s, 0.16 * s);
  ctx.fillStyle = frac > 0.25 ? "#80ed99" : "#ff6b6b";
  ctx.fillRect(0, 0, W * s * frac, 0.16 * s);

  drawText(ctx, `Level ${g.level}`, 0.3 * s, 0.55 * s, 0.38 * s, "left");
  drawText(ctx, String(g.score), (W / 2) * s, 0.55 * s, 0.46 * s);

  // Lives.
  for (let i = 0; i < g.lives; i++) {
    const hx = (W - 0.5 - i * 0.55) * s;
    ctx.fillStyle = "#ff5c8a";
    ctx.beginPath();
    ctx.arc(hx - 0.1 * s, 0.5 * s, 0.13 * s, 0, Math.PI * 2);
    ctx.arc(hx + 0.1 * s, 0.5 * s, 0.13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 0.22 * s, 0.55 * s);
    ctx.lineTo(hx, 0.78 * s);
    ctx.lineTo(hx + 0.22 * s, 0.55 * s);
    ctx.fill();
  }

  // Active power-ups.
  const active: DropKind[] = [];
  if (g.double) active.push("double");
  if (g.shield) active.push("shield");
  if (g.freeze > 0) active.push("freeze");
  active.forEach((k, i) => {
    const cx = (0.5 + i * 0.6) * s;
    const cy = 1.15 * s;
    ctx.fillStyle = DROP_COLORS[k];
    ctx.beginPath();
    ctx.arc(cx, cy, 0.22 * s, 0, Math.PI * 2);
    ctx.fill();
    drawDropIcon(ctx, k, cx, cy, 0.5 * s);
  });
  if (g.freeze > 0) {
    drawText(
      ctx,
      `${Math.ceil(g.freeze)}`,
      (0.5 + active.length * 0.6) * s,
      1.15 * s,
      0.3 * s,
      "left",
    );
  }
}

function drawBanner(ctx: CanvasRenderingContext2D, g: Game, s: number) {
  const cx = (W / 2) * s;
  const cy = H * 0.42 * s;
  if (g.phase === "intro") {
    drawText(ctx, `Level ${g.level}`, cx, cy, 1.1 * s);
    drawText(ctx, "Get ready", cx, cy + 0.95 * s, 0.45 * s);
  } else if (g.phase === "clear") {
    drawText(ctx, "Cleared!", cx, cy, 1.1 * s, "center", "#80ed99");
    drawText(ctx, `Time bonus +${g.bonus}`, cx, cy + 0.95 * s, 0.45 * s);
  } else if (g.phase === "dead") {
    drawText(
      ctx,
      g.deadBy === "time" ? "Time's up!" : "Popped!",
      cx,
      cy,
      1.1 * s,
      "center",
      "#ff6b6b",
    );
  }
}

// Draw one frame. `s` is the size of a world unit in canvas pixels.
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  s: number,
  sprite: Sprite | null,
) {
  ctx.clearRect(0, 0, W * s, VIEW_H * s);
  drawBackground(ctx, g, s);

  for (const d of g.drops) {
    const cx = d.x * s;
    const cy = (H - d.y) * s - 0.3 * s + Math.sin(g.t * 5 + d.x) * 0.04 * s;
    const fade = d.age > 7 && Math.floor(d.age * 8) % 2 === 0 ? 0.3 : 1;
    ctx.globalAlpha = fade;
    ctx.fillStyle = DROP_COLORS[d.kind];
    ctx.beginPath();
    ctx.roundRect(cx - 0.3 * s, cy - 0.3 * s, 0.6 * s, 0.6 * s, 0.14 * s);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 0.04 * s;
    ctx.stroke();
    drawDropIcon(ctx, d.kind, cx, cy, 0.6 * s);
    ctx.globalAlpha = 1;
  }

  for (const r of g.ropes) drawRope(ctx, r.x, r.top, s);
  drawPlayer(ctx, g, s);
  for (const b of g.bubbles) drawBubble(ctx, b, s, sprite, g.freeze > 0);

  for (const f of g.bursts) {
    const k = f.t / 0.5;
    const cx = f.x * s;
    const cy = (H - f.y) * s;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = BUBBLE_COLORS[f.lvl];
    ctx.lineWidth = 0.08 * s * (1 - k);
    ctx.beginPath();
    ctx.arc(cx, cy, RADII[f.lvl] * s * (1 + k * 0.7), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + f.x;
      const d = RADII[f.lvl] * s * (0.8 + k * 1.4);
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * d,
        cy + Math.sin(a) * d,
        0.05 * s * (1 - k),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, g, s);
  drawBanner(ctx, g, s);
}
