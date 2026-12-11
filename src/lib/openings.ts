import { Chess } from 'chess.js';
import data from './openings.json';

// Extra lines kept from before; the named openings below come from the Lichess opening database (CC0).
const LINES = [
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
  'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6',
  'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O',
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6',
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5',
  'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4',
  'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5',
  'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6',
  'e4 e5 Nf3 d6 d4 Bg4',
  'e4 e5 Nc3 Nf6 f4 d5',
  'e4 e5 f4 exf4 Nf3 g5',
  'e4 e5 Bc4 Nf6 d3 c6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6',
  'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6',
  'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7',
  'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6',
  'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7',
  'e4 e6 d4 d5 Nc3 Bb4 e5 c5',
  'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6',
  'e4 e6 d4 d5 Nd2 c5 exd5 exd5',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6',
  'e4 c6 d4 d5 e5 Bf5 Nf3 e6',
  'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6',
  'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6',
  'e4 d5 exd5 Nf6 d4 Nxd5',
  'e4 d6 d4 Nf6 Nc3 g6',
  'e4 g6 d4 Bg7 Nc3 d6',
  'e4 Nf6 e5 Nd5 d4 d6',
  'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3',
  'd4 d5 c4 e6 Nf3 Nf6 Nc3 Be7 Bf4 O-O',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5',
  'd4 d5 c4 c6 Nc3 Nf6 e3 e6',
  'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6',
  'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2',
  'd4 d5 Nf3 Nf6 Bf4 e6 e3 Bd6',
  'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O',
  'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
  'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O',
  'd4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7',
  'd4 Nf6 c4 e6 g3 d5 Bg2 Be7',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5',
  'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
  'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6',
  'd4 f5 g3 Nf6 Bg2 e6',
  'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5',
  'c4 Nf6 Nc3 e6 Nf3 d5 d4',
  'c4 c5 Nf3 Nf6 Nc3 Nc6',
  'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7',
  'Nf3 Nf6 c4 g6 Nc3 Bg7',
  'Nf3 d5 d4 Nf6 c4 e6',
];

// Placement, side to move and castling rights identify a position.
export const bookKey = (fen: string) => fen.split(' ').slice(0, 3).join(' ');

export interface Opening { eco: string; name: string }

let positions: Set<string> | undefined;
let names: Map<string, Opening> | undefined;

function build() {
  if (positions && names) return;
  positions = new Set();
  names = new Map();
  const play = (line: string, opening?: Opening) => {
    const chess = new Chess();
    for (const san of line.split(' ')) {
      try {
        chess.move(san);
      } catch {
        return;
      }
      positions!.add(bookKey(chess.fen()));
    }
    if (opening) names!.set(bookKey(chess.fen()), opening);
  };
  for (const line of LINES) play(line);
  for (const [eco, name, line] of data as [string, string, string][]) play(line, { eco, name });
}

export function isBook(fen: string): boolean {
  build();
  return positions!.has(bookKey(fen));
}

/** The latest named opening reached by a list of positions (before any move first, then after each). */
export function openingFor(fens: string[]): Opening | undefined {
  build();
  for (let i = fens.length - 1; i >= 0; i--) {
    const found = names!.get(bookKey(fens[i]));
    if (found) return found;
  }
  return undefined;
}
