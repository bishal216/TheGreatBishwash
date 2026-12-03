import { Box } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";
import ModeThumb from "@/games/puzzle/ModeThumb";
import { MODES } from "@/games/puzzle/engine";

const MINT = "#a1d1b1";

type Props = { id: string };

const tile = (opacity: number) => ({
  bgcolor: MINT,
  opacity,
  borderRadius: "3px",
});

const grid = (cols: number, gap = "4px") => ({
  display: "grid",
  gridTemplateColumns: `repeat(${cols}, 1fr)`,
  gridAutoRows: "1fr",
  gap,
  width: "100%",
  height: "100%",
});

// Tiny pictograms drawn from the game's own mechanic.
function Pictogram({ id }: Props) {
  switch (id) {
    case "overwhelm":
      return (
        <>
          {[
            [8, 14, -20],
            [38, 52, 35],
            [64, 10, 80],
            [20, 62, 140],
            [78, 58, -60],
            [50, 24, 200],
          ].map(([l, t, r], i) => (
            <Box
              key={i}
              component="img"
              src={bishwashImg}
              alt=""
              sx={{
                position: "absolute",
                left: `${l}%`,
                top: `${t}%`,
                width: 30,
                transform: `rotate(${r}deg)`,
              }}
            />
          ))}
        </>
      );
    case "picture-puzzle":
      // The three modes side by side. The wrapper forces a square, so this
      // row overrides it.
      return (
        <Box
          sx={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
            width: "100%",
            height: "auto !important",
            aspectRatio: "auto !important",
            maxWidth: "none !important",
          }}
        >
          {MODES.map((m) => (
            <Box key={m} sx={{ flex: 1 }}>
              <ModeThumb mode={m} />
            </Box>
          ))}
        </Box>
      );
    case "flip": {
      // One press: the middle square and its four neighbours flip. The
      // corners are left alone.
      const touched = [1, 3, 4, 5, 7];
      return (
        <Box sx={grid(3, "6px")}>
          {Array.from({ length: 9 }, (_, i) =>
            touched.includes(i) ? (
              <Box
                key={i}
                sx={{
                  ...tile(i === 4 ? 1 : 0.85),
                  borderRadius: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {i === 4 && (
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "#141b1e",
                    }}
                  />
                )}
              </Box>
            ) : (
              <Box
                key={i}
                sx={{
                  border: `2px solid ${MINT}`,
                  borderRadius: "4px",
                  opacity: 0.3,
                }}
              />
            ),
          )}
        </Box>
      );
    }
    case "nordle": {
      // 0 = absent, 1 = present, 2 = correct
      const rows = [
        [0, 1, 0, 0, 2],
        [2, 0, 1, 0, 2],
        [2, 2, 2, 2, 2],
      ];
      return (
        <Box
          sx={{
            ...grid(5, "5px"),
            height: "auto !important",
            aspectRatio: "5 / 3 !important",
          }}
        >
          {rows.flat().map((v, i) => (
            <Box
              key={i}
              sx={
                v === 2
                  ? tile(0.95)
                  : v === 1
                    ? tile(0.4)
                    : {
                        border: `2px solid ${MINT}`,
                        borderRadius: "3px",
                        opacity: 0.35,
                      }
              }
            />
          ))}
        </Box>
      );
    }
    case "ultimate-tic-tac-toe":
      return (
        <Box sx={grid(3, "6px")}>
          {Array.from({ length: 9 }, (_, b) => (
            <Box
              key={b}
              sx={{
                ...grid(3, "2px"),
                p: "2px",
                border: `1px solid ${MINT}`,
                borderRadius: "3px",
                opacity: b === 4 ? 1 : 0.55,
                bgcolor:
                  b === 0 || b === 8 ? "rgba(161,209,177,0.35)" : "transparent",
              }}
            >
              {Array.from({ length: 9 }, (_, c) => (
                <Box
                  key={c}
                  sx={{
                    bgcolor: MINT,
                    opacity: (b * 3 + c) % 4 === 0 ? 0.9 : 0.15,
                    borderRadius: "1px",
                  }}
                />
              ))}
            </Box>
          ))}
        </Box>
      );
    default:
      return (
        <Box sx={grid(3)}>
          {Array.from({ length: 9 }, (_, i) => (
            <Box key={i} sx={tile(0.3 + (i % 3) * 0.2)} />
          ))}
        </Box>
      );
  }
}

export default function GameThumb({ id }: Props) {
  return (
    <Box
      aria-hidden
      sx={{
        position: "relative",
        height: 150,
        p: 2.5,
        bgcolor: "#141b1e",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        "& > div": { maxWidth: 120, maxHeight: 120, aspectRatio: "1 / 1" },
      }}
    >
      <Pictogram id={id} />
    </Box>
  );
}
