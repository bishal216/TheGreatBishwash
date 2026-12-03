import { Box } from "@mui/material";
import {
  type BoardStatus,
  type Game,
  type Outcome,
  playableBoards,
  POSITION_NAMES,
} from "./engine";
import { PLAYER_COLOR } from "./colors";

type Props = {
  game: Game;
  statuses: BoardStatus[];
  outcome: Outcome;
  // True while it is not the player's turn (e.g. the computer is moving).
  locked?: boolean;
  onPlay: (board: number, cell: number) => void;
};

export default function BigBoard({
  game,
  statuses,
  outcome,
  locked = false,
  onPlay,
}: Props) {
  const playable = playableBoards(game, statuses, outcome.over || locked);

  return (
    // Size from the available width (not the viewport) so the board stays
    // centred whatever padding the page wraps it in.
    <Box
      sx={{
        containerType: "inline-size",
        width: "100%",
        maxWidth: 560,
        mx: "auto",
      }}
    >
      <Box
        sx={{
          "--board": "100cqw",
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "8px",
          width: "var(--board)",
          aspectRatio: "1 / 1",
          p: "8px",
          boxSizing: "border-box",
          bgcolor: "#141b1e",
          borderRadius: 4,
        }}
      >
        {game.cells.map((boardCells, board) => {
          const status = statuses[board];
          const active = playable[board];
          const inWinningLine = outcome.line?.includes(board) ?? false;
          const dimmed = outcome.over && !inWinningLine;

          return (
            <Box
              key={board}
              sx={{
                position: "relative",
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: "3px",
                p: "5px",
                borderRadius: 2.5,
                bgcolor: active ? "rgba(161,209,177,0.12)" : "background.paper",
                border: "2px solid",
                borderColor:
                  active || inWinningLine ? "primary.main" : "transparent",
                boxShadow: active
                  ? "0 0 14px rgba(161,209,177,0.35)"
                  : inWinningLine
                    ? "0 0 18px rgba(161,209,177,0.5)"
                    : "none",
                opacity: dimmed ? 0.35 : 1,
                transition: "opacity 0.3s, box-shadow 0.2s, border-color 0.2s",
              }}
            >
              {boardCells.map((value, cell) => {
                const isLast =
                  game.last?.board === board && game.last?.cell === cell;
                const clickable = active && !value;
                return (
                  <Box
                    key={cell}
                    component="button"
                    type="button"
                    disabled={!clickable}
                    onClick={() => onPlay(board, cell)}
                    aria-label={`${POSITION_NAMES[board]} board, ${POSITION_NAMES[cell]} cell${
                      value ? `, ${value}` : ""
                    }`}
                    sx={{
                      aspectRatio: "1 / 1",
                      minWidth: 0,
                      overflow: "hidden",
                      p: 0,
                      border: "none",
                      borderRadius: 1,
                      bgcolor: "background.default",
                      color: value ? PLAYER_COLOR[value] : "transparent",
                      font: "inherit",
                      fontWeight: 700,
                      fontSize: "calc(var(--board) / 20)",
                      lineHeight: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: clickable ? "pointer" : "default",
                      boxShadow: isLast
                        ? "inset 0 0 0 2px rgba(232,243,236,0.85)"
                        : "none",
                      // A faint preview of your mark on the square you're over.
                      "&:hover:not(:disabled)::after, &:focus-visible:not(:disabled)::after":
                        {
                          content: `"${game.turn}"`,
                          color: PLAYER_COLOR[game.turn],
                          opacity: 0.4,
                        },
                      "&:hover:not(:disabled), &:focus-visible": {
                        bgcolor: "#2c3a41",
                        outline: "none",
                      },
                      "&:disabled": { cursor: "default" },
                    }}
                  >
                    {value}
                  </Box>
                );
              })}

              {status && (
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 2,
                    bgcolor: "rgba(20,27,30,0.86)",
                    fontWeight: 700,
                    fontSize:
                      status === "draw"
                        ? "calc(var(--board) / 16)"
                        : "calc(var(--board) / 5)",
                    color:
                      status === "draw"
                        ? "text.secondary"
                        : PLAYER_COLOR[status],
                    userSelect: "none",
                    pointerEvents: "none",
                  }}
                >
                  {status === "draw" ? "Draw" : status}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
