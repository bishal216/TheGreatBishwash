import type { ReactNode } from "react";
import { Box } from "@mui/material";

// A selectable option button used on the games' setup screens.
export default function Choice({
  selected,
  onClick,
  children,
  sx,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  sx?: object;
  label?: string;
}) {
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      sx={{
        font: "inherit",
        cursor: "pointer",
        borderRadius: 2,
        color: "text.primary",
        bgcolor: selected ? "background.paper" : "transparent",
        border: "2px solid",
        borderColor: selected ? "primary.main" : "divider",
        "&:hover": { borderColor: "primary.main" },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
