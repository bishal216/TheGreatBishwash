# The Great Bishwash

A small collection of browser games, all starring Bishwash. Pick a game from
the home page and play; there are no accounts and nothing to install.

Built with React 19, TypeScript, Vite, MUI, Tailwind and Framer Motion.

## Games

| Game | Category | What it is |
| --- | --- | --- |
| **Catch Bishwash** (`overwhelm`) | Arcade | Catch Bishwash. He keeps coming. Nothing ever ends. |
| **Bishwash Crossing** (`crossing`) | Arcade | Hop forward across roads, rivers and train tracks. The screen creeps up behind you. |
| **Bishwash Pop** (`pop`) | Arcade | Pop bouncing bubbles that split in two. Power-ups, lives and a clock. |
| **Whack-a-Bishwash** (`whack`) | Arcade | Whack Bishwash as he pops up. Combos and golden bonuses, and robots you must leave alone. |
| **Bishwash Blocks** (`blocks`) | Arcade | Falling-block stacking with hold, ghost piece, wall kicks and levels. Clear four rows for a BISHWASH! |
| **Bishwash Sand** (`sand`) | Puzzle | Falling blocks that turn to sand. Join a colour from wall to wall to clear it, and chain the rest. |
| **Bishwash Arrows** (`arrows`) | Puzzle | Slide every arrow out of the board, in the right order. Every puzzle is solvable. |
| **Picture Puzzle** (`picture-puzzle`) | Puzzle | Rebuild the picture in Slide, Shift or Rotate mode. Each mode has a solver. |
| **Flip** (`flip`) | Puzzle | Pressing a square flips it and its neighbours. Get every square face up. |
| **n-ordle** (`nordle`) | Word | Wordle on several boards at once. |
| **Ultimate Tic-Tac-Toe** (`ultimate-tic-tac-toe`) | Strategy | Nine boards in one. Play with a friend or against the computer. |

The text in brackets is the game's id, which is also its URL, for example
`/TheGreatBishwash/pop`.

## Running it

You need Node 20, which is what CI uses.

```bash
npm ci          # install exactly what package-lock.json says
npm run dev     # start the dev server with hot reload
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Typecheck, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run typecheck` | TypeScript only, no output |
| `npm run lint` | ESLint (also checks formatting) |
| `npm run lint:fix` | ESLint, fixing what it can |

## How it's laid out

```
src/
  config/
    games.ts        the list of games (the one place a game is registered)
    categories.ts   category names shown on the home page
  pages/            Home (the grid of games) and GamePage (wraps any game)
  components/       shared pieces: GameCard, GameThumb, Navbar, Button
  games/
    Pop.tsx         one component per game...
    pop/            ...plus a folder of that game's own code
```

Most games follow the same small pattern, which keeps them easy to read and
to test:

- **`engine.ts`** holds the rules as plain functions and data, with no React
  or DOM. It can be run and tested on its own.
- **`render.ts`** (canvas games) draws a frame from the engine's state.
- **`HowToPlay.tsx`** is the rules dialog opened from the game screen.
- **`Game.tsx`** is the React component. It handles input, runs the
  animation loop and shows the overlays.

Best scores are kept in `localStorage`. Reads and writes are wrapped in
`try`/`catch`, so a browser that blocks storage just forgets the score.

## Adding a game

1. Write the component in `src/games/YourGame.tsx` with a default export.
   Put its engine and helpers in `src/games/yourgame/`.
2. Register it in `src/config/games.ts`: give it an `id` (this becomes the
   URL), a `title`, a one-line `description`, the `component` and a
   `category`.
3. Add a small picture for its card: a `case` for your `id` in
   `src/components/GameThumb.tsx`.
4. Add a `HowToPlay.tsx` if the rules need explaining.
5. Run `npm run lint`, `npm run typecheck` and `npm run build`.

Adding a new category means adding it to the union type in `games.ts` and to
`categoryMeta` in `categories.ts`.

## Deployment

Every push to `main` runs the workflow in `.github/workflows/ci.yml`. It
typechecks, lints and builds, then publishes `dist/` to GitHub Pages.

The site lives under `/TheGreatBishwash`, which is set in two places: `base`
in `vite.config.ts` and `basename` on the router in `src/App.tsx`. If the
repository is renamed, change both.

## Future games

Ideas, not promises. Roughly in order of how well they'd fit.

**Arcade**
- [ ] **Snake**, where every pickup adds another Bishwash to the tail
- [ ] **Breakout**, with Bishwash bricks

**Puzzle**
- [ ] **Nonogram** (picross) that reveals a Bishwash portrait when solved
- [ ] **2048**-style merging
- [ ] **Sokoban**, pushing Bishwash around
- [ ] **Minesweeper**
- [ ] **Sudoku**

**Strategy**
- [ ] **Connect Four** against the computer
- [ ] **Reversi** (Othello)
- [ ] **Checkers**

**Card**
- [ ] **Memory match**
- [ ] **Solitaire**

The Card category exists but has no games yet.

**Smaller improvements**
- [ ] Show each game's best score on its card on the home page
- [ ] A sound on/off switch for the arcade games
- [ ] Code-split each game so the first page load is smaller (the build
      currently warns about a chunk over 500 kB)
- [ ] Some automated tests, starting with the game engines
