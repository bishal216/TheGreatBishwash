import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import HowToPlay from "./crossing/HowToPlay";
import {
  COLS,
  VIEW_ROWS,
  newGame,
  queueMove,
  update,
  type Cause,
  type Dir,
  type Game,
} from "./crossing/engine";
import { render, type Sprite } from "./crossing/render";

const BEST_KEY = "bishwash-crossing-best";

const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowDown: "down",
  s: "down",
  S: "down",
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
};

const DEATH_LINES: Record<Cause, string[]> = {
  car: ["Flattened.", "That was a truck.", "He did not see it coming."],
  train: ["The lights were flashing.", "Trains don't brake.", "Choo."],
  water: ["Not a log.", "Bishwash cannot swim.", "Splash."],
  swept: ["The river had other plans.", "Carried off.", "Gone with the flow."],
  behind: ["Left behind.", "Too slow.", "The screen moved on."],
};

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

type Phase = "ready" | "playing" | "over";

// How far a swipe has to travel before it counts, in pixels.
const SWIPE = 24;

export default function Crossing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [holder] = useState(() => ({ game: newGame() as Game }));
  const spriteRef = useRef<Sprite | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const helpRef = useRef(false);
  const overAtRef = useRef(0);
  const scoreRef = useRef(0);
  const bestRef = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    const b = readBest();
    bestRef.current = b;
    return b;
  });
  const [deathLine, setDeathLine] = useState("");
  const [help, setHelpState] = useState(false);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const setHelp = useCallback((open: boolean) => {
    helpRef.current = open;
    setHelpState(open);
  }, []);

  useEffect(() => {
    const img = new Image();
    img.src = bishwashImg;
    img.onload = () => {
      spriteRef.current = {
        img,
        width: img.naturalWidth,
        height: img.naturalHeight,
      };
    };
  }, []);

  const startGame = useCallback(
    (first?: Dir) => {
      holder.game = newGame();
      scoreRef.current = 0;
      setScore(0);
      setPhase("playing");
      if (first) queueMove(holder.game, first);
    },
    [holder, setPhase],
  );

  const finish = useCallback(
    (g: Game) => {
      const lines = DEATH_LINES[g.over ?? "behind"];
      setDeathLine(lines[Math.floor(Math.random() * lines.length)]);
      setScore(g.score);
      overAtRef.current = performance.now();
      setPhase("over");
      if (g.score > bestRef.current) {
        bestRef.current = g.score;
        setBest(g.score);
        try {
          localStorage.setItem(BEST_KEY, String(g.score));
        } catch {
          // Private mode or storage blocked: the score just won't persist.
        }
      }
    },
    [setPhase],
  );

  // One loop: step the world, then draw it. The world keeps moving behind the
  // title and game over screens.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = holder.game;
      update(g, dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.round((w * VIEW_ROWS) / COLS);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        render(ctx, g, w / COLS, spriteRef.current);
      }

      if (phaseRef.current === "playing") {
        if (g.score !== scoreRef.current) {
          scoreRef.current = g.score;
          setScore(g.score);
        }
        if (g.over) finish(g);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [holder, finish]);

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (helpRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      const ph = phaseRef.current;
      if (ph === "playing") queueMove(holder.game, dir);
      else if (e.repeat) return;
      else if (ph === "ready") startGame(dir);
      // A short grace period so mashing keys at the end doesn't skip the
      // game over screen.
      else if (performance.now() - overAtRef.current > 600) startGame(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [holder, startGame]);

  // Touch and mouse: swipe to hop in that direction, tap to hop forward.
  const fire = (dir: Dir) => {
    if (phaseRef.current === "playing") queueMove(holder.game, dir);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "playing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < SWIPE) return;
    fire(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up",
    );
    // Start a fresh swipe from here so a long drag can chain hops.
    swipe.current = { x: e.clientX, y: e.clientY };
    moved.current = true;
  };
  const onPointerUp = () => {
    if (swipe.current && !moved.current) fire("up");
    swipe.current = null;
    moved.current = false;
  };

  return (
    <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Bishwash Crossing
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Hop forward. Mind the traffic, the river and the trains.
      </Typography>

      <Box
        sx={{
          position: "relative",
          mx: "auto",
          // Never taller than the screen: width follows the available height.
          width: `min(100%, 500px, calc(68vh * ${COLS} / ${VIEW_ROWS}))`,
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#141b1e",
          touchAction: "none",
          userSelect: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: `${COLS} / ${VIEW_ROWS}`,
          }}
        />

        {phase !== "ready" && (
          <Box
            aria-live="polite"
            sx={{
              position: "absolute",
              top: 10,
              left: 14,
              right: 14,
              display: "flex",
              justifyContent: "space-between",
              pointerEvents: "none",
              color: "#fff",
              textShadow: "0 2px 6px rgba(0,0,0,0.6)",
            }}
          >
            <Typography variant="h4" fontWeight={800}>
              {score}
            </Typography>
            <Typography variant="body2" sx={{ pt: 1, opacity: 0.9 }}>
              Best {best}
            </Typography>
          </Box>
        )}

        {phase !== "playing" && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(20, 27, 30, 0.55)",
            }}
          >
            <Box
              sx={{
                p: 3,
                mx: 2,
                borderRadius: 3,
                bgcolor: "rgba(20, 27, 30, 0.92)",
                border: "1px solid",
                borderColor: "divider",
                maxWidth: 300,
              }}
            >
              {phase === "over" ? (
                <>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    {deathLine}
                  </Typography>
                  <Typography variant="h3" fontWeight={800} color="primary">
                    {score}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {score > 0 && score >= best ? "New best!" : `Best ${best}`}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  Arrow keys, WASD or swipe. Tap to hop forward.
                </Typography>
              )}
              <Button
                variant="contained"
                size="large"
                onClick={() => startGame()}
              >
                {phase === "over" ? "Play again" : "Start"}
              </Button>
            </Box>
          </Box>
        )}
      </Box>

      <Button sx={{ mt: 2 }} onClick={() => setHelp(true)}>
        How to play
      </Button>
      <HowToPlay open={help} onClose={() => setHelp(false)} />
    </Box>
  );
}
