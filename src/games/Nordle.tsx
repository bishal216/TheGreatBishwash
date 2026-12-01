import { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { motion, useReducedMotion } from "framer-motion";
import validWordsRaw from "./nordle/valid-words.txt?raw";
import contenderWordsRaw from "./nordle/contender-words.txt?raw";

type Status = "correct" | "present" | "absent";
type Board = { target: string; guesses: string[] };

const WORD_LENGTH = 5;
const EXTRA_GUESSES = 5;
const BOARD_OPTIONS = [1, 2, 4, 8, 16];
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

const TILE_COLORS: Record<Status, { bg: string; fg: string }> = {
  correct: { bg: "#a1d1b1", fg: "#1c2529" },
  present: { bg: "#d9b45a", fg: "#1c2529" },
  absent: { bg: "#34444b", fg: "#9db3a6" },
};

// One word per line. Anything that isn't exactly five letters is ignored.
const parseWords = (raw: string): string[] =>
  raw
    .split(/\r?\n/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => new RegExp(`^[a-z]{${WORD_LENGTH}}$`).test(w));

// Words that can be the hidden answer.
const CONTENDERS = [...new Set(parseWords(contenderWordsRaw))];
// Everything accepted as a guess; answers are always valid guesses too.
const VALID_GUESSES = new Set([...parseWords(validWordsRaw), ...CONTENDERS]);

const isSolved = (board: Board) => board.guesses.includes(board.target);

const evaluate = (guess: string, target: string): Status[] => {
  const result: Status[] = Array(WORD_LENGTH).fill("absent");
  const remaining = target.split("");

  guess.split("").forEach((letter, i) => {
    if (letter === remaining[i]) {
      result[i] = "correct";
      remaining[i] = "";
    }
  });
  guess.split("").forEach((letter, i) => {
    if (result[i] === "absent") {
      const at = remaining.indexOf(letter);
      if (at !== -1) {
        result[i] = "present";
        remaining[at] = "";
      }
    }
  });
  return result;
};

const pickTargets = (count: number): string[] => {
  const pool = [...CONTENDERS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
};

type TileProps = {
  letter: string;
  status?: Status;
  size: number;
  col: number;
  reduceMotion: boolean;
};

function Tile({ letter, status, size, col, reduceMotion }: TileProps) {
  const typed = !status && letter !== "";
  const colors = status ? TILE_COLORS[status] : null;

  return (
    <motion.div
      // A new key replays the animation: flip when revealed, pop when typed.
      key={status ? "revealed" : letter ? `typed-${letter}` : "empty"}
      initial={
        reduceMotion
          ? false
          : status
            ? { rotateX: 90 }
            : typed
              ? { scale: 1.12 }
              : false
      }
      animate={{ rotateX: 0, scale: 1 }}
      transition={{
        duration: 0.28,
        delay: status && !reduceMotion ? col * 0.12 : 0,
      }}
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        borderRadius: 6,
        border: colors
          ? "2px solid transparent"
          : `2px solid ${typed ? "#7c9a89" : "#34444b"}`,
        background: colors ? colors.bg : "transparent",
        color: colors ? colors.fg : "#e8f3ec",
        fontWeight: 700,
        fontSize: size * 0.5,
        userSelect: "none",
      }}
    >
      {letter.toUpperCase()}
    </motion.div>
  );
}

