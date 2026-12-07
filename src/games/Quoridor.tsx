import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import {
  SIZE,
  WALL_GRID,
  WALLS_PER_PLAYER,
  applyMove,
  chooseMove,
  createGame,
  goalRow,
  pawnMoves,
  wallStatus,
  type GameState,
  type PlayerId,
  type Wall,
  type WallStatus,
} from "./quoridor/engine";

// Board geometry (SVG user units): 40px cells with 10px gaps for walls.
const CELL = 40;
const GAP = 10;
const STEP = CELL + GAP;
const BOARD = SIZE * CELL + (SIZE - 1) * GAP;

const COLORS = ["#2563eb", "#ea580c"] as const;
const WALL_COLOR = "#78350f";

type Mode = "move" | "h" | "v";
type Opponent = "human" | "computer";

const WALL_MESSAGES: Record<WallStatus, string> = {
  ok: "",
  "no-walls": "You're out of walls.",
  overlap: "Walls can't overlap or cross each other.",
  "blocks-path": "You can't completely block a player's path to their goal.",
};

export default function Quoridor() {
  const [game, setGame] = useState<GameState>(createGame);
  const [mode, setMode] = useState<Mode>("move");
  const [opponent, setOpponent] = useState<Opponent>("computer");
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const [message, setMessage] = useState("");

  const vsComputer = opponent === "computer";
  const humanTurn = !vsComputer || game.turn === 0;
  const canAct = game.winner === null && humanTurn;

  const names: [string, string] = [
    vsComputer ? "You" : "Player 1",
    vsComputer ? "Computer" : "Player 2",
  ];

  const legalMoves = useMemo(
    () => (canAct ? pawnMoves(game, game.turn) : []),
    [game, canAct],
  );

  // Let the computer reply after a short pause.
  useEffect(() => {
    if (!vsComputer || game.turn !== 1 || game.winner !== null) return;
    const id = setTimeout(() => {
      setGame((g) => {
        if (g.turn !== 1 || g.winner !== null) return g;
        const m = chooseMove(g);
        return m ? applyMove(g, m) : g;
      });
    }, 450);
    return () => clearTimeout(id);
  }, [game, vsComputer]);

  const reset = (nextOpponent: Opponent = opponent) => {
    setGame(createGame());
    setMode("move");
    setHover(null);
    setMessage("");
    setOpponent(nextOpponent);
  };

  const handleCell = (r: number, c: number) => {
    if (!canAct || mode !== "move") return;
    if (!legalMoves.some((m) => m.r === r && m.c === c)) return;
    setGame(applyMove(game, { type: "move", to: { r, c } }));
    setMessage("");
  };

  const handleWall = (r: number, c: number) => {
    if (!canAct || mode === "move") return;
    const wall: Wall = { r, c, o: mode };
    const status = wallStatus(game, wall);
    if (status !== "ok") {
      setMessage(WALL_MESSAGES[status]);
      return;
    }
    setGame(applyMove(game, { type: "wall", wall }));
    setMode("move");
    setHover(null);
    setMessage("");
  };

  const preview: { wall: Wall; ok: boolean } | null =
    canAct && mode !== "move" && hover
      ? {
          wall: { r: hover.r, c: hover.c, o: mode },
          ok: wallStatus(game, { r: hover.r, c: hover.c, o: mode }) === "ok",
        }
      : null;

  const wallRect = (w: Wall) =>
    w.o === "h"
      ? {
          x: w.c * STEP,
          y: w.r * STEP + CELL,
          width: CELL * 2 + GAP,
          height: GAP,
        }
      : {
          x: w.c * STEP + CELL,
          y: w.r * STEP,
          width: GAP,
          height: CELL * 2 + GAP,
        };

  const placedWalls: Wall[] = [];
  for (let r = 0; r < WALL_GRID; r++) {
    for (let c = 0; c < WALL_GRID; c++) {
      if (game.hWalls[r][c]) placedWalls.push({ r, c, o: "h" });
      if (game.vWalls[r][c]) placedWalls.push({ r, c, o: "v" });
    }
  }

  const status = (() => {
    if (game.winner !== null) {
      return game.winner === 0 && vsComputer
        ? "You win!"
        : `${names[game.winner]} wins!`;
    }
    if (vsComputer && game.turn === 1) return "Computer is thinking…";
    return vsComputer ? "Your turn" : `${names[game.turn]}'s turn`;
  })();

  const playerLabel = (p: PlayerId) => (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        fontWeight: game.turn === p && game.winner === null ? 700 : 400,
      }}
    >
      <Box
        sx={{ width: 14, height: 14, borderRadius: "50%", bgcolor: COLORS[p] }}
      />
      <Typography component="span">
        {names[p]}: {game.wallsLeft[p]}/{WALLS_PER_PLAYER} walls
      </Typography>
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 1, sm: 4 }, textAlign: "center" }}>
      <Typography variant="h4" gutterBottom>
        Quoridor
      </Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        Race to the opposite edge. Each turn, step your pawn or place a wall to
        slow your opponent, but you can never seal off their path completely.
      </Typography>

      <Box
        sx={{
          mb: 2,
          display: "flex",
          gap: 2,
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={opponent}
          onChange={(_, v: Opponent | null) => v && reset(v)}
        >
          <ToggleButton value="computer">vs Computer</ToggleButton>
          <ToggleButton value="human">2 Players</ToggleButton>
        </ToggleButtonGroup>
        <Button variant="outlined" size="small" onClick={() => reset()}>
          New Game
        </Button>
      </Box>

      <Typography
        variant="h6"
        sx={{ color: game.winner === null ? undefined : "success.main" }}
      >
        {status}
      </Typography>

      <Box
        sx={{
          display: "flex",
          gap: 3,
          justifyContent: "center",
          flexWrap: "wrap",
          my: 1,
        }}
      >
        {playerLabel(0)}
        {playerLabel(1)}
      </Box>

      <ToggleButtonGroup
        size="small"
        exclusive
        value={mode}
        disabled={!canAct}
        onChange={(_, v: Mode | null) => {
          if (v) {
            setMode(v);
            setMessage("");
          }
        }}
        sx={{ my: 1 }}
      >
        <ToggleButton value="move">Move pawn</ToggleButton>
        <ToggleButton value="h">Wall ―</ToggleButton>
        <ToggleButton value="v">Wall │</ToggleButton>
      </ToggleButtonGroup>

      <Typography variant="body2" sx={{ minHeight: 24, color: "error.main" }}>
        {message}
      </Typography>

      <Box sx={{ width: "100%", maxWidth: 480, mx: "auto", mt: 1 }}>
        <svg
          viewBox={`-10 -10 ${BOARD + 20} ${BOARD + 20}`}
          style={{ width: "100%", height: "auto", touchAction: "manipulation" }}
          role="img"
          aria-label="Quoridor board"
          onMouseLeave={() => setHover(null)}
        >
          <rect
            x={-10}
            y={-10}
            width={BOARD + 20}
            height={BOARD + 20}
            rx={8}
            fill="#e7d3b0"
          />

          {/* Cells */}
          {Array.from({ length: SIZE * SIZE }, (_, i) => {
            const r = Math.floor(i / SIZE);
            const c = i % SIZE;
            const goalFor0 = r === goalRow(0);
            const goalFor1 = r === goalRow(1);
            const isLegal = legalMoves.some((m) => m.r === r && m.c === c);
            return (
              <rect
                key={i}
                x={c * STEP}
                y={r * STEP}
                width={CELL}
                height={CELL}
                rx={4}
                fill={goalFor0 ? "#bfdbfe" : goalFor1 ? "#fed7aa" : "#fbf3e2"}
                stroke={isLegal && mode === "move" ? "#16a34a" : "none"}
                strokeWidth={3}
                style={{
                  cursor: isLegal && mode === "move" ? "pointer" : "default",
                }}
                onClick={() => handleCell(r, c)}
              />
            );
          })}

          {/* Legal move hints */}
          {mode === "move" &&
            legalMoves.map((m) => (
              <circle
                key={`hint-${m.r}-${m.c}`}
                cx={m.c * STEP + CELL / 2}
                cy={m.r * STEP + CELL / 2}
                r={6}
                fill="#16a34a"
                opacity={0.6}
                pointerEvents="none"
              />
            ))}

          {/* Placed walls */}
          {placedWalls.map((w) => (
            <rect
              key={`${w.o}-${w.r}-${w.c}`}
              {...wallRect(w)}
              rx={3}
              fill={WALL_COLOR}
              pointerEvents="none"
            />
          ))}

          {/* Wall preview */}
          {preview && (
            <rect
              {...wallRect(preview.wall)}
              rx={3}
              fill={preview.ok ? "#16a34a" : "#dc2626"}
              opacity={0.6}
              pointerEvents="none"
            />
          )}

          {/* Pawns */}
          {([0, 1] as const).map((p) => (
            <g
              key={p}
              pointerEvents="none"
              style={{
                transform: `translate(${game.pawns[p].c * STEP + CELL / 2}px, ${game.pawns[p].r * STEP + CELL / 2}px)`,
                transition: "transform 0.25s ease",
              }}
            >
              <circle r={15} fill={COLORS[p]} stroke="#fff" strokeWidth={2} />
            </g>
          ))}

          {/* Wall hit areas, one per intersection, only active in wall mode */}
          {mode !== "move" &&
            canAct &&
            Array.from({ length: WALL_GRID * WALL_GRID }, (_, i) => {
              const r = Math.floor(i / WALL_GRID);
              const c = i % WALL_GRID;
              return (
                <rect
                  key={`slot-${i}`}
                  x={c * STEP + CELL - 15}
                  y={r * STEP + CELL - 15}
                  width={CELL}
                  height={CELL}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHover({ r, c })}
                  onClick={() => {
                    setHover({ r, c });
                    handleWall(r, c);
                  }}
                />
              );
            })}
        </svg>
      </Box>
    </Box>
  );
}
