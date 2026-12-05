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
          Hop <strong>forward</strong> as far as you can. Every new row you
          reach is a point.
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
            <li>Arrow keys or WASD to hop. Hold a key to keep hopping.</li>
            <li>On a phone, swipe in any direction, or tap to hop forward.</li>
          </Box>
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          What&rsquo;s out there
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.75 } }}
          >
            <li>
              <strong>Roads:</strong> cars and trucks don&rsquo;t stop. Time
              your hop through the gaps.
            </li>
            <li>
              <strong>Rivers:</strong> water is fatal, so land on a log. Logs
              carry you sideways, and if one takes you off the edge of the
              screen you&rsquo;re gone. Hop sideways to stay on it.
            </li>
            <li>
              <strong>Railways:</strong> when the lights flash, a train is
              coming, and it is very fast.
            </li>
            <li>
              <strong>Trees</strong> block your way. Go around.
            </li>
          </Box>
        </Typography>

        <Typography variant="body2" sx={{ mt: 2 }}>
          Don&rsquo;t dawdle. The screen creeps forward and speeds up, and if it
          catches you, that&rsquo;s the end.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Got it</Button>
      </DialogActions>
    </Dialog>
  );
}