export default function Nordle() {
  const reduceMotion = useReducedMotion() ?? false;
  const narrow = useMediaQuery("(max-width:600px)");
  const [count, setCount] = useState(1);
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [current, setCurrent] = useState("");
  const [guessCount, setGuessCount] = useState(0);
  const [message, setMessage] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  const maxGuesses = boards ? boards.length + EXTRA_GUESSES : 0;
  const solvedCount = boards ? boards.filter(isSolved).length : 0;
  const allSolved = boards !== null && solvedCount === boards.length;
  const outOfGuesses =
    boards !== null && !allSolved && guessCount >= maxGuesses;
  const over = allSolved || outOfGuesses;

  const startGame = () => {
    setBoards(pickTargets(count).map((target) => ({ target, guesses: [] })));
    setCurrent("");
    setGuessCount(0);
    setMessage("");
  };

  const typeLetter = useCallback(
    (letter: string) => {
      if (!boards || over) return;
      setCurrent((c) => (c.length < WORD_LENGTH ? c + letter : c));
    },
    [boards, over],
  );

  const backspace = useCallback(() => {
    if (!boards || over) return;
    setCurrent((c) => c.slice(0, -1));
  }, [boards, over]);

  const submit = useCallback(() => {
    if (!boards || over) return;
    if (current.length !== WORD_LENGTH) {
      setMessage(`Needs ${WORD_LENGTH} letters`);
      return;
    }
    if (!VALID_GUESSES.has(current)) {
      setMessage("Not in word list");
      return;
    }
    setBoards(
      boards.map((b) =>
        isSolved(b) ? b : { ...b, guesses: [...b.guesses, current] },
      ),
    );
    setGuessCount((g) => g + 1);
    setCurrent("");
  }, [boards, over, current]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 1500);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!boards || showHelp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const onButton = (e.target as HTMLElement | null)?.closest?.("button");
      if (e.key === "Enter") {
        // A focused button handles Enter itself; don't also submit.
        if (onButton) return;
        e.preventDefault();
        submit();
      } else if (e.key === "Backspace") {
        backspace();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        typeLetter(e.key.toLowerCase());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boards, showHelp, submit, backspace, typeLetter]);

  const keyButton = (label: string, onPress: () => void, wide = false) => (
    <Box
      key={label}
      component="button"
      type="button"
      data-osk
      aria-label={label === "⌫" ? "Backspace" : label}
      // Keep focus off the key so physical typing keeps working after a click.
      onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
      onClick={onPress}
      disabled={over}
      sx={{
        flex: wide ? 1.6 : 1,
        minWidth: 0,
        height: { xs: 46, sm: 52 },
        border: "none",
        borderRadius: 1.5,
        bgcolor: "#34444b",
        color: "text.primary",
        font: "inherit",
        fontWeight: 600,
        fontSize: wide ? "0.8rem" : "1rem",
        cursor: "pointer",
        "&:hover:not(:disabled)": { bgcolor: "#425760" },
        "&:active:not(:disabled)": {
          bgcolor: "primary.main",
          color: "#1c2529",
        },
        "&:disabled": { opacity: 0.4, cursor: "default" },
      }}
    >
      {label === "enter" ? "Enter" : label.toUpperCase()}
    </Box>
  );

  if (!boards) {
    return (
      <Box sx={{ p: 3, maxWidth: 520, mx: "auto", textAlign: "center" }}>
        <Typography variant="h3" component="h1" fontWeight={700} gutterBottom>
          n-ordle
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Every guess you make counts on every board at once. Solve them all
          before you run out.
        </Typography>

        <Typography variant="subtitle1" gutterBottom>
          How many boards?
        </Typography>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            gap: 1.5,
            flexWrap: "wrap",
            mb: 1.5,
          }}
        >
          {BOARD_OPTIONS.map((n) => (
            <Box
              key={n}
              component="button"
              type="button"
              aria-pressed={count === n}
              onClick={() => setCount(n)}
              sx={{
                width: 56,
                height: 56,
                borderRadius: 2,
                font: "inherit",
                fontSize: "1.2rem",
                fontWeight: 600,
                cursor: "pointer",
                border: "2px solid",
                borderColor: count === n ? "primary.main" : "divider",
                bgcolor: count === n ? "primary.main" : "transparent",
                color: count === n ? "#1c2529" : "text.primary",
                "&:hover": { borderColor: "primary.main" },
              }}
            >
              {n}
            </Box>
          ))}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          {count} {count === 1 ? "board" : "boards"}, {count + EXTRA_GUESSES}{" "}
          guesses
        </Typography>

        <Button variant="contained" size="large" onClick={startGame}>
          Start game
        </Button>
        <Button sx={{ ml: 1 }} size="large" onClick={() => setShowHelp(true)}>
          How to play
        </Button>
        {helpDialog(showHelp, () => setShowHelp(false))}
      </Box>
    );
  }

  const tileSize =
    boards.length === 1
      ? narrow
        ? 44
        : 52
      : narrow
        ? 24
        : boards.length > 4
          ? 28
          : 40;
  const tileGap = boards.length > 4 || narrow ? 3 : 5;

  return (
    <Box
      sx={{
        px: { xs: 1, sm: 3 },
        pt: 2,
        pb: 0,
        maxWidth: 1400,
        width: "100%",
        boxSizing: "border-box",
        mx: "auto",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          mb: 2,
        }}
      >
        <Typography variant="h5" component="h1" fontWeight={700}>
          n-ordle
        </Typography>
        <Typography color="text.secondary" aria-live="polite">
          Guess {Math.min(guessCount + (over ? 0 : 1), maxGuesses)} of{" "}
          {maxGuesses}. Solved {solvedCount} of {boards.length}.
        </Typography>
        <Box>
          <Button onClick={() => setShowHelp(true)}>How to play</Button>
          <Button onClick={() => setBoards(null)}>New game</Button>
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 2,
          mb: 3,
        }}
      >
        {boards.map((board, boardIndex) => {
          const solvedAt = board.guesses.indexOf(board.target);
          return (
            <Box
              key={boardIndex}
              sx={{
                p: 1.5,
                borderRadius: 3,
                bgcolor: "background.paper",
                border: "1px solid",
                borderColor: solvedAt !== -1 ? "primary.main" : "divider",
              }}
            >
              {boards.length > 1 && (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mb: 1,
                    fontSize: "0.8rem",
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    Board {boardIndex + 1}
                  </Typography>
                  {solvedAt !== -1 ? (
                    <Typography variant="caption" color="primary">
                      Solved in {solvedAt + 1}
                    </Typography>
                  ) : outOfGuesses ? (
                    <Typography variant="caption" color="text.primary">
                      {board.target.toUpperCase()}
                    </Typography>
                  ) : null}
                </Box>
              )}
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: `${tileGap}px`,
                  perspective: "600px",
                }}
              >
                {Array.from({ length: maxGuesses }, (_, row) => {
                  const guess = board.guesses[row];
                  const typing =
                    !guess &&
                    !over &&
                    solvedAt === -1 &&
                    row === board.guesses.length;
                  const statuses = guess
                    ? evaluate(guess, board.target)
                    : undefined;
                  return (
                    <Box
                      key={row}
                      sx={{ display: "flex", gap: `${tileGap}px` }}
                    >
                      {Array.from({ length: WORD_LENGTH }, (_, col) => (
                        <Tile
                          key={col}
                          col={col}
                          size={tileSize}
                          reduceMotion={reduceMotion}
                          letter={
                            guess
                              ? guess[col]
                              : typing
                                ? (current[col] ?? "")
                                : ""
                          }
                          status={statuses?.[col]}
                        />
                      ))}
                    </Box>
                  );
                })}
              </Box>
              {boards.length === 1 && outOfGuesses && (
                <Typography sx={{ mt: 1.5 }} textAlign="center">
                  The word was {board.target.toUpperCase()}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>

      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          bgcolor: "background.default",
          pt: 1.5,
          pb: 2,
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box sx={{ maxWidth: 560, mx: "auto" }}>
          <Typography
            textAlign="center"
            sx={{ minHeight: 28, mb: 0.5, fontWeight: 600 }}
            color={allSolved ? "primary" : "text.primary"}
            aria-live="polite"
          >
            {allSolved
              ? `Solved ${boards.length === 1 ? "it" : `all ${boards.length} boards`} in ${guessCount} ${guessCount === 1 ? "guess" : "guesses"}.`
              : outOfGuesses
                ? "Out of guesses."
                : message}
          </Typography>
          {over ? (
            <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
              <Button variant="contained" onClick={startGame}>
                Play again
              </Button>
              <Button onClick={() => setBoards(null)}>Change boards</Button>
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
              {KEY_ROWS.map((row, i) => (
                <Box key={row} sx={{ display: "flex", gap: 0.75 }}>
                  {i === 2 && keyButton("enter", submit, true)}
                  {row.split("").map((k) => keyButton(k, () => typeLetter(k)))}
                  {i === 2 && keyButton("⌫", backspace, true)}
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Box>
      {helpDialog(showHelp, () => setShowHelp(false))}
    </Box>
  );
}

const helpDialog = (open: boolean, onClose: () => void) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" disableRestoreFocus>
    <DialogTitle>How to play</DialogTitle>
    <DialogContent>
      <Typography sx={{ mb: 2 }}>
        Guess the hidden five-letter word on every board at once. Each guess is
        scored on every board that is still unsolved.
      </Typography>
      {(
        [
          ["correct", "A", "Right letter, right spot"],
          ["present", "B", "Right letter, wrong spot"],
          ["absent", "C", "Not in this board's word"],
        ] as [Status, string, string][]
      ).map(([status, letter, text]) => (
        <Box
          key={status}
          sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}
        >
          <Tile
            letter={letter.toLowerCase()}
            status={status}
            size={32}
            col={0}
            reduceMotion
          />
          <Typography variant="body2">{text}</Typography>
        </Box>
      ))}
      <Typography sx={{ mt: 2 }} variant="body2" color="text.secondary">
        Guesses must be real words. You get as many guesses as there are boards,
        plus five. Type on your keyboard or tap the keys.
      </Typography>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Got it</Button>
    </DialogActions>
  </Dialog>
);
