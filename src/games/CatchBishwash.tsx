import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Container, Typography, Box, Button, Paper } from "@mui/material";
import { useReducedMotion } from "framer-motion";
import bishwashImg from "@/assets/bishwash.png";

const messages: string[] = [
  "Why are you doing this?",
  "Is there any meaning?",
  "The catch is futile.",
  "Nobody asked you to.",
  "Is the score real?",
  "Everything slips away.",
  "Time flows endlessly...",
  "He doesn't mind.",
  "What do you even gain?",
  "Is the score real?",
  "You can't catch existence.",
  "There are more of them than before.",
  "You caught one. Two arrived.",
  "Each one is identical to the last.",
  "Count them. Go on.",
  "Where do they go when you catch them?",
  "Somewhere, a larger arena.",
  "Nothing is being collected.",
  "The score is just a number you keep.",
  "The game never ends.",
  "Is there a point?",
  "You can't catch the past.",
  "The future is uncertain.",
  "You can't catch the present.",
  "The more you catch, the less you have.",
  "You can't catch happiness.",
  "You can't catch peace.",
  "You can't catch love.",
  "You can't catch time.",
  "You can't catch life.",
  "You can't catch the universe.",
  "You can't catch the infinite.",
  "You can't catch the void.",
  "You can't catch the unknown.",
  "You can't catch the mystery.",
  "You can't catch the essence.",
  "You can't catch the truth.",
  "You can't catch the meaning.",
  "You can't catch the light.",
  "You can't catch the darkness.",
  "You can't catch the chaos.",
  "You can't catch the order.",
  "You can't catch the balance.",
  "You can't catch the harmony.",
  "You could stop.",
  "You won't.",
  "That's fine.",
  "How long has it been?",
  "Nobody else is keeping track.",
  "This is the whole game. There is no other part.",
  "Quiet now.",
  "Keep going.",
  "They were always here.",
  "You were always catching.",
  "still here.",
  "so are you.",
  "this is fine.",
];

const SIZE = 50;
// Nothing ever despawns, so this only exists to keep the page alive.
const MAX_ALIVE = 220;
const FLEE_RADIUS = 110;
// Crowd size at which the room is fully dark.
const FULL_DREAD_AT = 90;
const MESSAGE_APPEAR_AT = 19;
const MESSAGE_EVERY = 10;
const MAX_MESSAGES = 12;

type Item = { id: number; x: number; y: number; angle: number };

// Live physics state, kept out of React so moving 200 sprites costs no renders.
type Sim = {
  x: number;
  y: number;
  // Unit direction of the idle drift.
  dx: number;
  dy: number;
  // Velocity added by running away from the cursor; decays on its own.
  fx: number;
  fy: number;
  angle: number;
  spin: number;
  skittish: boolean;
  el: HTMLDivElement | null;
};

type SpriteProps = {
  item: Item;
  onCatch: (id: number) => void;
  register: (id: number, el: HTMLDivElement | null) => void;
};

