import { BLANK, type Mode } from "../puzzle/engine";
import { solveQuickly } from "./FifteenSolver";
import { solveRotate } from "./RotateSolver";
import { solveShift } from "./ShiftSolver";

// Every board from `tiles` to the solved one, or null if none was found.
export const solveBoard = (mode: Mode, tiles: number[]): number[][] | null => {
  if (mode === "shift") return solveShift(tiles);
  if (mode === "rotate") return solveRotate(tiles);
  // Slide: the board calls the gap 16, the slide solver calls it 0.
  const solution = solveQuickly(tiles.map((t) => (t === BLANK ? 0 : t)));
  return solution && solution.map((s) => s.map((t) => (t === 0 ? BLANK : t)));
};
