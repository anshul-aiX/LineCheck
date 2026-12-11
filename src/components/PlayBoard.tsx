import type { ReactNode } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { GLYPH, PIECE_TYPES } from '../lib/chess';
import SimplePiece from './PieceSvg';
import { CburnettPiece } from './Cburnett';
import { useSettings } from '../lib/settings';

// The site's white-and-brown pieces, drawn for react-chessboard.
const pieces: NonNullable<ChessboardOptions['pieces']> = Object.fromEntries(
  ['w', 'b'].flatMap((color) =>
    PIECE_TYPES.map((type) => [
      `${color}${type}`,
      () => (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block', userSelect: 'none' }}>
          <text
            x="50" y="53" textAnchor="middle" dominantBaseline="central" fontSize="80"
            paintOrder="stroke"
            style={{
              fill: color === 'w' ? 'var(--pw)' : 'var(--pb)',
              stroke: color === 'w' ? 'var(--pe)' : 'var(--pbs)',
              strokeWidth: 3,
              filter: 'drop-shadow(0 2px 2px rgba(46,29,18,.35))',
            }}
          >
            {GLYPH[type]}
          </text>
        </svg>
      ),
    ]),
  ),
);

const simple: NonNullable<ChessboardOptions['pieces']> = Object.fromEntries(
  ['w', 'b'].flatMap((color) =>
    PIECE_TYPES.map((type) => [`${color}${type}`, () => <SimplePiece type={type} color={color as 'w' | 'b'} />]),
  ),
);

const lichess: NonNullable<ChessboardOptions['pieces']> = Object.fromEntries(
  ['w', 'b'].flatMap((color) => PIECE_TYPES.map((type) => [`${color}${type}`, () => <CburnettPiece code={`${color}${type}`} />])),
);

export default function PlayBoard({ options, overlay }: { options: ChessboardOptions; overlay?: ReactNode }) {
  const { settings } = useSettings();
  return (
    <div className="board-frame">
      <Chessboard
        options={{
          pieces: settings.pieces === 'simple' ? simple : settings.pieces === 'cburnett' ? lichess : pieces,
          showNotation: settings.coordinates,
          lightSquareStyle: { backgroundColor: 'var(--light)' },
          darkSquareStyle: { backgroundColor: 'var(--dark)' },
          lightSquareNotationStyle: { color: 'var(--note-light)', fontWeight: 700 },
          darkSquareNotationStyle: { color: 'var(--note-dark)', fontWeight: 700 },
          // Small enough not to cover the pieces on a phone.
          alphaNotationStyle: { position: 'absolute', bottom: 1, right: 3, fontSize: 'clamp(8px, 2.2vw, 11px)', lineHeight: 1, userSelect: 'none' },
          numericNotationStyle: { position: 'absolute', top: 2, left: 2, fontSize: 'clamp(8px, 2.2vw, 11px)', lineHeight: 1, userSelect: 'none' },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(255,253,246,.85)' },
          animationDurationInMs: 130,
          // Pick a piece up after a tiny movement so it follows the finger straight away.
          dragActivationDistance: 2,
          draggingPieceStyle: { transform: 'scale(1.12)', transition: 'none', cursor: 'grabbing', filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.35))' },
          draggingPieceGhostStyle: { opacity: 0.3, transition: 'none' },
          allowDrawingArrows: true,
          ...options,
        }}
      />
      {overlay}
    </div>
  );
}