const Sprite = memo(function Sprite({ item, onCatch, register }: SpriteProps) {
  return (
    <Box
      ref={(el: HTMLDivElement | null) => register(item.id, el)}
      onPointerDown={() => onCatch(item.id)}
      sx={{
        position: "absolute",
        left: 0,
        top: 0,
        width: SIZE,
        height: SIZE,
        cursor: "pointer",
        willChange: "transform",
        "& img": { transition: "transform 0.1s ease" },
        "&:hover img": { transform: "scale(1.1)" },
        "&:active img": { transform: "scale(0.9)" },
      }}
      style={{
        transform: `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.angle}deg)`,
      }}
    >
      <img
        src={bishwashImg}
        alt=""
        draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </Box>
  );
});

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CatchBishwash = () => {
  const reduceMotion = useReducedMotion();

  const [score, setScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [items, setItems] = useState<Item[]>([]);

  const areaRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<Map<number, Sim>>(new Map());
  const nextId = useRef(1);
  const pointer = useRef({ x: 0, y: 0, active: false });

  const register = useCallback((id: number, el: HTMLDivElement | null) => {
    const sim = simRef.current.get(id);
    if (sim) sim.el = el;
  }, []);

  const catchBishwash = useCallback((id: number) => {
    simRef.current.delete(id);
    setItems((prev) => prev.filter((b) => b.id !== id));
    setScore((prev) => prev + 1);
  }, []);

  const startGame = () => {
    simRef.current.clear();
    setScore(0);
    setItems([]);
    setIsPlaying(true);
  };

  // One loop drives everything: spawning, drifting, and running from the cursor.
  useEffect(() => {
    if (!isPlaying) return;

    const sims = simRef.current;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let spawnDebt = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const area = areaRef.current;
      if (area) {
        const maxX = Math.max(0, area.clientWidth - SIZE);
        const maxY = Math.max(0, area.clientHeight - SIZE);

        // Spawn: starts at two a second and keeps climbing.
        spawnDebt += Math.min(14, 2 + elapsed * 0.08) * dt;
        const born: Item[] = [];
        while (spawnDebt >= 1) {
          spawnDebt -= 1;
          if (sims.size >= MAX_ALIVE) {
            spawnDebt = 0;
            break;
          }
          const id = nextId.current++;
          const heading = Math.random() * Math.PI * 2;
          // After ~20s some of them start fleeing; by ~100s half of them do.
          const skittishChance = Math.min(0.5, Math.max(0, elapsed - 20) / 160);
          const sim: Sim = {
            x: Math.random() * maxX,
            y: Math.random() * maxY,
            dx: Math.cos(heading),
            dy: Math.sin(heading),
            fx: 0,
            fy: 0,
            angle: Math.random() * 360,
            spin: (Math.random() - 0.5) * 60,
            skittish: Math.random() < skittishChance,
            el: null,
          };
          sims.set(id, sim);
          born.push({ id, x: sim.x, y: sim.y, angle: sim.angle });
        }
        if (born.length) setItems((prev) => [...prev, ...born]);

        // Idle drift: dead still at first, slowly picking up after ~8s.
        const drift = reduceMotion
          ? 0
          : Math.min(50, Math.max(0, elapsed - 8) * 0.6);
        const p = pointer.current;
        const decay = Math.exp(-3 * dt);

        for (const s of sims.values()) {
          if (!s.el || reduceMotion) continue;

          if (s.skittish && p.active) {
            const cx = s.x + SIZE / 2 - p.x;
            const cy = s.y + SIZE / 2 - p.y;
            const dist = Math.hypot(cx, cy) || 1;
            if (dist < FLEE_RADIUS) {
              const push = (1 - dist / FLEE_RADIUS) * 1400 * dt;
              s.fx += (cx / dist) * push;
              s.fy += (cy / dist) * push;
              const speed = Math.hypot(s.fx, s.fy);
              if (speed > 320) {
                s.fx *= 320 / speed;
                s.fy *= 320 / speed;
              }
            }
          }
          s.fx *= decay;
          s.fy *= decay;

          s.x += (s.dx * drift + s.fx) * dt;
          s.y += (s.dy * drift + s.fy) * dt;
          if (drift > 0) s.angle += s.spin * dt;

          if (s.x < 0) {
            s.x = 0;
            s.dx = Math.abs(s.dx);
            s.fx = Math.abs(s.fx) * 0.6;
          } else if (s.x > maxX) {
            s.x = maxX;
            s.dx = -Math.abs(s.dx);
            s.fx = -Math.abs(s.fx) * 0.6;
          }
          if (s.y < 0) {
            s.y = 0;
            s.dy = Math.abs(s.dy);
            s.fy = Math.abs(s.fy) * 0.6;
          } else if (s.y > maxY) {
            s.y = maxY;
            s.dy = -Math.abs(s.dy);
            s.fy = -Math.abs(s.fy) * 0.6;
          }

          s.el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.angle}deg)`;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, reduceMotion]);

  const overlays = useMemo(() => {
    if (!isPlaying || score < MESSAGE_APPEAR_AT) return [];
    const count = Math.min(
      Math.floor((score - MESSAGE_APPEAR_AT) / MESSAGE_EVERY) + 1,
      messages.length,
    );
    return messages.slice(0, count).slice(-MAX_MESSAGES);
  }, [score, isPlaying]);

  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };
  const clearPointer = () => {
    pointer.current.active = false;
  };

  // The more of them there are, the darker and quieter the room gets.
  const dread = Math.min(1, items.length / FULL_DREAD_AT);
  const bg = Math.round(lerp(192, 10, dread));
  // ~118 is where black and white text have equal contrast, so it's the
  // switch point. No CSS transitions on any of this: a lagging background
  // is what used to leave light text sitting on a light room.
  const lightText = bg < 118;

  return (
    <Container
      maxWidth="lg"
      sx={{ py: 2, fontFamily: '"Press Start 2P", cursive' }}
    >
      <Box sx={{ mb: 2, textAlign: "center" }}>
        <Typography variant="h3" gutterBottom>
          Catch Bishwash
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          Catch as many as you can!
        </Typography>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            gap: 3,
            flexWrap: "wrap",
            mb: 2,
          }}
        >
          <Typography>Score: {score}</Typography>
        </Box>
      </Box>

      <Paper
        ref={areaRef}
        elevation={3}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={clearPointer}
        onPointerCancel={clearPointer}
        onPointerUp={(e) => {
          if (e.pointerType === "touch") clearPointer();
        }}
        sx={{
          position: "relative",
          width: "100%",
          height: "60vh",
          overflow: "hidden",
          touchAction: "none",
          imageRendering: "pixelated",
          // MUI's dark-mode elevation tint would skew the contrast maths.
          backgroundImage: "none",
        }}
        style={{
          backgroundColor: `rgb(${bg}, ${bg}, ${Math.round(bg + 6 * dread)})`,
          boxShadow: `inset 0 0 ${Math.round(dread * 180)}px rgba(0, 0, 0, ${
            0.7 * dread
          })`,
        }}
      >
        {!isPlaying && (
          <Button
            variant="contained"
            color="primary"
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 1,
            }}
            size="large"
            onClick={startGame}
          >
            Start Game
          </Button>
        )}
        {overlays.map((msg, i) => (
          <Box
            key={msg}
            sx={{
              position: "absolute",
              top: `${10 + i * 7}%`,
              left: "50%",
              transform: "translateX(-50%)",
              fontSize: `${Math.max(0.6, 1 - i * 0.035)}rem`,
              fontWeight: i < 8 ? "bold" : "normal",
              textTransform: i < 8 ? "none" : "lowercase",
              letterSpacing: i < 8 ? 0 : `${(i - 7) * 0.04}em`,
              color: lightText ? "#f5f5f5" : "#0a0a0a",
              // A soft halo keeps it readable if it's ever near the switch point.
              textShadow: lightText
                ? "0 0 6px rgba(0, 0, 0, 0.9)"
                : "0 0 6px rgba(255, 255, 255, 0.7)",
              // Quieter as they pile up, but never below legible.
              opacity: Math.max(0.5, 0.95 - i * 0.04),
              pointerEvents: "none",
              userSelect: "none",
              whiteSpace: "nowrap",
              fontFamily: '"Courier New", monospace',
              transition: "opacity 1s ease-in",
            }}
          >
            {msg}
          </Box>
        ))}
        {items.map((item) => (
          <Sprite
            key={item.id}
            item={item}
            onCatch={catchBishwash}
            register={register}
          />
        ))}
      </Paper>
    </Container>
  );
};

export default CatchBishwash;
