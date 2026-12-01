import { useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import bishwashImg from "@/assets/bishwash.png";

const FLEE_RADIUS = 140;
const SPRITE = 128;

// Bishwash runs from your cursor and can be cornered. Click him to catch him.
export default function BishwashArena() {
  const arenaRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [caught, setCaught] = useState(0);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16 });
  const sy = useSpring(y, { stiffness: 220, damping: 16 });

  const limits = () => {
    const rect = arenaRef.current?.getBoundingClientRect();
    return {
      rect,
      maxX: rect ? rect.width / 2 - SPRITE / 2 : 0,
      maxY: rect ? rect.height / 2 - SPRITE / 2 : 0,
    };
  };

  const flee = (e: React.PointerEvent) => {
    if (reduceMotion) return;
    const { rect, maxX, maxY } = limits();
    if (!rect) return;
    const dx = rect.left + rect.width / 2 + x.get() - e.clientX;
    const dy = rect.top + rect.height / 2 + y.get() - e.clientY;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > FLEE_RADIUS) return;
    const push = (FLEE_RADIUS - dist) * 0.7;
    x.set(Math.max(-maxX, Math.min(maxX, x.get() + (dx / dist) * push)));
    y.set(Math.max(-maxY, Math.min(maxY, y.get() + (dy / dist) * push)));
  };

  const catchHim = () => {
    const { maxX, maxY } = limits();
    setCaught((n) => n + 1);
    x.set((Math.random() * 2 - 1) * maxX);
    y.set((Math.random() * 2 - 1) * maxY);
  };

  return (
    <Box>
      <Box
        ref={arenaRef}
        onPointerMove={flee}
        sx={{
          position: "relative",
          height: { xs: 220, md: 300 },
          border: "1px dashed",
          borderColor: "divider",
          borderRadius: 4,
          overflow: "hidden",
          touchAction: "pan-y",
        }}
      >
        <motion.button
          type="button"
          onClick={catchHim}
          aria-label="Catch Bishwash"
          style={{
            x: sx,
            y: sy,
            position: "absolute",
            left: `calc(50% - ${SPRITE / 2}px)`,
            top: `calc(50% - ${SPRITE / 2}px)`,
            width: SPRITE,
            height: SPRITE,
            padding: 0,
            border: "none",
            background: "none",
            cursor: "pointer",
          }}
          whileTap={{ scale: 0.85 }}
        >
          <img
            src={bishwashImg}
            alt=""
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </motion.button>
      </Box>
      <Typography
        variant="body2"
        color="text.secondary"
        aria-live="polite"
        sx={{ mt: 1.5 }}
      >
        {caught === 0
          ? "Chase him into a corner, then click."
          : `Caught ${caught} ${caught === 1 ? "time" : "times"}. He keeps coming back.`}
      </Typography>
    </Box>
  );
}
