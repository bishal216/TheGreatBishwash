import { useState } from "react";
import { Box, Container, Typography } from "@mui/material";
import { games } from "@/config/games";
import { categoryMeta, type Category } from "@/config/categories";
import GameCard from "@/components/GameCard";
import BishwashArena from "@/components/BishwashArena";

export default function Home() {
  const [filter, setFilter] = useState<Category | "all">("all");

  const categories = (Object.keys(categoryMeta) as Category[]).filter((c) =>
    games.some((g) => g.category === c),
  );
  const visible =
    filter === "all" ? games : games.filter((g) => g.category === filter);

  const tabs: { key: Category | "all"; label: string; count: number }[] = [
    { key: "all", label: "All", count: games.length },
    ...categories.map((c) => ({
      key: c,
      label: categoryMeta[c].label,
      count: games.filter((g) => g.category === c).length,
    })),
  ];

  return (
    <>
      <Box
        sx={{
          borderBottom: "1px solid",
          borderColor: "divider",
          backgroundImage:
            "radial-gradient(rgba(161,209,177,0.12) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        <Container
          maxWidth="xl"
          sx={{
            py: { xs: 5, md: 9 },
            px: { xs: 2, sm: 4 },
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1.15fr 1fr" },
            gap: { xs: 5, md: 8 },
            alignItems: "center",
            textAlign: "left",
          }}
        >
          <Box>
            <Typography
              variant="h1"
              sx={{
                fontSize: "clamp(2.8rem, 8vw, 5.5rem)",
                fontWeight: 700,
                lineHeight: 1.02,
                letterSpacing: "-0.02em",
              }}
            >
              Catch him
              <br />
              if you can.
            </Typography>
            <Typography
              variant="h6"
              component="p"
              color="text.secondary"
              sx={{ mt: 3, maxWidth: "44ch", fontWeight: 400 }}
            >
              {games.length} small games, none of them going anywhere. Pick one
              below, or start with the one running away from you.
            </Typography>
          </Box>
          <BishwashArena />
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 5, px: { xs: 2, sm: 4 } }}>
        <Box
          role="tablist"
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: { xs: 2, sm: 3 },
            mb: 4,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          {tabs.map((t) => (
            <Box
              key={t.key}
              component="button"
              type="button"
              role="tab"
              aria-selected={filter === t.key}
              onClick={() => setFilter(t.key)}
              sx={{
                font: "inherit",
                fontSize: "1rem",
                background: "none",
                border: "none",
                borderBottom: "2px solid",
                borderColor: filter === t.key ? "primary.main" : "transparent",
                color: filter === t.key ? "primary.main" : "text.secondary",
                py: 1.5,
                mb: "-1px",
                cursor: "pointer",
                "&:hover": { color: "primary.main" },
              }}
            >
              {t.label} {t.count}
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 3,
          }}
        >
          {visible.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </Box>
      </Container>
    </>
  );
}
