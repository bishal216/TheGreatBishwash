import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import ModeThumb from "./ModeThumb";
import { MODES, MODE_INFO, type Mode } from "./engine";

type Props = {
  open: boolean;
  onClose: () => void;
  // Show only this mode's rules. Omit to show all three.
  mode?: Mode;
};

export default function HowToPlay({ open, onClose, mode }: Props) {
  const shown = mode ? [mode] : MODES;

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
          The picture has been scrambled. Put it back together so the tiles run
          in order, 1 to 16, left to right and top to bottom. The small picture
          above the board shows how it should look.
        </Typography>

        {shown.map((m) => (
          <Box
            key={m}
            sx={{ display: "flex", gap: 2, mb: 2, textAlign: "left" }}
          >
            <Box sx={{ width: 56, flexShrink: 0 }}>
              <ModeThumb mode={m} />
            </Box>
            <Box>
              <Typography fontWeight={600}>{MODE_INFO[m].label}</Typography>
              <Typography variant="body2" color="text.secondary">
                {MODE_INFO[m].how}
              </Typography>
            </Box>
          </Box>
        ))}

        <Typography variant="body2" color="text.secondary">
          Fewer moves is better. Hide the numbers for a harder, picture-only
          challenge.{" "}
          {(!mode || mode === "slide") &&
            "Stuck in Slide mode? Auto Solve will finish the puzzle for you. "}
          You can also reach every button with Tab and press it with Enter.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Got it</Button>
      </DialogActions>
    </Dialog>
  );
}
