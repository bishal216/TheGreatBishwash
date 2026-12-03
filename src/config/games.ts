import React from "react";

// Game components
import CatchBishwash from "@/games/CatchBishwash";
import PicturePuzzle from "@/games/PicturePuzzle";
import Flip from "@/games/Flip";
import Nordle from "@/games/Nordle";
import UltimateTicTacToe from "@/games/UltimateTicTacToe";
export interface Game {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType;
  category: "arcade" | "puzzle" | "word" | "card" | "strategy";
  // Shown on the card when one game comes in several modes.
  variants?: string[];
}

export const games: Game[] = [
  {
    id: "overwhelm",
    title: "Catch Bishwash",
    description: "Everything slips away.",
    component: CatchBishwash,
    category: "arcade",
  },
  {
    id: "picture-puzzle",
    title: "Picture Puzzle",
    description: "Put Bishwash back together. Slide it, shift it or spin it.",
    component: PicturePuzzle,
    category: "puzzle",
    variants: ["Slide", "Shift", "Rotate"],
  },
  {
    id: "flip",
    title: "Flip",
    description:
      "Press a square to flip it and its four neighbours. Get every square face up.",
    component: Flip,
    category: "puzzle",
  },
  {
    id: "nordle",
    title: "n-ordle",
    description: "Guess the words on multiple boards simultaneously!",
    component: Nordle,
    category: "word",
  },
  {
    id: "ultimate-tic-tac-toe",
    title: "Ultimate Tic-Tac-Toe",
    description:
      "Nine small boards, one big board. Where you play sends your opponent.",
    component: UltimateTicTacToe,
    category: "strategy",
    variants: ["2 players", "vs Computer"],
  },
];
