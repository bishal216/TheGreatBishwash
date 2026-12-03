import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { affected } from "./engine";

const MINT = "#a1d1b1";

// Pressing the middle square flips it and its four neighbours, but not the
// corners.
function RulesDiagram() {
  const touched = new Set(affected(3, 4));
  return (
    <Box
      aria-hidden
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "4px",
        width: 96,
        p: "4px",
        bgcolor: "#141b1e",
        borderRadius: 2,
        flexShrink: 0,
      }}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <Box
          key={i}
          sx={{
            aspectRatio: "1 / 1",
            borderRadius: 1,
            bgcolor: touched.has(i) ? MINT : "#2c3a41",
            opacity: touched.has(i) ? 1 : 0.7,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            outline: i === 4 ? "2px solid #e8f3ec" : "none",
            outlineOffset: 1,
          }}
        >
          {i === 4 && (
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: "#1c2529",
              }}
            />
          )}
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
          Every square is either face up (showing a kangaroo) or face down. Your
          goal is to get <strong>every square face up</strong>.
        </Typography>

        <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2 }}>
          <RulesDiagram />
          <Typography variant="body2" color="text.secondary">
            <strong>
              Pressing a square flips it and the squares directly above, below,
              left and right of it.
            </strong>{" "}
            Here the middle square is pressed, so the five lit squares flip.
            Squares on an edge or in a corner have fewer neighbours.
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.75 } }}
          >
            <li>
              You start with most squares face down, and every puzzle can be
              solved.
            </li>
            <li>
              Pressing the same square twice cancels out, and the order of your
              presses doesn&rsquo;t matter. You never need to press a square
              more than once.
            </li>
            <li>
              Hover over a square (or tab to it) to preview which squares it
              will flip.
            </li>
            <li>
              Stuck? Undo your last press, Restart to try the same puzzle again,
              or start a new puzzle. Auto Solve plays the fewest possible
              presses from wherever you are.
            </li>
          </Box>
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Got it</Button>
      </DialogActions>
    </Dialog>
  );
}
