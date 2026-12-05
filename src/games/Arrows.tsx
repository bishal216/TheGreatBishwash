import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import HowToPlay from "./arrows/HowToPlay";
import {
  START_LIVES,
  arrowAtPoint,
  generate,
  newGame,
  tap,
  update,
  takeHint,
  type Game,
  type Status,
} from "./arrows/engine";
import { render, type Sprite } from "./arrows/render";

const BEST_KEY = "bishwash-arrows-best";

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

type View = {
  level: number;
  lives: number;
  left: number;
  hints: number;
  status: Status;
  // The win and lose panels wait for the animation to finish.
  overlay: boolean;
};

const viewOf = (g: Game): View => ({
  level: g.puzzle.level,
  lives: g.lives,
  left: g.alive.size,
  hints: g.hints,
  status: g.status,
  overlay:
    (g.status === "won" && g.endT > 0.8) ||
    (g.status === "lost" && g.endT > 0.6),
});

const same = (a: View, b: View) =>
  a.level === b.level &&
  a.lives === b.lives &&
  a.left === b.left &&
  a.hints === b.hints &&
  a.status === b.status &&
  a.overlay === b.overlay;

export default function Arrows() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [holder] = useState(() => ({ game: newGame(generate(1)) as Game }));
  const spriteRef = useRef<Sprite | null>(null);
  const helpRef = useRef(false);
  const bestRef = useRef(0);
  const viewRef = useRef<View>(viewOf(holder.game));

  const [view, setView] = useState<View>(viewRef.current);
  const [best, setBest] = useState(() => {
    const b = readBest();
    bestRef.current = b;
    return b;
  });
  const [help, setHelpState] = useState(false);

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

  const begin = useCallback(
    (g: Game) => {
      holder.game = g;
      viewRef.current = viewOf(g);
      setView(viewRef.current);
    },
    [holder],
  );
  const nextLevel = () =>
    begin(newGame(generate(holder.game.puzzle.level + 1)));
  const newPuzzle = () => begin(newGame(generate(holder.game.puzzle.level)));
  const retry = () => begin(newGame(holder.game.puzzle));

  const recordWin = useCallback((level: number) => {
    if (level <= bestRef.current) return;
    bestRef.current = level;
    setBest(level);
    try {
      localStorage.setItem(BEST_KEY, String(level));
    } catch {
      // Storage blocked: the level just won't persist.
    }
  }, []);

  // One loop: animate, draw, and keep the React view in step.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = holder.game;
      if (!helpRef.current) update(g, dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const tile = w / g.puzzle.cols;
        const h = Math.round(tile * g.puzzle.rows);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        render(ctx, g, tile, spriteRef.current);
      }

      const v = viewOf(g);
      if (!same(v, viewRef.current)) {
        if (v.status === "won" && v.overlay && !viewRef.current.overlay) {
          recordWin(v.level);
        }
        viewRef.current = v;
        setView(v);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [holder, recordWin]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (helpRef.current) return;
    const g = holder.game;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * g.puzzle.cols;
    const y = ((e.clientY - rect.top) / rect.height) * g.puzzle.rows;
    const id = arrowAtPoint(g, y, x);
    if (id === null) return;
    if (tap(g, id) === "blocked") navigator.vibrate?.(60);
  };

  return (
    <Box sx={{ p: 3, maxWidth: 640, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Bishwash Arrows
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Tap arrows to slide them out. Clear the board.
      </Typography>

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mx: "auto",
          mb: 1,
          px: 0.5,
          width: "min(100%, 560px, 64vh)",
        }}
      >
        <Typography fontWeight={700}>Level {view.level}</Typography>
        <Typography
          aria-label={`${view.lives} hearts left`}
          sx={{ color: "#ff5c8a", letterSpacing: 2, fontSize: "1.3rem" }}
        >
          {"♥".repeat(view.lives)}
          <Box component="span" sx={{ opacity: 0.3 }}>
            {"♥".repeat(START_LIVES - view.lives)}
          </Box>
        </Typography>
        <Typography color="text.secondary">{view.left} left</Typography>
      </Box>

      <Box
        sx={{
          position: "relative",
          mx: "auto",
          width: "min(100%, 560px, 64vh)",
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#141b1e",
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: "1 / 1",
            touchAction: "manipulation",
            cursor: "pointer",
          }}
        />

        {view.overlay && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(20, 27, 30, 0.6)",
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
                maxWidth: 320,
              }}
            >
              {view.status === "won" ? (
                <>
                  <Typography variant="h4" fontWeight={800} gutterBottom>
                    Solved!
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {view.lives === START_LIVES
                      ? `Level ${view.level} without a single mistake.`
                      : `Level ${view.level} cleared.`}
                  </Typography>
                  <Button variant="contained" size="large" onClick={nextLevel}>
                    Next level
                  </Button>
                </>
              ) : (
                <>
                  <Typography variant="h4" fontWeight={800} gutterBottom>
                    Out of hearts
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {view.left} arrow{view.left === 1 ? "" : "s"} left. Same
                    puzzle, or a new one?
                  </Typography>
                  <Box
                    sx={{ display: "flex", gap: 1, justifyContent: "center" }}
                  >
                    <Button variant="contained" onClick={retry}>
                      Try again
                    </Button>
                    <Button variant="outlined" onClick={newPuzzle}>
                      New puzzle
                    </Button>
                  </Box>
                </>
              )}
            </Box>
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: "flex",
          gap: 1,
          justifyContent: "center",
          mt: 2,
          flexWrap: "wrap",
        }}
      >
        <Button
          variant="outlined"
          disabled={view.hints <= 0 || view.status !== "playing"}
          onClick={() => takeHint(holder.game)}
        >
          Hint ({view.hints})
        </Button>
        <Button variant="outlined" onClick={newPuzzle}>
          New puzzle
        </Button>
        <Button onClick={() => setHelp(true)}>How to play</Button>
      </Box>
      {best > 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Best: level {best}
        </Typography>
      )}
      <HowToPlay open={help} onClose={() => setHelp(false)} />
    </Box>
  );
}
