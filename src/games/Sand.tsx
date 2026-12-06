import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import HowToPlay from "./sand/HowToPlay";
import {
  hardDrop,
  newGame,
  rotate,
  setHorizontal,
  setSoft,
  update,
  type Game,
} from "./sand/engine";
import {
  VIEW_H,
  VIEW_W,
  createRaster,
  render,
  type Raster,
  type Sprite,
} from "./sand/render";

const BEST_KEY = "bishwash-sand-best";

type Key = "left" | "right" | "soft";
type Action = "rotate" | "rotateBack" | "drop";

const KEYS: Record<string, Key | Action> = {
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
  ArrowDown: "soft",
  s: "soft",
  S: "soft",
  ArrowUp: "rotate",
  w: "rotate",
  W: "rotate",
  x: "rotate",
  X: "rotate",
  z: "rotateBack",
  Z: "rotateBack",
  " ": "drop",
};
const HELD: Key[] = ["left", "right", "soft"];

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

type Phase = "ready" | "playing" | "over";
type Result = { score: number; clears: number; level: number };

export default function Sand() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [holder] = useState(() => ({ game: newGame() as Game }));
  const spriteRef = useRef<Sprite | null>(null);
  const rasterRef = useRef<Raster | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const pausedRef = useRef(false);
  const helpRef = useRef(false);
  const overAtRef = useRef(0);
  const bestRef = useRef(0);
  // What is held right now, so a new game can pick it up.
  const held = useRef({ left: false, right: false, soft: false });
  const lastSide = useRef<-1 | 1>(-1);

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [paused, setPausedState] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(() => {
    const b = readBest();
    bestRef.current = b;
    return b;
  });
  const [help, setHelpState] = useState(false);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const setPaused = useCallback((p: boolean) => {
    pausedRef.current = p;
    setPausedState(p);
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
    rasterRef.current = createRaster(document.createElement("canvas"));
  }, []);

  // Left and right can both be down; the most recent one wins.
  const applyHorizontal = useCallback(() => {
    const { left, right } = held.current;
    const dir = left && right ? lastSide.current : left ? -1 : right ? 1 : 0;
    setHorizontal(holder.game, dir);
  }, [holder]);

  const press = useCallback(
    (key: Key, down: boolean) => {
      held.current[key] = down;
      if (key === "soft") setSoft(holder.game, down);
      else {
        if (down) lastSide.current = key === "left" ? -1 : 1;
        applyHorizontal();
      }
    },
    [holder, applyHorizontal],
  );

  const act = useCallback(
    (action: Action) => {
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      const g = holder.game;
      if (action === "rotate") rotate(g, 1);
      else if (action === "rotateBack") rotate(g, -1);
      else hardDrop(g);
    },
    [holder],
  );

  const startGame = useCallback(() => {
    // Space on a focused button fires both a keydown and a click.
    if (phaseRef.current === "playing") return;
    holder.game = newGame();
    setResult(null);
    setPaused(false);
    setPhase("playing");
    setSoft(holder.game, held.current.soft);
    applyHorizontal();
  }, [holder, setPhase, setPaused, applyHorizontal]);

  const finish = useCallback(
    (g: Game) => {
      setResult({ score: g.score, clears: g.clears, level: g.level });
      overAtRef.current = performance.now();
      setPhase("over");
      if (g.score > bestRef.current) {
        bestRef.current = g.score;
        setBest(g.score);
        try {
          localStorage.setItem(BEST_KEY, String(g.score));
        } catch {
          // Storage blocked: the score just won't persist.
        }
      }
    },
    [setPhase],
  );

  // One loop: step the game, then draw it.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = holder.game;
      const running =
        phaseRef.current === "playing" &&
        !pausedRef.current &&
        !helpRef.current;
      if (running) update(g, dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const s = w / VIEW_W;
        const h = Math.round(s * VIEW_H);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        render(ctx, g, s, spriteRef.current, rasterRef.current);
      }

      if (phaseRef.current === "playing" && g.over) finish(g);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [holder, finish]);

  // Keyboard, and pausing when the player looks away.
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (helpRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (phaseRef.current === "playing" && !e.repeat) {
          setPaused(!pausedRef.current);
        }
        return;
      }
      const mapped = KEYS[e.key];
      if (!mapped) return;
      e.preventDefault();

      if (phaseRef.current !== "playing") {
        if (e.repeat) return;
        if (
          phaseRef.current === "ready" ||
          performance.now() - overAtRef.current > 600
        ) {
          startGame();
        }
        return;
      }
      if (pausedRef.current) return;
      if (HELD.includes(mapped as Key)) press(mapped as Key, true);
      else if (!e.repeat) act(mapped as Action);
    };
    const onUp = (e: KeyboardEvent) => {
      const mapped = KEYS[e.key];
      if (mapped && HELD.includes(mapped as Key)) press(mapped as Key, false);
    };
    const releaseAll = () => {
      for (const k of HELD) press(k, false);
      if (phaseRef.current === "playing") setPaused(true);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, [press, act, startGame, setPaused]);

  // On-screen buttons for touch: direction and soft drop are held.
  const hold = (key: Key) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (phaseRef.current === "playing" && !pausedRef.current)
        press(key, true);
    },
    onPointerUp: () => press(key, false),
    onPointerCancel: () => press(key, false),
    onLostPointerCapture: () => press(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const tapButton = (action: Action) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      act(action);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const padSx = {
    touchAction: "none",
    userSelect: "none",
    height: 54,
    fontSize: "1.2rem",
    fontWeight: 700,
  } as const;

  const width = `min(100%, 440px, calc(66vh * ${VIEW_W} / ${VIEW_H}))`;

  return (
    <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Bishwash Sand
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Blocks that turn to sand. Connect a colour wall to wall to clear it.
      </Typography>

      <Box
        sx={{
          position: "relative",
          mx: "auto",
          width,
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#0e1417",
          userSelect: "none",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: `${VIEW_W} / ${VIEW_H}`,
          }}
        />

        {(phase !== "playing" || paused) && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(14, 20, 23, 0.6)",
            }}
          >
            <Box
              sx={{
                p: 3,
                mx: 2,
                borderRadius: 3,
                bgcolor: "rgba(20, 27, 30, 0.94)",
                border: "1px solid",
                borderColor: "divider",
                maxWidth: 300,
              }}
            >
              {phase === "playing" ? (
                <>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    Paused
                  </Typography>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() => setPaused(false)}
                  >
                    Resume
                  </Button>
                </>
              ) : (
                <>
                  {phase === "over" && result ? (
                    <>
                      <Typography variant="h5" fontWeight={700} gutterBottom>
                        Buried in sand
                      </Typography>
                      <Typography variant="h3" fontWeight={800} color="primary">
                        {result.score}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 0.5 }}>
                        {result.score > 0 && result.score >= best
                          ? "New best!"
                          : `Best ${best}`}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 2 }}
                      >
                        {result.clears} clear{result.clears === 1 ? "" : "s"},
                        level {result.level}
                      </Typography>
                    </>
                  ) : (
                    <Typography color="text.secondary" sx={{ mb: 2 }}>
                      Arrows to move and turn, space to drop.
                    </Typography>
                  )}
                  <Button variant="contained" size="large" onClick={startGame}>
                    {phase === "over" ? "Play again" : "Start"}
                  </Button>
                </>
              )}
            </Box>
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 1,
          mx: "auto",
          mt: 2,
          width,
        }}
      >
        <Button
          variant="outlined"
          aria-label="Move left"
          sx={padSx}
          {...hold("left")}
        >
          ←
        </Button>
        <Button
          variant="contained"
          aria-label="Rotate"
          sx={padSx}
          {...tapButton("rotate")}
        >
          Rotate
        </Button>
        <Button
          variant="outlined"
          aria-label="Move right"
          sx={padSx}
          {...hold("right")}
        >
          →
        </Button>
        <Button
          variant="outlined"
          aria-label="Soft drop"
          sx={padSx}
          {...hold("soft")}
        >
          ↓
        </Button>
        <Button
          variant="outlined"
          sx={{ ...padSx, gridColumn: "span 2" }}
          {...tapButton("drop")}
        >
          Drop
        </Button>
      </Box>

      <Box sx={{ mt: 2, display: "flex", gap: 1, justifyContent: "center" }}>
        <Button
          disabled={phase !== "playing"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Resume" : "Pause"}
        </Button>
        <Button onClick={() => setHelp(true)}>How to play</Button>
      </Box>
      <HowToPlay open={help} onClose={() => setHelp(false)} />
    </Box>
  );
}
