import { useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import BigBoard from "./ultimate/BigBoard";
import HowToPlay from "./ultimate/HowToPlay";
import { PLAYER_COLOR } from "./ultimate/colors";
import {
  type Player,
  POSITION_NAMES,
  countWon,
  newGame,
  other,
  outcomeOf,
  play,
  statusesOf,
} from "./ultimate/engine";

const PLAYERS: Player[] = ["X", "O"];

function Setup({ onStart }: { onStart: (first: Player) => void }) {
  const [first, setFirst] = useState<Player>("X");
  const [showHelp, setShowHelp] = useState(false);

  return (
    <Box sx={{ p: 3, maxWidth: 520, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Ultimate Tic-Tac-Toe
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Nine small boards, one big board. Where you play sends your opponent.
        Two players, one screen.
      </Typography>

      <Typography variant="subtitle1" gutterBottom>
        Who goes first?
      </Typography>
      <Box
        sx={{ display: "flex", justifyContent: "center", gap: 1.5, mb: 1.5 }}
      >
        {PLAYERS.map((p) => (
          <Box
            key={p}
            component="button"
            type="button"
            aria-pressed={first === p}
            aria-label={`${p} goes first`}
            onClick={() => setFirst(p)}
            sx={{
              width: 72,
              height: 72,
              borderRadius: 2,
              font: "inherit",
              fontSize: "2rem",
              fontWeight: 700,
              cursor: "pointer",
              color: PLAYER_COLOR[p],
              bgcolor: first === p ? "background.paper" : "transparent",
              border: "2px solid",
              borderColor: first === p ? PLAYER_COLOR[p] : "divider",
              "&:hover": { borderColor: PLAYER_COLOR[p] },
            }}
          >
            {p}
          </Box>
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        The player who moves first has a small edge.
      </Typography>

      <Button variant="contained" size="large" onClick={() => onStart(first)}>
        Start game
      </Button>
      <Button sx={{ ml: 1 }} size="large" onClick={() => setShowHelp(true)}>
        How to play
      </Button>
      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </Box>
  );
}

function PlayerChip({
  player,
  active,
  won,
}: {
  player: Player;
  active: boolean;
  won: number;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1,
        minWidth: 112,
        justifyContent: "center",
        borderRadius: 3,
        border: "2px solid",
        borderColor: active ? PLAYER_COLOR[player] : "divider",
        bgcolor: active ? "background.paper" : "transparent",
        boxShadow: active ? `0 0 14px ${PLAYER_COLOR[player]}55` : "none",
        opacity: active ? 1 : 0.7,
        transition: "all 0.2s",
      }}
    >
      <Typography
        component="span"
        sx={{
          fontSize: "1.6rem",
          fontWeight: 700,
          color: PLAYER_COLOR[player],
        }}
      >
        {player}
      </Typography>
      <Typography component="span" variant="body2" color="text.secondary">
        {won} {won === 1 ? "board" : "boards"}
      </Typography>
    </Box>
  );
}

function Match({
  first,
  onNewGame,
  onRematch,
}: {
  first: Player;
  onNewGame: () => void;
  onRematch: () => void;
}) {
  const [history, setHistory] = useState([newGame(first)]);
  const [showHelp, setShowHelp] = useState(false);

  const game = history[history.length - 1];
  const statuses = statusesOf(game.cells);
  const outcome = outcomeOf(statuses);

  const handlePlay = (board: number, cell: number) => {
    const next = play(game, board, cell);
    if (next) setHistory([...history, next]);
  };

  const hint = outcome.over
    ? ""
    : game.forced === null
      ? `${game.turn}, play in any glowing board.`
      : `${game.turn}, play in the ${POSITION_NAMES[game.forced]} board.`;

  return (
    <Box sx={{ px: { xs: 1, sm: 3 }, py: 2, textAlign: "center" }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          maxWidth: 560,
          mx: "auto",
          mb: 2,
        }}
      >
        <Typography variant="h5" component="h1" fontWeight={700}>
          Ultimate Tic-Tac-Toe
        </Typography>
        <Box>
          <Button onClick={() => setShowHelp(true)}>How to play</Button>
          <Button onClick={onNewGame}>New game</Button>
        </Box>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center", gap: 2, mb: 1.5 }}>
        {PLAYERS.map((p) => (
          <PlayerChip
            key={p}
            player={p}
            active={!outcome.over && game.turn === p}
            won={countWon(statuses, p)}
          />
        ))}
      </Box>

      <Typography
        sx={{ minHeight: 28, mb: 1.5 }}
        color="text.secondary"
        aria-live="polite"
      >
        {hint}
      </Typography>

      <BigBoard
        game={game}
        statuses={statuses}
        outcome={outcome}
        onPlay={handlePlay}
      />

      <Box sx={{ mt: 2.5, minHeight: 88 }} aria-live="polite">
        {outcome.over ? (
          <>
            <Typography
              variant="h5"
              fontWeight={700}
              sx={{
                mb: 1.5,
                color: outcome.winner
                  ? PLAYER_COLOR[outcome.winner]
                  : "text.primary",
              }}
            >
              {outcome.winner ? `${outcome.winner} wins!` : "It's a draw."}
            </Typography>
            <Button variant="contained" onClick={onRematch}>
              Play again
            </Button>
            <Button sx={{ ml: 1 }} onClick={onNewGame}>
              Change first player
            </Button>
          </>
        ) : (
          <Button
            variant="outlined"
            disabled={history.length === 1}
            onClick={() => setHistory(history.slice(0, -1))}
          >
            Undo
          </Button>
        )}
      </Box>

      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </Box>
  );
}

export default function UltimateTicTacToe() {
  // null shows the setup screen. A rematch hands the first move to the other
  // player, since moving first is an advantage.
  const [first, setFirst] = useState<Player | null>(null);
  const [round, setRound] = useState(0);

  if (!first) {
    return <Setup onStart={(p) => setFirst(p)} />;
  }

  return (
    <Match
      key={round}
      first={first}
      onNewGame={() => setFirst(null)}
      onRematch={() => {
        setFirst(other(first));
        setRound((r) => r + 1);
      }}
    />
  );
}
