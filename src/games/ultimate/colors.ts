import type { Player } from "./engine";

// X is the theme's mint, O is the sand used for "right letter, wrong spot" in
// n-ordle, so the two read clearly apart on the dark background.
export const PLAYER_COLOR: Record<Player, string> = {
  X: "#a1d1b1",
  O: "#d9b45a",
};
