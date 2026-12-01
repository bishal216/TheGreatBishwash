import { Box } from "@mui/material";
import bishwashImg from "@/assets/bishwash.png";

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
    case "fifteen-puzzle":
      return (
        <Box sx={grid(4)}>
          {Array.from({ length: 16 }, (_, i) => (
            <Box key={i} sx={i === 15 ? {} : tile(0.35 + (i % 5) * 0.12)} />
          ))}
        </Box>
      );
    case "fifteen-puzzle-variation":
      return (
        <Box
          sx={{
            ...grid(6, "3px"),
            color: MINT,
            fontSize: 10,
            textAlign: "center",
          }}
        >
          {Array.from({ length: 36 }, (_, i) => {
            const r = Math.floor(i / 6);
            const c = i % 6;
            const edge = r === 0 || r === 5 || c === 0 || c === 5;
            if (!edge)
              return <Box key={i} sx={tile(0.35 + ((i * 7) % 5) * 0.12)} />;
            const corner = (r === 0 || r === 5) && (c === 0 || c === 5);
            const glyph = r === 0 ? "↑" : r === 5 ? "↓" : c === 0 ? "←" : "→";
            return (
              <Box
                key={i}
                component="span"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {corner ? "" : glyph}
              </Box>
            );
          })}
        </Box>
      );
    case "fifteen-puzzle-variation-b":
      return (
        <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
          <Box sx={grid(4)}>
            {Array.from({ length: 16 }, (_, i) => (
              <Box key={i} sx={tile(0.3 + (i % 4) * 0.12)} />
            ))}
          </Box>
          <Box
            sx={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: "52%",
              height: "52%",
              transform: "translate(-50%, -50%)",
              border: `2px solid ${MINT}`,
              borderRadius: 1,
              bgcolor: "#141b1e",
              color: MINT,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
            }}
          >
            ↻
          </Box>
        </Box>
      );
    case "flip":
      return (
        <Box sx={grid(3, "6px")}>
          {Array.from({ length: 9 }, (_, i) => (
            <Box
              key={i}
              sx={
                [0, 4, 5, 7].includes(i)
                  ? tile(0.9)
                  : {
                      border: `2px solid ${MINT}`,
                      borderRadius: "4px",
                      opacity: 0.5,
                    }
              }
            />
          ))}
        </Box>
      );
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
