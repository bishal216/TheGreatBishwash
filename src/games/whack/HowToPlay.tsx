import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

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
          Bishwash keeps popping out of the holes. Whack him before he ducks
          back down. You have 45 seconds, and it gets faster.
        </Typography>

        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 1 } }}
          >
            <li>
              Tap or click a hole to whack it. On a keyboard, the number keys
              match a numeric keypad: 7 8 9 along the top, 1 2 3 along the
              bottom.
            </li>
            <li>
              <strong>Combos:</strong> every Bishwash you hit in a row builds a
              multiplier, up to x5. Missing, or letting one get away, resets it.
            </li>
            <li>
              <strong>Golden Bishwash:</strong> worth far more, and adds two
              seconds to the clock.
            </li>
            <li>
              <strong>Robots:</strong> leave them alone. Whacking one costs you
              points and three seconds.
            </li>
            <li>
              Tapping an empty hole counts as a miss, so don&rsquo;t just mash.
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
