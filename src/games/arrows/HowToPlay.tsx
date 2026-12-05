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
          Clear the board. Tap an arrow and it slides out in the direction its{" "}
          <strong>head</strong> points, with its body following along the path
          it was lying on.
        </Typography>

        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 1 } }}
          >
            <li>
              An arrow can only leave if the straight line from its head to the
              edge of the board is <strong>empty</strong>.
            </li>
            <li>
              If another arrow is in the way, yours bumps and you lose a heart.
              You have three.
            </li>
            <li>
              Work out the order: free arrows first, and the ones they were
              blocking become free in turn.
            </li>
            <li>
              Stuck? A hint lights up an arrow you can safely send. You get
              three per puzzle.
            </li>
            <li>
              Every puzzle can be solved without a single mistake. Clear one and
              the faint picture behind the board comes into focus.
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
