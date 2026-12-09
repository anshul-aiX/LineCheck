# LineCheck.Com

Chess game review website. React + TypeScript + Vite.

## Run it
Needs [Node.js](https://nodejs.org) 22 or newer.

    npm install
    npm run dev

Then open the address it prints (usually http://localhost:5173).

## Other commands
- `npm run build` — type check and build for hosting (`dist/`)
- `npm run build:preview` — one self-contained HTML file (`dist-preview/`)

## Layout
- `src/pages` — one file per page
- `src/components` — board, sidebar, shared pieces
- `src/lib` — chess rules helpers, move tree, sounds and the sample game
- `src/styles.css` — colours and layout

## Not connected yet
Sign in and Premium. Saved games are kept in the browser only.

## Libraries
- [Stockfish.js](https://github.com/nmrugg/stockfish.js) for analysis. It is GPLv3: keep the credit in the footer and the licence file in `public/engine`.
- [chess.js](https://github.com/jhlywa/chess.js) for the rules
- [react-chessboard](https://github.com/Clariity/react-chessboard) for the playable board
