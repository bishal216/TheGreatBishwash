import React from "react";

// Game components
import CatchBishwash from "@/games/CatchBishwash";
import FifteenPuzzle from "@/games/FifteenPuzzle";
import FifteenPuzzleSlider from "@/games/FifteenPuzzleVariation";
import RotatePuzzleGame from "@/games/FifteenPuzzleVariationB";
import Flip from "@/games/Flip";
import Nordle from "@/games/Nordle";
import UltimateTicTacToe from "@/games/UltimateTicTacToe";
export interface Game {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType;
  category: "arcade" | "puzzle" | "word" | "card" | "strategy";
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
    id: "fifteen-puzzle",
    title: "Fifteen Puzzle",
    description: "A classic sliding puzzle game.",
    component: FifteenPuzzle,
    category: "puzzle",
  },
  {
    id: "fifteen-puzzle-variation",
    title: "Sixteen Puzzle",
    description: "A variation of the classic sliding puzzle game.",
    component: FifteenPuzzleSlider,
    category: "puzzle",
  },
  {
    id: "fifteen-puzzle-variation-b",
    title: "Rotate Puzzle",
    description: "A unique puzzle game with rotating blocks.",
    component: RotatePuzzleGame,
    category: "puzzle",
  },
  {
    id: "flip",
    title: "Flip",
    description: "Flip cards so it's always Kangaroo side up.",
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
  },
];
