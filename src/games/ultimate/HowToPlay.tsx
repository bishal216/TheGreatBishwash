import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { LEVELS, LEVEL_INFO } from "./ai";
import { PLAYER_COLOR } from "./colors";

// A tiny board showing the key rule: playing the top-right square of the
// centre board sends your opponent to the top-right board.
function RulesDiagram() {
  return (
    <Box
      aria-hidden
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: "4px",
        width: 132,
        p: "4px",
        bgcolor: "#141b1e",
        borderRadius: 2,
        flexShrink: 0,
      }}
    >
      {Array.from({ length: 9 }, (_, board) => (
        <Box
          key={board}
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "1px",
            p: "2px",
            borderRadius: 1,
            border: "2px solid",
            borderColor: board === 2 ? "primary.main" : "transparent",
            bgcolor:
              board === 2 ? "rgba(161,209,177,0.18)" : "background.paper",
          }}
        >
          {Array.from({ length: 9 }, (_, cell) => (
            <Box
              key={cell}
              sx={{
                aspectRatio: "1 / 1",
                bgcolor: "background.default",
                borderRadius: "1px",
                color: PLAYER_COLOR.X,
                fontSize: 9,
                fontWeight: 700,
                lineHeight: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                outline:
                  board === 4 && cell === 2 ? "1px solid #e8f3ec" : "none",
              }}
            >
              {board === 4 && cell === 2 ? "X" : ""}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}

export default function HowToPlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      disableRestoreFocus
    >
      <DialogTitle>How to play</DialogTitle>
      <DialogContent>
        <Typography sx={{ mb: 2 }}>
          One big board made of nine small boards. Take turns placing your mark
          in a small square.
        </Typography>

        <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2 }}>
          <RulesDiagram />
          <Typography variant="body2" color="text.secondary">
            <strong>Where you play decides where your opponent plays.</strong>{" "}
            Mark the top-right square of any small board and your opponent must
            move in the top-right board. The glowing boards show where you are
            allowed to play.
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.75 } }}
          >
            <li>
              If you are sent to a board that is already won or full, you can
              play in any open board.
            </li>
            <li>
              Get three in a row inside a small board to win it. A small board
              that fills up with no winner counts for nobody.
            </li>
            <li>
              <strong>
                Win the game by winning three small boards in a row
              </strong>
              , across, down or diagonally.
            </li>
            <li>
              Went to the wrong square? Use Undo to take back your last move.
            </li>
          </Box>
        </Typography>

        <Typography fontWeight={600} sx={{ mt: 2, mb: 0.5 }}>
          Playing the computer
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          {LEVELS.map((level) => (
            <Box key={level} sx={{ mb: 0.5 }}>
              <strong>{LEVEL_INFO[level].label}:</strong>{" "}
              {LEVEL_INFO[level].hint}
            </Box>
          ))}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Got it</Button>
      </DialogActions>
    </Dialog>
  );
}
