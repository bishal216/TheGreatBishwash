import { solveQuickly } from "./FifteenSolver";

// Runs the search off the main thread so the page never freezes.
self.addEventListener("message", (event: MessageEvent<number[]>) => {
  self.postMessage(solveQuickly(event.data));
});
