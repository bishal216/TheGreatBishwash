import type { Game } from "@/config/games";

export type Category = Game["category"];

export const categoryMeta: Record<Category, { label: string }> = {
  arcade: { label: "Arcade" },
  puzzle: { label: "Puzzle" },
  word: { label: "Word" },
  card: { label: "Card" },
  strategy: { label: "Strategy" },
};
