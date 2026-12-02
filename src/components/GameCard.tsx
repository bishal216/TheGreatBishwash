import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { Game } from "@/config/games";
import { categoryMeta } from "@/config/categories";
import GameThumb from "@/components/GameThumb";

interface Props {
  game: Game;
}

export default function GameCard({ game }: Props) {
  return (
    <Box
      component={Link}
      to={`/${game.id}`}
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        textDecoration: "none",
        color: "text.primary",
        bgcolor: "background.paper",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
        transition: "border-color 0.2s, transform 0.2s",
        "&:hover, &:focus-visible": {
          borderColor: "primary.main",
          transform: "translateY(-4px)",
          outline: "none",
        },
        "&:hover .thumb, &:focus-visible .thumb": { transform: "scale(1.06)" },
      }}
    >
      <Box sx={{ overflow: "hidden" }}>
        <Box className="thumb" sx={{ transition: "transform 0.3s" }}>
          <GameThumb id={game.id} />
        </Box>
      </Box>
      <Box sx={{ p: 2.5 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
          {game.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {game.description}
        </Typography>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 0.75,
            mt: 1.5,
          }}
        >
          <Typography variant="caption" color="primary">
            {categoryMeta[game.category].label}
          </Typography>
          {game.variants?.map((variant) => (
            <Typography
              key={variant}
              variant="caption"
              color="text.secondary"
              sx={{
                px: 0.75,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
              }}
            >
              {variant}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
