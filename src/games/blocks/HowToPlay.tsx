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
          Blocks fall one at a time. Move and turn them to fill complete rows,
          which then disappear. If the stack reaches the top, it&rsquo;s over.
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
            <li>Left and right arrows (or A and D) to move. Hold to slide.</li>
            <li>Up arrow or X turns clockwise. Z turns the other way.</li>
            <li>Down arrow (or S) drops faster. Space drops instantly.</li>
            <li>C or Shift holds a piece for later. P pauses.</li>
            <li>On a phone, use the buttons under the game.</li>
          </Box>
        </Typography>

        <Typography variant="subtitle2" gutterBottom>
          Good to know
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          <Box
            component="ul"
            sx={{ m: 0, pl: 2.5, listStyle: "disc", "& li": { mb: 0.5 } }}
          >
            <li>The outline at the bottom shows where the piece will land.</li>
            <li>
              You can hold one piece, once per piece. The next four are shown on
              the right.
            </li>
            <li>
              A piece resting on something has half a second before it locks,
              and moving it buys a little more time.
            </li>
            <li>
              Clearing more rows at once scores much more. Four at once earns a{" "}
              <strong>BISHWASH!</strong>, and doing it again straight away
              scores extra, as do consecutive clears.
            </li>
            <li>
              Every ten rows you level up, and the blocks fall faster. The
              picture behind the board comes into focus as you go.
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
