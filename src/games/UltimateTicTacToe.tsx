import { useEffect, useState, type ReactNode } from "react";
import { Box, Button, Typography } from "@mui/material";
import BigBoard from "./ultimate/BigBoard";
import HowToPlay from "./ultimate/HowToPlay";
import { LEVELS, LEVEL_INFO, type Level, chooseMove } from "./ultimate/ai";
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
// Against the computer you are always X; who moves first is the choice.
const HUMAN: Player = "X";
// Even an instant move waits a moment so it doesn't feel like a glitch.
const MIN_THINK_MS = 450;

type Config = { computer: Level | null; first: Player };

function Choice({
  selected,
  onClick,
  children,
  sx,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  sx?: object;
  label?: string;
}) {
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      sx={{
        font: "inherit",
        cursor: "pointer",
        borderRadius: 2,
        color: "text.primary",
        bgcolor: selected ? "background.paper" : "transparent",
        border: "2px solid",
        borderColor: selected ? "primary.main" : "divider",
        "&:hover": { borderColor: "primary.main" },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

function Setup({ onStart }: { onStart: (config: Config) => void }) {
  const [vsComputer, setVsComputer] = useState(false);
  const [level, setLevel] = useState<Level>("medium");
  const [first, setFirst] = useState<Player>("X");
  const [showHelp, setShowHelp] = useState(false);

  return (
    <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
      <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
        Ultimate Tic-Tac-Toe
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Nine small boards, one big board. Where you play sends your opponent.
      </Typography>

      <Typography variant="subtitle1" gutterBottom>
        Play against
      </Typography>
      <Box sx={{ display: "flex", justifyContent: "center", gap: 1.5, mb: 3 }}>
        <Choice
          selected={!vsComputer}
          onClick={() => setVsComputer(false)}
          sx={{ px: 3, py: 1.5, minWidth: 140 }}
        >
          <Typography fontWeight={600}>A friend</Typography>
          <Typography variant="body2" color="text.secondary">
            Same screen
          </Typography>
        </Choice>
        <Choice
          selected={vsComputer}
          onClick={() => setVsComputer(true)}
          sx={{ px: 3, py: 1.5, minWidth: 140 }}
        >
          <Typography fontWeight={600}>The computer</Typography>
          <Typography variant="body2" color="text.secondary">
            Three levels
          </Typography>
        </Choice>
      </Box>

      {vsComputer && (
        <>
          <Typography variant="subtitle1" gutterBottom>
            Difficulty
          </Typography>
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 3,
            }}
          >
            {LEVELS.map((l) => (
              <Choice
                key={l}
                selected={level === l}
                onClick={() => setLevel(l)}
                sx={{
                  width: 160,
                  p: 1.5,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <Typography fontWeight={600}>{LEVEL_INFO[l].label}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {LEVEL_INFO[l].hint}
                </Typography>
              </Choice>
            ))}
          </Box>
        </>
      )}

      <Typography variant="subtitle1" gutterBottom>
        Who goes first?
      </Typography>
      <Box
        sx={{ display: "flex", justifyContent: "center", gap: 1.5, mb: 1.5 }}
      >
        {vsComputer
          ? (
              [
                ["You", HUMAN],
                ["Computer", other(HUMAN)],
              ] as [string, Player][]
            ).map(([name, mark]) => (
              <Choice
                key={name}
                selected={first === mark}
                onClick={() => setFirst(mark)}
                sx={{ px: 3, py: 1.5, minWidth: 140 }}
              >
                <Typography fontWeight={600}>{name}</Typography>
                <Typography
                  variant="body2"
                  sx={{ color: PLAYER_COLOR[mark], fontWeight: 700 }}
                >
                  plays {mark}
                </Typography>
              </Choice>
            ))
          : PLAYERS.map((p) => (
              <Choice
                key={p}
                selected={first === p}
                onClick={() => setFirst(p)}
                label={`${p} goes first`}
                sx={{
                  width: 72,
                  height: 72,
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: PLAYER_COLOR[p],
                  borderColor: first === p ? PLAYER_COLOR[p] : "divider",
                  "&:hover": { borderColor: PLAYER_COLOR[p] },
                }}
              >
                {p}
              </Choice>
            ))}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        The player who moves first has a small edge.
      </Typography>

      <Button
        variant="contained"
        size="large"
        onClick={() => onStart({ computer: vsComputer ? level : null, first })}
      >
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
  name,
}: {
  player: Player;
  active: boolean;
  won: number;
  name?: string;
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
      <Box sx={{ textAlign: "left" }}>
        {name && (
          <Typography variant="body2" fontWeight={600} sx={{ lineHeight: 1.2 }}>
            {name}
          </Typography>
        )}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ lineHeight: 1.2 }}
        >
          {won} {won === 1 ? "board" : "boards"}
        </Typography>
      </Box>
    </Box>
  );
}

function Match({
  config,
  onNewGame,
  onRematch,
}: {
  config: Config;
  onNewGame: () => void;
  onRematch: () => void;
}) {
  const { computer, first } = config;
  const [history, setHistory] = useState([newGame(first)]);
  const [showHelp, setShowHelp] = useState(false);

  const game = history[history.length - 1];
  const statuses = statusesOf(game.cells);
  const outcome = outcomeOf(statuses);
  const computerTurn =
    computer !== null && !outcome.over && game.turn !== HUMAN;

  // The computer thinks in a worker so the page stays responsive, then plays
  // after a short pause. Leaving (undo, new game) cancels it.
  useEffect(() => {
    if (!computerTurn || !computer) return;
    const started = performance.now();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const worker = new Worker(
      new URL("./ultimate/ai.worker.ts", import.meta.url),
      { type: "module" },
    );
    const playMove = (move: { board: number; cell: number }) => {
      worker.terminate();
      timer = setTimeout(
        () => {
          if (cancelled) return;
          setHistory((h) => {
            const next = play(h[h.length - 1], move.board, move.cell);
            return next ? [...h, next] : h;
          });
        },
        Math.max(0, MIN_THINK_MS - (performance.now() - started)),
      );
    };
    worker.onmessage = (e: MessageEvent<{ board: number; cell: number }>) =>
      playMove(e.data);
    // If the worker can't start, play an easy move rather than stall.
    worker.onerror = () => playMove(chooseMove(game, "easy"));
    worker.postMessage({ game, level: computer });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      worker.terminate();
    };
  }, [computerTurn, computer, game]);

  const handlePlay = (board: number, cell: number) => {
    if (computerTurn) return;
    const next = play(game, board, cell);
    if (next) setHistory([...history, next]);
  };

  // Against the computer, undo goes back to your previous turn (taking back
  // the computer's reply as well). With a friend it takes back one move.
  let undoTo = -1;
  if (computer) {
    for (let i = history.length - 1; i >= 1; i--) {
      if (history[i - 1].turn === HUMAN) {
        undoTo = i;
        break;
      }
    }
  } else if (history.length > 1) {
    undoTo = history.length - 1;
  }

  const hint = outcome.over
    ? ""
    : computerTurn
      ? "Computer is thinking…"
      : computer
        ? game.forced === null
          ? "Your move: play in any glowing board."
          : `Your move: play in the ${POSITION_NAMES[game.forced]} board.`
        : game.forced === null
          ? `${game.turn}, play in any glowing board.`
          : `${game.turn}, play in the ${POSITION_NAMES[game.forced]} board.`;

  const resultText = outcome.winner
    ? computer
      ? outcome.winner === HUMAN
        ? "You win!"
        : "Computer wins."
      : `${outcome.winner} wins!`
    : "It's a draw.";

  const nameOf = (p: Player) =>
    computer ? (p === HUMAN ? "You" : "Computer") : undefined;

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
        <Box sx={{ textAlign: "left" }}>
          <Typography variant="h5" component="h1" fontWeight={700}>
            Ultimate Tic-Tac-Toe
          </Typography>
          {computer && (
            <Typography variant="body2" color="text.secondary">
              vs Computer ({LEVEL_INFO[computer].label})
            </Typography>
          )}
        </Box>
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
            name={nameOf(p)}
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
        locked={computerTurn}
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
              {resultText}
            </Typography>
            <Button variant="contained" onClick={onRematch}>
              Play again
            </Button>
            <Button sx={{ ml: 1 }} onClick={onNewGame}>
              Change settings
            </Button>
          </>
        ) : (
          <Button
            variant="outlined"
            disabled={undoTo < 1}
            onClick={() => setHistory(history.slice(0, undoTo))}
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
  const [config, setConfig] = useState<Config | null>(null);
  const [round, setRound] = useState(0);

  if (!config) {
    return <Setup onStart={setConfig} />;
  }

  return (
    <Match
      key={round}
      config={config}
      onNewGame={() => setConfig(null)}
      onRematch={() => {
        setConfig({ ...config, first: other(config.first) });
        setRound((r) => r + 1);
      }}
    />
  );
}
