import { Chess } from 'chess.js';
import { toFen, type Color, type Piece, type Position } from './chess';

/** Why a set-up position cannot be played, or null if it is fine. */
export function positionProblem(position: Position, turn: Color): string | null {
  const count = (p: Piece) => Object.values(position).filter((v) => v === p).length;
  if (count('wK') !== 1 || count('bK') !== 1) return 'Place exactly one white king and one brown king.';
  if (Object.entries(position).some(([square, p]) => p?.[1] === 'P' && /[18]$/.test(square))) {
    return 'Pawns cannot stand on the first or last rank.';
  }
  try {
    new Chess(toFen(position, turn));
    // The side that just moved must not still be in check.
    if (new Chess(toFen(position, turn === 'w' ? 'b' : 'w')).inCheck()) {
      return `${turn === 'w' ? 'Black' : 'White'} is in check, so it must be their turn.`;
    }
  } catch {
    return 'This position is not possible in chess.';
  }
  return null;
}
