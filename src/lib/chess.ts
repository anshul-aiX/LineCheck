export type Color = 'w' | 'b';
export type PieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
export type Piece = `${Color}${PieceType}`;
export type Position = Partial<Record<string, Piece>>;

export const FILES = 'abcdefgh';
export const PIECE_TYPES: PieceType[] = ['K', 'Q', 'R', 'B', 'N', 'P'];

// U+FE0E asks the browser for the text glyph, not the emoji.
export const GLYPH: Record<PieceType, string> = {
  K: '♚︎', Q: '♛︎', R: '♜︎',
  B: '♝︎', N: '♞︎', P: '♟︎',
};

const NAMES: Record<PieceType, string> = {
  K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn',
};

export const pieceName = (p: Piece) => `${p[0] === 'w' ? 'White' : 'Brown'} ${NAMES[p[1] as PieceType]}`;

export function startPosition(): Position {
  const back: PieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const pos: Position = {};
  back.forEach((type, i) => {
    const file = FILES[i];
    pos[`${file}1`] = `w${type}`;
    pos[`${file}2`] = 'wP';
    pos[`${file}7`] = 'bP';
    pos[`${file}8`] = `b${type}`;
  });
  return pos;
}

export function toFen(pos: Position, turn: Color): string {
  const rows: string[] = [];
  for (let rank = 8; rank >= 1; rank--) {
    let row = '';
    let gap = 0;
    for (const file of FILES) {
      const p = pos[`${file}${rank}`];
      if (!p) {
        gap++;
        continue;
      }
      if (gap) row += gap;
      gap = 0;
      row += p[0] === 'w' ? p[1] : p[1].toLowerCase();
    }
    rows.push(row + (gap || ''));
  }
  let castle = '';
  if (pos.e1 === 'wK') castle += (pos.h1 === 'wR' ? 'K' : '') + (pos.a1 === 'wR' ? 'Q' : '');
  if (pos.e8 === 'bK') castle += (pos.h8 === 'bR' ? 'k' : '') + (pos.a8 === 'bR' ? 'q' : '');
  return `${rows.join('/')} ${turn} ${castle || '-'} - 0 1`;
}

/** Reads the piece placement and side to move from a FEN. Null if it is malformed. */
export function fromFen(fen: string): { position: Position; turn: Color } | null {
  const [placement, turn = 'w'] = fen.trim().split(/\s+/);
  const rows = placement?.split('/') ?? [];
  if (rows.length !== 8 || (turn !== 'w' && turn !== 'b')) return null;
  const position: Position = {};
  for (let r = 0; r < 8; r++) {
    let file = 0;
    for (const char of rows[r]) {
      if (/[1-8]/.test(char)) {
        file += Number(char);
        continue;
      }
      if (!/[kqrbnp]/i.test(char) || file > 7) return null;
      const color = char === char.toUpperCase() ? 'w' : 'b';
      position[`${FILES[file]}${8 - r}`] = `${color}${char.toUpperCase() as PieceType}`;
      file++;
    }
    if (file !== 8) return null;
  }
  return { position, turn };
}
