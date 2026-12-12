import { Chess, DEFAULT_POSITION } from 'chess.js';

/** The game as a tree, so trying another move keeps the earlier line as a variation. */
export interface MoveNode {
  id: number;
  parent: number;
  children: number[];
  fen: string;
  san: string;
  from: string;
  to: string;
  /** Seconds left on the mover's clock after this move, when the PGN has it. */
  clock?: number;
}
export interface Game {
  nodes: MoveNode[];
  current: number;
}

export const newGame = (fen = DEFAULT_POSITION): Game => ({
  nodes: [{ id: 0, parent: -1, children: [], fen, san: '', from: '', to: '' }],
  current: 0,
});

/** The position at a node, with its history so repetition draws are detected. */
export function chessAt(game: Game, id = game.current): Chess {
  const line: string[] = [];
  for (let n = id; n > 0; n = game.nodes[n].parent) line.unshift(game.nodes[n].san);
  const chess = new Chess(game.nodes[0].fen);
  line.forEach((san) => chess.move(san));
  return chess;
}

/** Returns null if the move is not legal here. */
export function play(game: Game, from: string, to: string, promotion?: string): { game: Game; san: string } | null {
  const chess = chessAt(game);
  let move;
  try {
    move = chess.move({ from, to, promotion });
  } catch {
    return null;
  }
  const parent = game.nodes[game.current];
  const existing = parent.children.find((id) => game.nodes[id].san === move.san);
  if (existing !== undefined) return { game: { ...game, current: existing }, san: move.san };

  const id = game.nodes.length;
  const nodes = game.nodes.map((n) => (n.id === parent.id ? { ...n, children: [...n.children, id] } : n));
  nodes.push({ id, parent: parent.id, children: [], fen: chess.fen(), san: move.san, from, to });
  return { game: { nodes, current: id }, san: move.san };
}

export function statusText(chess: Chess): string {
  const side = chess.turn() === 'w' ? 'White' : 'Black';
  if (chess.isCheckmate()) return `Checkmate. ${side === 'White' ? 'Black' : 'White'} wins.`;
  if (chess.isStalemate()) return 'Stalemate. Draw.';
  if (chess.isInsufficientMaterial()) return 'Draw: not enough pieces to mate.';
  if (chess.isThreefoldRepetition()) return 'Draw by repetition.';
  if (chess.isDraw()) return 'Draw by the fifty-move rule.';
  return `${side} to move${chess.inCheck() ? ' (check)' : ''}`;
}

/** The game as one line of moves, so a side line can branch off it. */
export function gameFromMoves(rootFen: string, sans: string[], fens: string[], ucis: string[]): Game {
  const game = newGame(rootFen);
  sans.forEach((san, i) => {
    const id = i + 1;
    game.nodes[i].children.push(id);
    game.nodes.push({ id, parent: i, children: [], fen: fens[i + 1], san, from: ucis[i].slice(0, 2), to: ucis[i].slice(2, 4) });
  });
  return game;
}
