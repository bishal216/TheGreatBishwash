import type { ReactNode } from "react";
import { Box, Button } from "@mui/material";
import { motion, useReducedMotion } from "framer-motion";
import puzzleImg from "@/assets/bgBishwash2.jpg";
import { BLANK, SIZE, type Mode } from "./engine";

const CELL = 100 / SIZE;
const ARROW = 36;
const MINT = "#a1d1b1";

type Props = {
  tiles: number[];
  mode: Mode;
  showNumbers: boolean;
  disabled: boolean;
  onSlide: (index: number) => void;
  onShift: (axis: "row" | "col", index: number, step: 1 | -1) => void;
  onRotate: (row: number, col: number) => void;
};

function Arrows({
  axis,
  step,
  disabled,
  onShift,
}: {
  axis: "row" | "col";
  step: 1 | -1;
  disabled: boolean;
  onShift: Props["onShift"];
}) {
  const glyph =
    axis === "col" ? (step === -1 ? "↑" : "↓") : step === -1 ? "←" : "→";
  const name =
    axis === "col"
      ? step === -1
        ? "up"
        : "down"
      : step === -1
        ? "left"
        : "right";
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: axis === "row" ? "column" : "row",
        gap: "4px",
      }}
    >
      {Array.from({ length: SIZE }, (_, i) => (
        <Button
          key={i}
          variant="outlined"
          disabled={disabled}
          aria-label={`Shift ${axis} ${i + 1} ${name}`}
          onClick={() => onShift(axis, i, step)}
          sx={{ flex: 1, minWidth: 0, p: 0, fontSize: "1.1rem" }}
        >
          {glyph}
        </Button>
      ))}
    </Box>
  );
}

export default function PuzzleBoard({
  tiles,
  mode,
  showNumbers,
  disabled,
  onSlide,
  onShift,
  onRotate,
}: Props) {
  const reduceMotion = useReducedMotion();
  const blankIndex = tiles.indexOf(BLANK);

  const board: ReactNode = (
    <Box
      sx={{
        position: "relative",
        width: "var(--board)",
        aspectRatio: "1 / 1",
        bgcolor: "#141b1e",
        borderRadius: 2,
        userSelect: "none",
      }}
    >
      {tiles.map((tile, i) => {
        if (mode === "slide" && tile === BLANK) return null;
        const row = Math.floor(i / SIZE);
        const col = i % SIZE;
        const movable =
          mode === "slide" &&
          !disabled &&
          Math.abs(row - Math.floor(blankIndex / SIZE)) +
            Math.abs(col - (blankIndex % SIZE)) ===
            1;
        return (
          <motion.div
            key={tile}
            layout
            transition={{ duration: reduceMotion ? 0 : 0.22 }}
            role={mode === "slide" ? "button" : undefined}
            tabIndex={movable ? 0 : undefined}
            aria-label={mode === "slide" ? `Tile ${tile}` : undefined}
            onClick={mode === "slide" ? () => onSlide(i) : undefined}
            onKeyDown={
              mode === "slide"
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSlide(i);
                    }
                  }
                : undefined
            }
            style={{
              position: "absolute",
              top: `${row * CELL}%`,
              left: `${col * CELL}%`,
              width: `${CELL}%`,
              height: `${CELL}%`,
              padding: 2,
              boxSizing: "border-box",
              cursor: movable ? "pointer" : "default",
            }}
          >
            <Box
              sx={{
                width: "100%",
                height: "100%",
                borderRadius: 1,
                backgroundImage: `url(${puzzleImg})`,
                backgroundSize: `${SIZE * 100}% ${SIZE * 100}%`,
                backgroundPosition: `${((tile - 1) % SIZE) * (100 / (SIZE - 1))}% ${
                  Math.floor((tile - 1) / SIZE) * (100 / (SIZE - 1))
                }%`,
                boxShadow: "0 2px 4px rgba(0,0,0,0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: "calc(var(--board) / 13)",
                textShadow: "0 1px 4px rgba(0,0,0,0.8)",
                outline: movable ? `2px solid ${MINT}` : "none",
                outlineOffset: "-2px",
              }}
            >
              {showNumbers ? tile : ""}
            </Box>
          </motion.div>
        );
      })}

      {mode === "rotate" &&
        Array.from({ length: (SIZE - 1) ** 2 }, (_, n) => {
          const row = Math.floor(n / (SIZE - 1));
          const col = n % (SIZE - 1);
          return (
            <Box
              key={n}
              component="button"
              type="button"
              disabled={disabled}
              aria-label={`Rotate the 2 by 2 block at row ${row + 1}, column ${col + 1}`}
              onClick={() => onRotate(row, col)}
              sx={{
                position: "absolute",
                top: `${(row + 1) * CELL}%`,
                left: `${(col + 1) * CELL}%`,
                transform: "translate(-50%, -50%)",
                width: 34,
                height: 34,
                zIndex: 2,
                borderRadius: "50%",
                border: `2px solid ${MINT}`,
                bgcolor: "rgba(28,37,41,0.85)",
                color: MINT,
                fontSize: "1.1rem",
                lineHeight: 1,
                p: 0,
                cursor: "pointer",
                "&:hover:not(:disabled), &:focus-visible": {
                  bgcolor: MINT,
                  color: "#1c2529",
                },
                "&:disabled": { opacity: 0.4, cursor: "default" },
              }}
            >
              ↻
            </Box>
          );
        })}
    </Box>
  );

  return (
    <Box
      sx={{
        "--arrow": `${ARROW}px`,
        "--board": `min(calc(100vw - 32px${mode === "shift" ? " - 2 * var(--arrow) - 12px" : ""}), 380px)`,
      }}
    >
      {mode === "shift" ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "var(--arrow) var(--board) var(--arrow)",
            gridTemplateRows: "var(--arrow) var(--board) var(--arrow)",
            gap: "6px",
          }}
        >
          <span />
          <Arrows axis="col" step={-1} disabled={disabled} onShift={onShift} />
          <span />
          <Arrows axis="row" step={-1} disabled={disabled} onShift={onShift} />
          {board}
          <Arrows axis="row" step={1} disabled={disabled} onShift={onShift} />
          <span />
          <Arrows axis="col" step={1} disabled={disabled} onShift={onShift} />
          <span />
        </Box>
      ) : (
        board
      )}
    </Box>
  );
}
