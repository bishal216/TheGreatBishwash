import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";
import puzzleImg from "@/assets/bgBishwash2.jpg";
import HowToPlay from "./puzzle/HowToPlay";
import ModeThumb from "./puzzle/ModeThumb";
import PuzzleBoard from "./puzzle/PuzzleBoard";
import {
  BLANK,
  MODES,
  MODE_INFO,
  type Mode,
  isMode,
  isSolved,
  rotateBlock,
  shiftLine,
  shuffled,
  slideMove,
} from "./puzzle/engine";

function Setup({
  initial,
  onStart,
}: {
  initial: Mode;
  onStart: (mode: Mode) => void;
}) {
  const [choice, setChoice] = useState<Mode>(initial);
  const [showHelp, setShowHelp] = useState(false);

  return (
    <Box sx={{ p: 3, maxWidth: 640, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Picture Puzzle
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Put Bishwash back together. Pick how the picture gets scrambled.
      </Typography>

      <Typography variant="subtitle1" gutterBottom>
        Which mode?
      </Typography>
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 4,
        }}
      >
        {MODES.map((m) => (
          <Box
            key={m}
            component="button"
            type="button"
            aria-pressed={choice === m}
            onClick={() => setChoice(m)}
            sx={{
              width: 180,
              p: 1.5,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-start",
              borderRadius: 2,
              font: "inherit",
              textAlign: "center",
              cursor: "pointer",
              color: "text.primary",
              bgcolor: choice === m ? "background.paper" : "transparent",
              border: "2px solid",
              borderColor: choice === m ? "primary.main" : "divider",
              "&:hover": { borderColor: "primary.main" },
            }}
          >
            <Box sx={{ width: 72, mx: "auto", mb: 1 }}>
              <ModeThumb mode={m} />
            </Box>
            <Typography fontWeight={600}>{MODE_INFO[m].label}</Typography>
            <Typography variant="body2" color="text.secondary">
              {MODE_INFO[m].hint}
            </Typography>
          </Box>
        ))}
      </Box>

      <Button variant="contained" size="large" onClick={() => onStart(choice)}>
        Start game
      </Button>
      <Button sx={{ ml: 1 }} size="large" onClick={() => setShowHelp(true)}>
        How to play
      </Button>
      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </Box>
  );
}

