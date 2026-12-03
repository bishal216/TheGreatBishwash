import type { Mode } from "../puzzle/engine";
import { solveBoard } from "./solve";

// Runs the search off the main thread so the page never freezes.
self.addEventListener(
  "message",
  (event: MessageEvent<{ mode: Mode; tiles: number[] }>) => {
    self.postMessage(solveBoard(event.data.mode, event.data.tiles));
  },
);
