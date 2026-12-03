import { affected } from "./engine";

// Finds the fewest presses that turn every square face up, or null if the
// board can't be solved.
//
// Pressing a square twice cancels out and the order doesn't matter, so a
// solution is just a set of squares to press once each. That makes it a
// system of equations over two values: for each square, the presses that touch
// it must flip it an odd number of times if it is face down, and an even
// number if it is face up. Gaussian elimination solves it. Some boards have
// several solutions (every 4x4 has 16 if it has any), so this tries them all
// and keeps the one with the fewest presses.
export const solve = (board: boolean[], n: number): number[] | null => {
  const total = n * n;

  // rows[i][j] = 1 if pressing square j flips square i; the last column is
  // whether square i needs flipping.
  const rows = Array.from({ length: total }, () => new Uint8Array(total + 1));
  for (let j = 0; j < total; j++) {
    for (const i of affected(n, j)) rows[i][j] = 1;
  }
  for (let i = 0; i < total; i++) rows[i][total] = board[i] ? 0 : 1;

  // Reduce to row echelon form.
  const pivotOfRow: number[] = [];
  const isPivot = Array<boolean>(total).fill(false);
  let rank = 0;
  for (let col = 0; col < total && rank < total; col++) {
    let pick = -1;
    for (let i = rank; i < total; i++) {
      if (rows[i][col]) {
        pick = i;
        break;
      }
    }
    if (pick < 0) continue;
    [rows[rank], rows[pick]] = [rows[pick], rows[rank]];
    for (let i = 0; i < total; i++) {
      if (i !== rank && rows[i][col]) {
        for (let k = col; k <= total; k++) rows[i][k] ^= rows[rank][k];
      }
    }
    pivotOfRow[rank] = col;
    isPivot[col] = true;
    rank++;
  }

  // A row reading "0 = 1" means there is no solution.
  for (let i = rank; i < total; i++) if (rows[i][total]) return null;

  // One solution: free squares unpressed, the rest follow.
  const particular = new Uint8Array(total);
  for (let r = 0; r < rank; r++) particular[pivotOfRow[r]] = rows[r][total];

  // Press patterns that change nothing; adding one to a solution gives
  // another solution.
  const free = [...Array(total).keys()].filter((c) => !isPivot[c]);
  const nullspace = free.map((f) => {
    const v = new Uint8Array(total);
    v[f] = 1;
    for (let r = 0; r < rank; r++) v[pivotOfRow[r]] = rows[r][f];
    return v;
  });

  const weight = (v: Uint8Array) => v.reduce((sum, x) => sum + x, 0);
  let best = particular;
  let bestWeight = weight(particular);
  if (nullspace.length <= 16) {
    for (let mask = 1; mask < 1 << nullspace.length; mask++) {
      const candidate = particular.slice();
      nullspace.forEach((v, k) => {
        if ((mask >> k) & 1)
          for (let i = 0; i < total; i++) candidate[i] ^= v[i];
      });
      const w = weight(candidate);
      if (w < bestWeight) {
        best = candidate;
        bestWeight = w;
      }
    }
  }

  return [...best.keys()].filter((i) => best[i]);
};
