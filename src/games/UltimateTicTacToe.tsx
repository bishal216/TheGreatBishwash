import { useMemo, useState } from "react";
import { Box, Button, Typography } from "@mui/material";

type Player = "X" | "O";
type Cell = Player | null;
// A small board is open (null), won by a player, or drawn (full, no winner).
type BoardStatus = Player | "draw" | null;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const PLAYER_COLOR: Record<Player, string> = {
  X: "#1976d2",
  O: "#d32f2f",
};

const STATUS_COLOR: Record<Player, string> = {
  X: "#7fb8f0",
  O: "#f19a9a",
};

const emptyCells = (): Cell[][] =>
  Array.from({ length: 9 }, () => Array<Cell>(9).fill(null));

const lineWinner = (values: Cell[]): Player | null => {
  for (const [a, b, c] of LINES) {
    if (values[a] && values[a] === values[b] && values[a] === values[c]) {
      return values[a];
    }
  }
  return null;
};

const boardStatus = (cells: Cell[]): BoardStatus => {
  const winner = lineWinner(cells);
  if (winner) return winner;
  return cells.every(Boolean) ? "draw" : null;
};

export default function UltimateTicTacToe() {
  const [cells, setCells] = useState<Cell[][]>(emptyCells);
  const [turn, setTurn] = useState<Player>("X");
  // The small board the current player must play in, or null for any open board.
  const [forcedBoard, setForcedBoard] = useState<number | null>(null);

  const statuses = useMemo(() => cells.map(boardStatus), [cells]);

  const gameWinner = useMemo(
    () =>
      lineWinner(
        statuses.map((s): Cell => (s === "X" || s === "O" ? s : null)),
      ),
    [statuses],
  );
  const isDraw = !gameWinner && statuses.every((s) => s !== null);
  const gameOver = gameWinner !== null || isDraw;

  const isBoardPlayable = (board: number) =>
    !gameOver &&
    statuses[board] === null &&
    (forcedBoard === null || forcedBoard === board);

  const play = (board: number, cell: number) => {
    if (!isBoardPlayable(board) || cells[board][cell]) return;

    const next = cells.map((row) => [...row]);
    next[board][cell] = turn;

    setCells(next);
    setTurn(turn === "X" ? "O" : "X");
    // Sending the opponent to a decided board lets them play anywhere.
    setForcedBoard(boardStatus(next[cell]) === null ? cell : null);
  };

  const reset = () => {
    setCells(emptyCells());
    setTurn("X");
    setForcedBoard(null);
  };

  const statusText = gameWinner
    ? `${gameWinner} wins the game!`
    : isDraw
      ? "It's a draw!"
      : forcedBoard === null
        ? `${turn}'s turn — play in any highlighted board`
        : `${turn}'s turn — play in the highlighted board`;

  return (
    <Box sx={{ p: 2, textAlign: "center" }}>
      <Typography variant="h4" gutterBottom>
        Ultimate Tic-Tac-Toe
      </Typography>
      <Typography
        variant="subtitle1"
        gutterBottom
        sx={{
          fontWeight: "bold",
          color: gameOver ? "primary.main" : STATUS_COLOR[turn],
        }}
      >
        {statusText}
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 1,
          width: "min(92vw, 540px)",
          aspectRatio: "1 / 1",
          mx: "auto",
          mb: 3,
          p: 1,
          bgcolor: "#333",
          borderRadius: 2,
        }}
      >
        {cells.map((boardCells, board) => {
          const status = statuses[board];
          const playable = isBoardPlayable(board);
          return (
            <Box
              key={board}
              sx={{
                position: "relative",
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "2px",
                p: "2px",
                bgcolor: playable ? "#fff59d" : "#e0e0e0",
                borderRadius: 1,
                transition: "background-color 0.2s",
              }}
            >
              {boardCells.map((value, cell) => (
                <Box
                  key={cell}
                  component="button"
                  type="button"
                  onClick={() => play(board, cell)}
                  disabled={!playable || value !== null}
                  aria-label={`Board ${board + 1}, cell ${cell + 1}${value ? `, ${value}` : ""}`}
                  sx={{
                    aspectRatio: "1 / 1",
                    border: "none",
                    borderRadius: 0.5,
                    bgcolor: "#fff",
                    color: value ? PLAYER_COLOR[value] : "inherit",
                    fontWeight: "bold",
                    fontSize: "clamp(0.9rem, 4vw, 1.6rem)",
                    p: 0,
                    cursor: playable && !value ? "pointer" : "default",
                    "&:hover:not(:disabled)": { bgcolor: "#fffde7" },
                  }}
                >
                  {value}
                </Box>
              ))}

              {status && (
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "rgba(255,255,255,0.85)",
                    borderRadius: 1,
                    fontWeight: "bold",
                    fontSize:
                      status === "draw"
                        ? "1.2rem"
                        : "clamp(2.5rem, 12vw, 4.5rem)",
                    color: status === "draw" ? "#757575" : PLAYER_COLOR[status],
                    userSelect: "none",
                  }}
                >
                  {status === "draw" ? "Draw" : status}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>

      <Button variant="contained" onClick={reset}>
        {gameOver ? "Play Again" : "Reset"}
      </Button>
    </Box>
  );
}
