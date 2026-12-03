export type Player = "X" | "O";
export type Cell = Player | null;
// A small board is open (null), won by a player, or drawn (full, no winner).
export type BoardStatus = Player | "draw" | null;

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const other = (player: Player): Player => (player === "X" ? "O" : "X");

export const POSITION_NAMES = [
  "top-left",
  "top",
  "top-right",
  "left",
  "center",
  "right",
  "bottom-left",
  "bottom",
  "bottom-right",
];

export type Win = { player: Player; line: number[] };

export const findWin = (values: Cell[]): Win | null => {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (values[a] && values[a] === values[b] && values[a] === values[c]) {
      return { player: values[a], line };
    }
  }
  return null;
};

export const boardStatus = (cells: Cell[]): BoardStatus =>
  findWin(cells)?.player ?? (cells.every(Boolean) ? "draw" : null);

export type Game = {
  cells: Cell[][];
  turn: Player;
  // The small board the current player must play in, or null for any open one.
  forced: number | null;
  last: { board: number; cell: number } | null;
};

export const newGame = (first: Player = "X"): Game => ({
  cells: Array.from({ length: 9 }, () => Array<Cell>(9).fill(null)),
  turn: first,
  forced: null,
  last: null,
});

export const statusesOf = (cells: Cell[][]): BoardStatus[] =>
  cells.map(boardStatus);

export type Outcome = {
  winner: Player | null;
  // The three small boards that won it.
  line: number[] | null;
  draw: boolean;
  over: boolean;
};

export const outcomeOf = (statuses: BoardStatus[]): Outcome => {
  const win = findWin(
    statuses.map((s): Cell => (s === "X" || s === "O" ? s : null)),
  );
  const draw = !win && statuses.every((s) => s !== null);
  return {
    winner: win?.player ?? null,
    line: win?.line ?? null,
    draw,
    over: win !== null || draw,
  };
};

export const countWon = (statuses: BoardStatus[], player: Player) =>
  statuses.filter((s) => s === player).length;

// Which small boards the current player may play in right now.
export const playableBoards = (
  game: Game,
  statuses: BoardStatus[],
  over: boolean,
): boolean[] =>
  statuses.map(
    (status, board) =>
      !over &&
      status === null &&
      (game.forced === null || game.forced === board),
  );

// Play a mark. Returns the new game, or null if the move isn't allowed.
export const play = (game: Game, board: number, cell: number): Game | null => {
  const statuses = statusesOf(game.cells);
  if (outcomeOf(statuses).over) return null;
  if (!playableBoards(game, statuses, false)[board]) return null;
  if (game.cells[board][cell]) return null;

  const cells = game.cells.map((row) => [...row]);
  cells[board][cell] = game.turn;
  return {
    cells,
    turn: other(game.turn),
    // Sending the opponent to a decided board lets them play anywhere.
    forced: boardStatus(cells[cell]) === null ? cell : null,
    last: { board, cell },
  };
};
