// Solver for Rotate mode, where the only move is turning a 2x2 block
// clockwise.
//
// It solves the board in three stages, each an exact breadth-first search over
// just the tiles involved: the top row, then the second row, then the whole
// bottom half. Later stages only use blocks that don't touch tiles already
// in place. Every stage is guaranteed to finish, so this always solves it.

import { SIZE, isSolved, rotateBlock } from "../puzzle/engine";

type State = number[];

const BLOCK_COUNT = (SIZE - 1) ** 2;
const BLOCKS = Array.from({ length: BLOCK_COUNT }, (_, b) => {
  const row = Math.floor(b / (SIZE - 1));
  const col = b % (SIZE - 1);
  const topLeft = row * SIZE + col;
  // Clockwise: top-left -> top-right -> bottom-right -> bottom-left.
  return {
    row,
    col,
    cells: [topLeft, topLeft + 1, topLeft + SIZE + 1, topLeft + SIZE],
  };
});

// Where a tile at each cell lands when block b turns.
const MOVE_TO = BLOCKS.map((block) => {
  const map = Array.from({ length: SIZE * SIZE }, (_, cell) => cell);
  block.cells.forEach((cell, i) => {
    map[cell] = block.cells[(i + 1) % 4];
  });
  return map;
});

const packed = (cells: number[]) => cells.reduce((k, c) => k * 16 + c, 0);

// Shortest list of blocks to turn so that `tiles` all reach their home cells,
// using only the `allowed` blocks. Every other tile is ignored.
const placeTiles = (
  board: State,
  tiles: number[],
  allowed: number[],
): number[] | null => {
  const goalKey = packed(tiles.map((t) => t - 1));
  const begin = tiles.map((t) => board.indexOf(t));
  const beginKey = packed(begin);
  if (beginKey === goalKey) return [];

  const cameFrom = new Map<number, [number, number]>([[beginKey, [-1, -1]]]);
  let frontier = [begin];
  while (frontier.length) {
    const next: number[][] = [];
    for (const cells of frontier) {
      const key = packed(cells);
      for (const b of allowed) {
        const moved = cells.map((c) => MOVE_TO[b][c]);
        const movedKey = packed(moved);
        if (cameFrom.has(movedKey)) continue;
        cameFrom.set(movedKey, [key, b]);
        if (movedKey === goalKey) {
          const blocks: number[] = [];
          for (let k = movedKey; cameFrom.get(k)![0] !== -1; ) {
            const [previous, block] = cameFrom.get(k)!;
            blocks.push(block);
            k = previous;
          }
          return blocks.reverse();
        }
        next.push(moved);
      }
    }
    frontier = next;
  }
  return null;
};

const blocksFromRow = (row: number) =>
  BLOCKS.map((b, i) => (b.row >= row ? i : -1)).filter((i) => i >= 0);

export const solveRotate = (start: State): State[] | null => {
  const rowTiles = (row: number) =>
    Array.from({ length: SIZE }, (_, c) => row * SIZE + c + 1);

  const stages: [tiles: number[], allowed: number[]][] = [
    [rowTiles(0), blocksFromRow(0)],
    [rowTiles(1), blocksFromRow(1)],
    [[...rowTiles(2), ...rowTiles(3)], blocksFromRow(2)],
  ];

  let board = start;
  const states: State[] = [start];
  for (const [tiles, allowed] of stages) {
    const blocks = placeTiles(board, tiles, allowed);
    if (!blocks) return null;
    for (const b of blocks) {
      board = rotateBlock(board, BLOCKS[b].row, BLOCKS[b].col);
      states.push(board);
    }
  }
  return isSolved(board) ? states : null;
};