function Puzzle({
  mode,
  onChangeMode,
}: {
  mode: Mode;
  onChangeMode: () => void;
}) {
  const [tiles, setTiles] = useState(() => shuffled(mode));
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [autoState, setAutoState] = useState<"idle" | "thinking" | "playing">(
    "idle",
  );
  const [autoError, setAutoError] = useState("");
  // Set only when Auto Solve plays all the way through to a solved board.
  const [solvedByAuto, setSolvedByAuto] = useState<number | null>(null);
  const won = isSolved(tiles);
  const busy = autoState !== "idle";
  const worker = useRef<Worker>(undefined);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const stopAuto = () => {
    worker.current?.terminate();
    worker.current = undefined;
    clearInterval(timer.current);
    setAutoState("idle");
  };

  useEffect(
    () => () => {
      worker.current?.terminate();
      clearInterval(timer.current);
    },
    [],
  );

  const play = (next: number[] | null) => {
    if (!next || won) return;
    setTiles(next);
    setMoves((m) => m + 1);
  };

  const reset = () => {
    stopAuto();
    setAutoError("");
    setSolvedByAuto(null);
    setTiles(shuffled(mode));
    setMoves(0);
  };

  // The search runs in a worker, then the solution is played back step by
  // step. The solver treats the gap as 0; the board treats it as 16.
  const autoSolve = () => {
    setAutoError("");
    setAutoState("thinking");
    const searcher = new Worker(
      new URL("./AI/solver.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.current = searcher;

    searcher.onmessage = (event: MessageEvent<number[][] | null>) => {
      searcher.terminate();
      worker.current = undefined;
      const solution = event.data;
      if (!solution) {
        setAutoState("idle");
        setAutoError("Couldn't find a solution for this board.");
        return;
      }
      setAutoState("playing");
      let step = 1;
      timer.current = setInterval(() => {
        setTiles(solution[step].map((t) => (t === 0 ? BLANK : t)));
        step++;
        if (step >= solution.length) {
          clearInterval(timer.current);
          setSolvedByAuto(solution.length - 1);
          setAutoState("idle");
        }
      }, 250);
    };
    searcher.onerror = () => {
      searcher.terminate();
      worker.current = undefined;
      setAutoState("idle");
      setAutoError("Auto Solve couldn't start.");
    };
    searcher.postMessage(tiles.map((t) => (t === BLANK ? 0 : t)));
  };

  return (
    <Box sx={{ p: { xs: 1, sm: 3 }, textAlign: "center" }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          maxWidth: 560,
          mx: "auto",
          mb: 1,
        }}
      >
        <Typography variant="h5" component="h1" fontWeight={700}>
          Picture Puzzle: {MODE_INFO[mode].label}
        </Typography>
        <Box>
          <Button onClick={() => setShowHelp(true)}>How to play</Button>
          <Button onClick={onChangeMode}>New game</Button>
        </Box>
      </Box>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {MODE_INFO[mode].hint}
      </Typography>

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          mb: 2,
        }}
      >
        <Box
          component="img"
          src={puzzleImg}
          alt="The finished picture"
          sx={{
            width: 48,
            height: 48,
            objectFit: "cover",
            borderRadius: 1,
            border: "1px solid",
            borderColor: "divider",
          }}
        />
        <Typography variant="subtitle1" aria-live="polite">
          Moves: {moves}
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => setShowNumbers((s) => !s)}
        >
          {showNumbers ? "Hide numbers" : "Show numbers"}
        </Button>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
        <PuzzleBoard
          tiles={tiles}
          mode={mode}
          showNumbers={showNumbers}
          disabled={won || busy}
          onSlide={(i) => play(slideMove(tiles, i))}
          onShift={(axis, i, step) => play(shiftLine(tiles, axis, i, step))}
          onRotate={(row, col) => play(rotateBlock(tiles, row, col))}
        />
      </Box>

      {won && (
        <Typography
          variant="h6"
          sx={{ mb: 2, color: "primary.main" }}
          aria-live="polite"
        >
          {solvedByAuto !== null
            ? `Auto Solve finished it in ${solvedByAuto} moves.`
            : `You solved it in ${moves} ${moves === 1 ? "move" : "moves"}!`}
        </Typography>
      )}
      {(busy || autoError) && (
        <Typography
          sx={{ mb: 2 }}
          color={autoError ? "error" : "text.secondary"}
          aria-live="polite"
        >
          {autoError || (autoState === "thinking" ? "Thinking…" : "Solving…")}
        </Typography>
      )}

      <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
        <Button variant="contained" onClick={reset}>
          {won ? "Play again" : "Reset"}
        </Button>
        {won && <Button onClick={onChangeMode}>Change mode</Button>}
        {mode === "slide" && !won && (
          <Button
            variant={busy ? "outlined" : "contained"}
            onClick={busy ? stopAuto : autoSolve}
          >
            {busy ? "Stop" : "Auto Solve"}
          </Button>
        )}
      </Box>

      <HowToPlay
        open={showHelp}
        onClose={() => setShowHelp(false)}
        mode={mode}
      />
    </Box>
  );
}

// Pick a mode first, like n-ordle picks a board count. A link such as
// ?mode=shift skips the picker, which keeps the old puzzle URLs working.
export default function PicturePuzzle() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("mode");
  const [mode, setMode] = useState<Mode | null>(
    isMode(requested) ? requested : null,
  );

  if (!mode) {
    return (
      <Setup
        initial="slide"
        onStart={(chosen) => {
          setMode(chosen);
          setParams({ mode: chosen }, { replace: true });
        }}
      />
    );
  }

  return (
    <Puzzle
      key={mode}
      mode={mode}
      onChangeMode={() => {
        setMode(null);
        setParams({}, { replace: true });
      }}
    />
  );
}
