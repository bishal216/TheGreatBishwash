# The Great Bishwash

A collection of small browser games built with React, TypeScript, and Vite.

**[Play the games](https://bishal216.github.io/TheGreatBishwash/)**

## Games

| Game | Category | Description |
| --- | --- | --- |
| Catch Bishwash | Arcade | Chase Bishwash as he moves around the screen. |
| Picture Puzzle | Puzzle | Reassemble the picture in Slide, Shift, or Rotate mode. |
| Flip | Puzzle | Flip every card until all of them show the Kangaroo side. |
| n-ordle | Word | Solve several word boards at the same time. |
| Ultimate Tic-Tac-Toe | Strategy | Play nine connected Tic-Tac-Toe boards, where each move determines the opponent's next board. |

The picture puzzle also keeps support for the former Fifteen Puzzle routes, redirecting them to the matching puzzle mode.

## Tech stack

- React 19
- TypeScript
- Vite
- React Router
- Material UI
- Tailwind CSS
- Framer Motion

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm

### Run locally

```bash
git clone https://github.com/bishal216/TheGreatBishwash.git
cd TheGreatBishwash
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and create a production build. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run the TypeScript compiler without emitting files. |
| `npm run lint` | Check the codebase with ESLint. |
| `npm run lint:fix` | Apply available ESLint fixes. |

## Project structure

```text
src/
├── components/       Shared navigation and game UI
├── config/           Game catalog and category metadata
├── games/            Individual games and puzzle engines
├── pages/            Home and game route pages
├── App.tsx           Routes and application shell
├── main.tsx          React entry point
└── index.css         Global theme and Tailwind setup
```
