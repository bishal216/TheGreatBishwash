import { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import Choice from "@/components/Choice";
import HowToPlay from "./flip/HowToPlay";
import {
  SIZES,
  affected,
  countUp,
  isSolved,
  press,
  scramble,
} from "./flip/engine";
import { solve } from "./flip/solver";

const MINT = "#a1d1b1";

function Setup({ onStart }: { onStart: (size: number) => void }) {
  const [size, setSize] = useState(4);
  const [showHelp, setShowHelp] = useState(false);

  return (
    <Box sx={{ p: 3, maxWidth: 520, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Flip
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Press a square to flip it and its four neighbours. Get every square face
        up.
      </Typography>

      <Typography variant="subtitle1" gutterBottom>
        Board size
      </Typography>
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 1.5,
        }}
      >
        {SIZES.map((n) => (
          <Choice
            key={n}
            selected={size === n}
            onClick={() => setSize(n)}
            label={`${n} by ${n}`}
            sx={{ width: 80, height: 64, fontSize: "1.1rem", fontWeight: 600 }}
          >
            {n}×{n}
          </Choice>
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Bigger boards are harder.
      </Typography>

      <Button variant="contained" size="large" onClick={() => onStart(size)}>
        Start game
      </Button>
      <Button sx={{ ml: 1 }} size="large" onClick={() => setShowHelp(true)}>
        How to play
      </Button>
      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </Box>
  );
}

function Match({ n, onChangeSize }: { n: number; onChangeSize: () => void }) {
  const [initial, setInitial] = useState(() => scramble(n));
  // The board is the starting puzzle with every press applied, so undo and
  // restart are just shorter or empty lists of presses.
  const [presses, setPresses] = useState<number[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [toGo, setToGo] = useState(0);
  // Set once Auto Solve has played all the way through.
  const [solvedByAuto, setSolvedByAuto] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const board = presses.reduce((b, square) => press(b, n, square), initial);
  const won = isSolved(board);
  const up = countUp(board);
  const previewed = new Set(
    preview !== null && !won ? affected(n, preview) : [],
  );
  const gap = n > 4 ? "6px" : "8px";

  // The fewest presses that could ever solve this puzzle.
  const fewest = useMemo(() => solve(initial, n)?.length ?? null, [initial, n]);

  const stopAuto = () => {
    clearTimeout(timer.current);
    setPlaying(false);
    setPreview(null);
  };

  const newPuzzle = () => {
    stopAuto();
    setSolvedByAuto(null);
    setInitial(scramble(n));
    setPresses([]);
  };

  const restart = () => {
    stopAuto();
    setSolvedByAuto(null);
    setPresses([]);
  };

  // Work out the fewest presses from here, then play them one at a time:
  // show which squares the next press will flip, then press it.
  const autoSolve = () => {
    const solution = solve(board, n);
    if (!solution || solution.length === 0) return;
    setPlaying(true);
    setToGo(solution.length);
    let step = 0;
    const next = () => {
      if (step >= solution.length) {
        setPlaying(false);
        setPreview(null);
        setSolvedByAuto(solution.length);
        return;
      }
      const square = solution[step];
      setPreview(square);
      timer.current = setTimeout(() => {
        setPresses((p) => [...p, square]);
        step++;
        setToGo(solution.length - step);
        timer.current = setTimeout(next, 350);
      }, 450);
    };
    next();
  };

  return (
    <Box sx={{ px: { xs: 1, sm: 3 }, py: 2, textAlign: "center" }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          maxWidth: 460,
          mx: "auto",
          mb: 2,
        }}
      >
        <Box sx={{ textAlign: "left" }}>
          <Typography variant="h5" component="h1" fontWeight={700}>
            Flip
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {n}×{n} board
          </Typography>
        </Box>
        <Box>
          <Button onClick={() => setShowHelp(true)}>How to play</Button>
          <Button onClick={onChangeSize}>New game</Button>
        </Box>
      </Box>

      <Box
        sx={{ display: "flex", justifyContent: "center", gap: 4, mb: 2 }}
        aria-live="polite"
      >
        <Typography>
          Moves: <strong>{presses.length}</strong>
        </Typography>
        <Typography>
          Face up:{" "}
          <strong>
            {up} / {n * n}
          </strong>
        </Typography>
      </Box>

      <Box
        sx={{
          containerType: "inline-size",
          width: "100%",
          maxWidth: 460,
          mx: "auto",
        }}
      >
        <Box
          sx={{
            "--board": "100cqw",
            display: "grid",
            gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
            gap,
            width: "var(--board)",
            p: "10px",
            boxSizing: "border-box",
            bgcolor: "#141b1e",
            borderRadius: 4,
          }}
        >
          {board.map((isUp, i) => (
            <Box
              key={i}
              component="button"
              type="button"
              disabled={won || playing}
              aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, face ${
                isUp ? "up" : "down"
              }`}
              onClick={() => setPresses([...presses, i])}
              onMouseEnter={() => setPreview(i)}
              onMouseLeave={() => setPreview(null)}
              onFocus={() => setPreview(i)}
              onBlur={() => setPreview(null)}
              sx={{
                aspectRatio: "1 / 1",
                minWidth: 0,
                p: 0,
                border: "none",
                bgcolor: "transparent",
                borderRadius: 2,
                perspective: "600px",
                cursor: won ? "default" : "pointer",
                outline: previewed.has(i)
                  ? "2px solid #e8f3ec"
                  : "2px solid transparent",
                outlineOffset: "2px",
                "&:focus-visible": { outline: "2px solid #e8f3ec" },
                "&:disabled": { cursor: "default" },
              }}
            >
              <Box
                sx={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  transformStyle: "preserve-3d",
                  transition: "transform 0.3s",
                  transform: isUp ? "rotateY(0deg)" : "rotateY(180deg)",
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                  },
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    backfaceVisibility: "hidden",
                    borderRadius: 2,
                    bgcolor: MINT,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: `calc(var(--board) / ${n * 2.4})`,
                    lineHeight: 1,
                  }}
                >
                  🦘
                </Box>
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                    borderRadius: 2,
                    bgcolor: "#2c3a41",
                    border: "2px solid #34444b",
                    boxSizing: "border-box",
                  }}
                />
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ mt: 2.5, minHeight: 96 }} aria-live="polite">
        {won ? (
          <>
            <Typography
              variant="h5"
              fontWeight={700}
              sx={{ mb: 0.5, color: "primary.main" }}
            >
              {solvedByAuto !== null
                ? `Auto Solve finished it in ${solvedByAuto} ${solvedByAuto === 1 ? "move" : "moves"}.`
                : `All squares up in ${presses.length} ${presses.length === 1 ? "move" : "moves"}!`}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 1.5 }}>
              {solvedByAuto !== null
                ? "That's the fewest possible from where it started."
                : fewest !== null && presses.length === fewest
                  ? "That's the fewest possible."
                  : `The fewest possible was ${fewest}.`}
            </Typography>
            <Button variant="contained" onClick={newPuzzle}>
              Play again
            </Button>
            <Button sx={{ ml: 1 }} onClick={onChangeSize}>
              Change size
            </Button>
          </>
        ) : (
          <>
            {playing && (
              <Typography color="text.secondary" sx={{ mb: 1.5 }}>
                Auto Solve: {toGo} {toGo === 1 ? "move" : "moves"} to go
              </Typography>
            )}
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 1,
              }}
            >
              <Button
                variant="outlined"
                disabled={presses.length === 0 || playing}
                onClick={() => setPresses(presses.slice(0, -1))}
              >
                Undo
              </Button>
              <Button
                variant="outlined"
                disabled={presses.length === 0 && !playing}
                onClick={restart}
              >
                Restart
              </Button>
              <Button variant="outlined" onClick={newPuzzle}>
                New puzzle
              </Button>
              <Button
                variant={playing ? "outlined" : "contained"}
                onClick={playing ? stopAuto : autoSolve}
              >
                {playing ? "Stop" : "Auto Solve"}
              </Button>
            </Box>
          </>
        )}
      </Box>

      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </Box>
  );
}

export default function Flip() {
  // null shows the setup screen.
  const [size, setSize] = useState<number | null>(null);

  if (!size) return <Setup onStart={setSize} />;
  return <Match key={size} n={size} onChangeSize={() => setSize(null)} />;
}
