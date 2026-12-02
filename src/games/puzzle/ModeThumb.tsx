import { Box } from "@mui/material";
import type { Mode } from "./engine";

const MINT = "#a1d1b1";
const GLYPH: Record<Mode, string> = { slide: "", shift: "⇄", rotate: "↻" };

// A tiny 4x4 board that hints at how each mode plays.
export default function ModeThumb({ mode }: { mode: Mode }) {
  return (
    <Box sx={{ position: "relative", width: "100%", aspectRatio: "1 / 1" }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gridAutoRows: "1fr",
          gap: "2px",
          width: "100%",
          height: "100%",
        }}
      >
        {Array.from({ length: 16 }, (_, i) =>
          mode === "slide" && i === 15 ? (
            <Box key={i} />
          ) : (
            <Box
              key={i}
              sx={{
                bgcolor: MINT,
                opacity: 0.3 + ((i * 3) % 5) * 0.12,
                borderRadius: "3px",
              }}
            />
          ),
        )}
      </Box>
      {GLYPH[mode] && (
        <Box
          sx={{
            position: "absolute",
            inset: "28%",
            borderRadius: "50%",
            bgcolor: "#141b1e",
            border: `2px solid ${MINT}`,
            color: MINT,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            lineHeight: 1,
          }}
        >
          {GLYPH[mode]}
        </Box>
      )}
    </Box>
  );
}
