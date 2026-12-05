import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import HowToPlay from "./pop/HowToPlay";
import { W, newGame, setFire, setMove, update, type Game } from "./pop/engine";
import { VIEW_H, render, type Sprite } from "./pop/render";

const BEST_KEY = "bishwash-pop-best";

const LEFT_KEYS = ["ArrowLeft", "a", "A"];
const RIGHT_KEYS = ["ArrowRight", "d", "D"];
const FIRE_KEYS = ["ArrowUp", "w", "W", " "];

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};

type Phase = "ready" | "playing" | "over";

export default function Pop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [holder] = useState(() => ({ game: newGame() as Game }));
  const spriteRef = useRef<Sprite | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const helpRef = useRef(false);
  const overAtRef = useRef(0);
  const bestRef = useRef(0);
  // What the player is holding right now, kept so a new game can pick it up.
  const held = useRef({ left: false, right: false, fire: false });

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [reached, setReached] = useState(1);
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

  const press = useCallback(
    (key: "left" | "right" | "fire", down: boolean) => {
      held.current[key] = down;
      const g = holder.game;
      if (key === "fire") setFire(g, down);
      else setMove(g, key, down);
    },
    [holder],
  );

  const startGame = useCallback(() => {
    // Space on a focused button fires both a keydown and a click.
    if (phaseRef.current === "playing") return;
    holder.game = newGame();
    setScore(0);
    setReached(1);
    setPhase("playing");
    setMove(holder.game, "left", held.current.left);
    setMove(holder.game, "right", held.current.right);
  }, [holder, setPhase]);

  const finish = useCallback(
    (g: Game) => {
      setScore(g.score);
      setReached(g.level);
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

  // One loop: step the world, then draw it.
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
        const h = Math.round((w * VIEW_H) / W);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        render(ctx, g, w / W, spriteRef.current);
      }

      if (phaseRef.current === "playing" && g.phase === "over") finish(g);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [holder, finish]);

  // Keyboard.
  useEffect(() => {
    const keyFor = (k: string) =>
      LEFT_KEYS.includes(k)
        ? "left"
        : RIGHT_KEYS.includes(k)
          ? "right"
          : FIRE_KEYS.includes(k)
            ? "fire"
            : null;

    const onDown = (e: KeyboardEvent) => {
      if (helpRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = keyFor(e.key);
      if (!key) return;
      e.preventDefault();
      press(key, true);
      if (e.repeat || phaseRef.current === "playing") return;
      // A short grace period so mashing keys at the end doesn't skip the
      // game over screen.
      if (
        phaseRef.current === "ready" ||
        performance.now() - overAtRef.current > 600
      ) {
        startGame();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const key = keyFor(e.key);
      if (key) press(key, false);
    };
    const releaseAll = () => {
      press("left", false);
      press("right", false);
      press("fire", false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, [press, startGame]);

  // On-screen buttons: held while the pointer is down.
  const hold = (key: "left" | "right" | "fire") => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      press(key, true);
    },
    onPointerUp: () => press(key, false),
    onPointerCancel: () => press(key, false),
    onLostPointerCapture: () => press(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const padSx = {
    touchAction: "none",
    userSelect: "none",
    height: 64,
    fontSize: "1.4rem",
    fontWeight: 700,
  } as const;

  return (
    <Box sx={{ p: 3, maxWidth: 860, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Bishwash Pop
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Pop the bouncing Bishwashes. Every pop splits one into two.
      </Typography>

      <Box
        sx={{
          position: "relative",
          mx: "auto",
          // Never taller than the screen: width follows the available height.
          width: `min(100%, 800px, calc(58vh * ${W} / ${VIEW_H}))`,
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#141b1e",
          userSelect: "none",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: `${W} / ${VIEW_H}`,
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
              {phase === "over" ? (
                <>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    Game over
                  </Typography>
                  <Typography variant="h3" fontWeight={800} color="primary">
                    {score}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {score > 0 && score >= best
                      ? `New best! Reached level ${reached}.`
                      : `Level ${reached}. Best ${best}.`}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  Arrows to move, space to fire.
                </Typography>
              )}
              <Button variant="contained" size="large" onClick={startGame}>
                {phase === "over" ? "Play again" : "Start"}
              </Button>
            </Box>
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr 1.6fr 1fr",
          gap: 1.5,
          mx: "auto",
          mt: 2,
          maxWidth: 520,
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
          aria-label="Fire"
          sx={padSx}
          {...hold("fire")}
        >
          Fire
        </Button>
        <Button
          variant="outlined"
          aria-label="Move right"
          sx={padSx}
          {...hold("right")}
        >
          →
        </Button>
      </Box>

      <Button sx={{ mt: 2 }} onClick={() => setHelp(true)}>
        How to play
      </Button>
      <HowToPlay open={help} onClose={() => setHelp(false)} />
    </Box>
  );
}
