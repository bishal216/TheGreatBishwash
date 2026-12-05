import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import HowToPlay from "./whack/HowToPlay";
import { accuracy, newGame, update, whack, type Game } from "./whack/engine";
import { VIEW_H, VIEW_W, holeAt, render, type Sprite } from "./whack/render";

const BEST_KEY = "bishwash-whack-best";

// Number keys follow a numeric keypad: 7 8 9 on the top row.
const KEY_HOLE: Record<string, number> = {
  "7": 0,
  "8": 1,
  "9": 2,
  "4": 3,
  "5": 4,
  "6": 5,
  "1": 6,
  "2": 7,
  "3": 8,
};

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

type Phase = "ready" | "playing" | "over";
type Result = {
  score: number;
  hits: number;
  accuracy: number;
  bestCombo: number;
  escapes: number;
};

export default function Whack() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [holder] = useState(() => ({ game: newGame() as Game }));
  const spriteRef = useRef<Sprite | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const helpRef = useRef(false);
  const bestRef = useRef(0);
  // When the buzzer went, so the board can settle before the results show.
  const buzzerRef = useRef<number | null>(null);

  const [phase, setPhaseState] = useState<Phase>("ready");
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

  const startGame = useCallback(() => {
    if (phaseRef.current === "playing") return;
    holder.game = newGame();
    buzzerRef.current = null;
    setResult(null);
    setPhase("playing");
  }, [holder, setPhase]);

  const finish = useCallback(
    (g: Game) => {
      setResult({
        score: g.score,
        hits: g.hits,
        accuracy: accuracy(g),
        bestCombo: g.bestCombo,
        escapes: g.escapes,
      });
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

  // One loop: step the game, then draw it. The board keeps running behind
  // the title screen.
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
        const h = Math.round((w * VIEW_H) / VIEW_W);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        render(ctx, g, w / VIEW_W, spriteRef.current);
      }

      if (phaseRef.current === "playing" && g.over) {
        buzzerRef.current ??= now;
        if (now - buzzerRef.current > 700) finish(g);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [holder, finish]);

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (helpRef.current || e.ctrlKey || e.metaKey || e.altKey || e.repeat) {
        return;
      }
      const hole = KEY_HOLE[e.key];
      if (hole === undefined || phaseRef.current !== "playing") return;
      e.preventDefault();
      whack(holder.game, hole);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [holder]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== "playing" || helpRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    const hole = holeAt(x, y);
    if (hole !== null) whack(holder.game, hole);
  };

  return (
    <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Whack-a-Bishwash
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Whack Bishwash as he pops up. Leave the robots alone.
      </Typography>

      <Box
        sx={{
          position: "relative",
          mx: "auto",
          // Never taller than the screen: width follows the available height.
          width: `min(100%, 480px, calc(70vh * ${VIEW_W} / ${VIEW_H}))`,
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#2c5e3a",
          userSelect: "none",
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: `${VIEW_W} / ${VIEW_H}`,
            touchAction: "manipulation",
            cursor: phase === "playing" ? "pointer" : "default",
          }}
        />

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
                maxWidth: 320,
              }}
            >
              {phase === "over" && result ? (
                <>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    Time&rsquo;s up!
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
                    {result.hits} whacked, {Math.round(result.accuracy * 100)}%
                    accuracy, best streak {result.bestCombo}
                    {result.escapes > 0 ? `, ${result.escapes} got away` : ""}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  Tap Bishwash. Don&rsquo;t tap the robots.
                </Typography>
              )}
              <Button variant="contained" size="large" onClick={startGame}>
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
