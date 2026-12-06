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
    case "crossing":
      // Grass, a road with two cars, a river with a log: the three lanes.
      return (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            borderRadius: "6px",
            overflow: "hidden",
          }}
        >
          <Box sx={{ flex: 1, bgcolor: MINT, position: "relative" }}>
            <Box
              component="img"
              src={bishwashImg}
              alt=""
              sx={{
                position: "absolute",
                left: "50%",
                top: "50%",
                height: "130%",
                transform: "translate(-50%, -50%)",
              }}
            />
          </Box>
          <Box sx={{ flex: 1, bgcolor: "#3b4048", position: "relative" }}>
            <Box
              sx={{
                position: "absolute",
                left: "12%",
                top: "20%",
                width: "30%",
                height: "60%",
                bgcolor: "#e76f51",
                borderRadius: "3px",
              }}
            />
            <Box
              sx={{
                position: "absolute",
                left: "62%",
                top: "20%",
                width: "22%",
                height: "60%",
                bgcolor: "#e9c46a",
                borderRadius: "3px",
              }}
            />
          </Box>
          <Box sx={{ flex: 1, bgcolor: "#2f7fa3", position: "relative" }}>
            <Box
              sx={{
                position: "absolute",
                left: "30%",
                top: "18%",
                width: "48%",
                height: "64%",
                bgcolor: "#8a5a3b",
                borderRadius: "6px",
              }}
            />
          </Box>
          <Box sx={{ flex: 1, bgcolor: MINT, opacity: 0.7 }} />
        </Box>
      );
    case "pop": {
      // Three bubbles of different sizes, a rope, and the shooter.
      const bubble = (
        left: string,
        top: string,
        size: number,
        color: string,
      ) => (
        <Box
          sx={{
            position: "absolute",
            left,
            top,
            width: size,
            height: size,
            borderRadius: "50%",
            overflow: "hidden",
            bgcolor: color,
            border: "2px solid rgba(255,255,255,0.85)",
          }}
        >
          <Box
            component="img"
            src={bishwashImg}
            alt=""
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </Box>
      );
      return (
        <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
          {bubble("4%", "6%", 52, "#ff6b6b")}
          {bubble("62%", "10%", 34, "#ffd166")}
          {bubble("46%", "52%", 20, "#4cc9f0")}
          <Box
            sx={{
              position: "absolute",
              left: "50%",
              top: "34%",
              bottom: "14%",
              width: 2,
              bgcolor: "#ffe08a",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              left: "50%",
              bottom: 0,
              width: 14,
              height: 14,
              ml: "-7px",
              bgcolor: MINT,
              borderRadius: "5px 5px 2px 2px",
            }}
          />
        </Box>
      );
    }
    case "arrows":
      // A few bendy arrows, some pointing out of the way of others.
      return (
        <Box
          component="svg"
          viewBox="0 0 100 100"
          sx={{ width: "100%", height: "100%" }}
        >
          <g
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 78 V46 H58" stroke="#a1d1b1" />
            <path d="M40 22 H76 V50" stroke="#8ecae6" />
            <path d="M30 88 H78" stroke="#ffd6a5" />
            <path d="M70 66 V74" stroke="#cdb4db" />
          </g>
          <g strokeLinejoin="round">
            <path
              d="M66 36 L66 56 L80 46 Z"
              fill="#a1d1b1"
              stroke="#a1d1b1"
              strokeWidth="2"
            />
            <path
              d="M68 44 L84 44 L76 58 Z"
              fill="#8ecae6"
              stroke="#8ecae6"
              strokeWidth="2"
            />
            <path
              d="M76 78 L76 98 L90 88 Z"
              fill="#ffd6a5"
              stroke="#ffd6a5"
              strokeWidth="2"
            />
            <path
              d="M62 66 L78 66 L70 54 Z"
              fill="#cdb4db"
              stroke="#cdb4db"
              strokeWidth="2"
            />
          </g>
        </Box>
      );
    case "whack": {
      // Three mounds, a Bishwash popping out of the middle one.
      const mound = (left: string) => (
        <Box
          sx={{
            position: "absolute",
            left,
            bottom: "8%",
            width: "28%",
            height: "16%",
            bgcolor: "#6b4a32",
            borderRadius: "50%",
          }}
        />
      );
      return (
        <Box
          sx={{
            position: "relative",
            width: "100%",
            height: "100%",
            bgcolor: "#3f7d4e",
            borderRadius: "6px",
            overflow: "hidden",
          }}
        >
          {mound("6%")}
          {mound("66%")}
          <Box
            component="img"
            src={bishwashImg}
            alt=""
            sx={{
              position: "absolute",
              left: "50%",
              bottom: "14%",
              height: "62%",
              transform: "translateX(-50%)",
            }}
          />
          {mound("36%")}
          <Box
            sx={{
              position: "absolute",
              right: "8%",
              top: "10%",
              width: "26%",
              height: "14%",
              bgcolor: "#8a5a3b",
              borderRadius: "3px",
              transform: "rotate(-30deg)",
            }}
          />
        </Box>
      );
    }
    case "blocks": {
      // A little stack of coloured squares with a piece about to land.
      const SQ = 18;
      const sq = (col: number, row: number, color: string) => (
        <Box
          key={`${col}-${row}`}
          sx={{
            position: "absolute",
            left: `${col * SQ}%`,
            top: `${row * SQ}%`,
            width: `${SQ - 2}%`,
            height: `${SQ - 2}%`,
            bgcolor: color,
            borderRadius: "2px",
          }}
        />
      );
      const blocks: [number, number, string][] = [
        [1, 1, "#b388eb"],
        [2, 1, "#b388eb"],
        [3, 1, "#b388eb"],
        [2, 0, "#b388eb"],
        [0, 3, "#4cc9f0"],
        [0, 4, "#4cc9f0"],
        [1, 4, "#ffd166"],
        [2, 4, "#ffd166"],
        [3, 3, "#ff6b6b"],
        [3, 4, "#ff6b6b"],
        [4, 4, "#80ed99"],
        [2, 3, "#5b8def"],
      ];
      return (
        <Box
          sx={{
            position: "relative",
            width: "100%",
            height: "100%",
            bgcolor: "#141b1e",
            borderRadius: "6px",
            overflow: "hidden",
          }}
        >
          <Box sx={{ position: "absolute", inset: "6% 4% 4% 12%" }}>
            {blocks.map(([c, r, color]) => sq(c, r, color))}
          </Box>
        </Box>
      );
    }
    case "sand":
      // A little heap of coloured sand with a block about to land.
      return (
        <Box
          component="svg"
          viewBox="0 0 100 100"
          sx={{ width: "100%", height: "100%", borderRadius: "6px" }}
        >
          <rect width="100" height="100" fill="#141b1e" />
          <rect x="38" y="8" width="24" height="12" fill="#4cc9f0" />
          <rect x="50" y="20" width="12" height="12" fill="#4cc9f0" />
          <path d="M0 100 V80 Q30 66 50 70 T100 76 V100 Z" fill="#ff6b6b" />
          <path d="M0 100 V90 Q28 80 52 84 T100 88 V100 Z" fill="#ffd166" />
          <path d="M0 100 V96 Q30 91 58 93 T100 95 V100 Z" fill="#80ed99" />
          <g fill="#ffffff" opacity="0.35">
            <circle cx="22" cy="78" r="1" />
            <circle cx="40" cy="73" r="1" />
            <circle cx="66" cy="74" r="1" />
            <circle cx="80" cy="79" r="1" />
          </g>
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
