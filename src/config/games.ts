import React from "react";

// Game components
import CatchBishwash from "@/games/CatchBishwash";
import Arrows from "@/games/Arrows";
import Blocks from "@/games/Blocks";
import Crossing from "@/games/Crossing";
import Pop from "@/games/Pop";
import Sand from "@/games/Sand";
import Whack from "@/games/Whack";
import PicturePuzzle from "@/games/PicturePuzzle";
import Quoridor from "@/games/Quoridor";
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
    id: "crossing",
    title: "Bishwash Crossing",
    description: "Hop forward through traffic, rivers and trains. Don't stop.",
    component: Crossing,
    category: "arcade",
  },
  {
    id: "pop",
    title: "Bishwash Pop",
    description: "Pop the bouncing Bishwashes. Every pop splits one into two.",
    component: Pop,
    category: "arcade",
  },
  {
    id: "whack",
    title: "Whack-a-Bishwash",
    description: "Whack Bishwash as he pops up. Leave the robots alone.",
    component: Whack,
    category: "arcade",
  },
  {
    id: "blocks",
    title: "Bishwash Blocks",
    description:
      "Stack the falling blocks. Clear four rows at once for a BISHWASH!",
    component: Blocks,
    category: "arcade",
  },
  {
    id: "sand",
    title: "Bishwash Sand",
    description:
      "Blocks that turn to sand. Connect a colour wall to wall to clear it.",
    component: Sand,
    category: "puzzle",
  },
  {
    id: "arrows",
    title: "Bishwash Arrows",
    description: "Slide every arrow out of the maze. Mind what's in the way.",
    component: Arrows,
    category: "puzzle",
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
  {
    id: "quoridor",
    title: "Quoridor",
    description: "Race across the board, or wall your opponent in.",
    component: Quoridor,
    category: "strategy",
  },
];
