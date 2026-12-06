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
          Blocks fall in a single colour, but the moment one lands it turns to{" "}
          <strong>sand</strong> that flows and piles up.
        </Typography>

        <Typography sx={{ mb: 2 }}>
          Join one colour from the <strong>left wall to the right wall</strong>,
          touching end to end, and all of it disappears. Whatever was above
          falls into the gap, and if that makes another connection, you get a
          chain.
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Controls
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          component="div"
          sx={{ mb: 2 }}
        >
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.5 } }}
          >
            <li>
              Left and right arrows (or A and D) to slide. Hold to keep going.
            </li>
            <li>Up arrow or X turns the block. Z turns it the other way.</li>
            <li>Down arrow (or S) drops faster. Space drops it at once.</li>
            <li>P pauses. On a phone, use the buttons under the game.</li>
          </Box>
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Tips
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.5 } }}
          >
            <li>
              Sand spreads out, so a lump at the edge won&rsquo;t stay there.
              Aim for long, low layers of one colour.
            </li>
            <li>
              Grains count as touching even corner to corner, so a thin diagonal
              line of one colour still connects.
            </li>
            <li>
              The outline shows where the block will land. The dashed red line
              marks where new blocks appear: if sand piles up into it, the game
              is over.
            </li>
            <li>
              Clearing more sand scores more. Level goes up with your score and
              the blocks fall faster.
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
