// A square is face up (true) or face down (false). Pressing a square flips it
// and the squares directly above, below, left and right of it. The goal is to
// get every square face up.

export const SIZES = [3, 4, 5, 6];

// The squares a press touches: the square itself plus its existing neighbours,
// so a corner touches 3, an edge 4 and anywhere else 5.
export const affected = (n: number, index: number): number[] => {
  const row = Math.floor(index / n);
  const col = index % n;
  const squares = [index];
  if (row > 0) squares.push(index - n);
  if (row < n - 1) squares.push(index + n);
  if (col > 0) squares.push(index - 1);
  if (col < n - 1) squares.push(index + 1);
  return squares;
};

export const press = (
  board: boolean[],
  n: number,
  index: number,
): boolean[] => {
  const next = [...board];
  for (const square of affected(n, index)) next[square] = !next[square];
  return next;
};

export const isSolved = (board: boolean[]) => board.every(Boolean);

export const countUp = (board: boolean[]) => board.filter(Boolean).length;

// A fresh puzzle: mostly face down, and always solvable. It is made by
// pressing random squares on a solved board (every press undoes itself, so
// pressing the same squares again solves it), keeping only boards where few
// squares are face up.
export const scramble = (n: number): boolean[] => {
  const total = n * n;
  const mostUp = Math.floor(total * 0.3);
  let board: boolean[] = [];
  for (let attempt = 0; attempt < 5000; attempt++) {
    board = Array<boolean>(total).fill(true);
    for (let square = 0; square < total; square++) {
      if (Math.random() < 0.5) board = press(board, n, square);
    }
    if (countUp(board) <= mostUp) return board;
  }
  return board;
};
