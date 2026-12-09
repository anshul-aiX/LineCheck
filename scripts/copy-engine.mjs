// Copies Stockfish (GPLv3) out of node_modules so the website can serve it.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = (file) => new URL(`../node_modules/stockfish/${file}`, import.meta.url);
const to = (file) => new URL(`../public/engine/${file}`, import.meta.url);

mkdirSync(to(''), { recursive: true });
copyFileSync(from('bin/stockfish-19-lite-single.js'), to('stockfish.js'));
copyFileSync(from('bin/stockfish-19-lite-single.wasm'), to('stockfish.wasm'));
copyFileSync(from('Copying.txt'), to('LICENSE.txt'));
