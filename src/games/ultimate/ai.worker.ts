import type { Game } from "./engine";
import { type Level, chooseMove } from "./ai";

// Thinking happens off the main thread so the page never freezes.
self.addEventListener(
  "message",
  (event: MessageEvent<{ game: Game; level: Level }>) => {
    self.postMessage(chooseMove(event.data.game, event.data.level));
  },
);
