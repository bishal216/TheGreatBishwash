export const SIZE = 4;
// In Slide mode this tile is the empty gap. In every mode, solved is 1..16.
export const BLANK = SIZE * SIZE;

export type Mode = "slide" | "shift" | "rotate";
export const MODES: Mode[] = ["slide", "shift", "rotate"];

export const MODE_INFO: Record<
  Mode,
  { label: string; hint: string; how: string }
> = {
  slide: {
    label: "Slide",
    hint: "Slide tiles into the gap.",
    how: "Click a tile next to the gap to slide it in. Tiles that can move have a mint outline. Tile 16 is the gap, so the gap should finish in the bottom-right corner.",
  },
  shift: {
    label: "Shift",
    hint: "Push a whole row or column around the edge.",
    how: "Use the arrows around the board to push a whole row or column one step. Whatever falls off one edge comes back on the opposite side.",
  },
  rotate: {
    label: "Rotate",
    hint: "Spin any 2×2 block clockwise.",
    how: "Press a ↻ button to turn the four tiles around it one step clockwise. There is a button at every point where four tiles meet.",
  },
};

export const isMode = (value: string | null): value is Mode =>
  MODES.includes(value as Mode);

const solved = () => Array.from({ length: SIZE * SIZE }, (_, i) => i + 1);

export const isSolved = (tiles: number[]) =>
  tiles.every((tile, i) => tile === i + 1);

const neighbours = (index: number): number[] => {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const result: number[] = [];
  if (row > 0) result.push(index - SIZE);
  if (row < SIZE - 1) result.push(index + SIZE);
  if (col > 0) result.push(index - 1);
  if (col < SIZE - 1) result.push(index + 1);
  return result;
};

// Slide: swap a tile with the gap if they touch. Returns null if it can't move.
export const slideMove = (tiles: number[], index: number): number[] | null => {
  const blank = tiles.indexOf(BLANK);
  if (!neighbours(blank).includes(index)) return null;
  const next = [...tiles];
  [next[index], next[blank]] = [next[blank], next[index]];
  return next;
};

// Shift: move a row or column one step, wrapping around the edge.
export const shiftLine = (
  tiles: number[],
  axis: "row" | "col",
  index: number,
  step: 1 | -1,
): number[] => {
  const next = [...tiles];
  for (let i = 0; i < SIZE; i++) {
    const to = (i + step + SIZE) % SIZE;
    const fromIdx = axis === "row" ? index * SIZE + i : i * SIZE + index;
    const toIdx = axis === "row" ? index * SIZE + to : to * SIZE + index;
    next[toIdx] = tiles[fromIdx];
  }
  return next;
};

// Rotate: spin the 2x2 block whose top-left cell is (row, col) clockwise.
export const rotateBlock = (
  tiles: number[],
  row: number,
  col: number,
): number[] => {
  const at = (r: number, c: number) => r * SIZE + c;
  const a = at(row, col);
  const b = at(row, col + 1);
  const c = at(row + 1, col + 1);
  const d = at(row + 1, col);
  const next = [...tiles];
  next[b] = tiles[a];
  next[c] = tiles[b];
  next[d] = tiles[c];
  next[a] = tiles[d];
  return next;
};

const randomInt = (max: number) => Math.floor(Math.random() * max);

// Shuffle by playing random legal moves from the solved board, so every
// result is guaranteed solvable.
export const shuffled = (mode: Mode): number[] => {
  let tiles = solved();
  do {
    tiles = solved();
    let previousBlank = -1;
    for (let n = 0; n < 200; n++) {
      if (mode === "slide") {
        const blank = tiles.indexOf(BLANK);
        const options = neighbours(blank).filter((i) => i !== previousBlank);
        tiles = slideMove(tiles, options[randomInt(options.length)])!;
        previousBlank = blank;
      } else if (mode === "shift") {
        tiles = shiftLine(
          tiles,
          Math.random() < 0.5 ? "row" : "col",
          randomInt(SIZE),
          Math.random() < 0.5 ? 1 : -1,
        );
      } else {
        tiles = rotateBlock(tiles, randomInt(SIZE - 1), randomInt(SIZE - 1));
      }
    }
  } while (isSolved(tiles));
  return tiles;
};
