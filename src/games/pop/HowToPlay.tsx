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
          Pop every bubble before the clock runs out. Each Bishwash you pop
          splits into <strong>two smaller ones</strong>, until the smallest pop
          for good.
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
            <li>Left and right arrows (or A and D) to move.</li>
            <li>Space, up arrow or W to fire. Hold it to keep firing.</li>
            <li>On a phone, use the buttons under the game.</li>
          </Box>
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Rules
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
              Your rope shoots straight up and pops the first bubble it touches.
              You can only have one rope out at a time.
            </li>
            <li>
              Touching a bubble, or running out of time, costs a life and
              restarts the level. You have three.
            </li>
            <li>Smaller bubbles are worth more. Spare time is a bonus.</li>
          </Box>
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Power-ups
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          Popped bubbles sometimes drop one. Walk over it to grab it.
          <Box
            component="ul"
            sx={{
              m: 0,
              mt: 0.5,
              pl: 2.5,
              listStyle: "disc",
              "& li": { mb: 0.5 },
            }}
          >
            <li>
              <strong>Double:</strong> two ropes at once, until you lose a life.
            </li>
            <li>
              <strong>Shield:</strong> absorbs one hit.
            </li>
            <li>
              <strong>Freeze:</strong> the bubbles stop for four seconds.
            </li>
            <li>
              <strong>Heart:</strong> an extra life.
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
