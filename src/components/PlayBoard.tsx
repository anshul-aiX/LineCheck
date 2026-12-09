import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { GLYPH, PIECE_TYPES } from '../lib/chess';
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
            fill={color === 'w' ? '#fffdf6' : '#4a2810'} stroke="#4a2810" strokeWidth={color === 'w' ? 3 : 0}
            paintOrder="stroke" style={{ filter: 'drop-shadow(0 2px 2px rgba(46,29,18,.35))' }}
          >
            {GLYPH[type]}
          </text>
        </svg>
      ),
    ]),
  ),
);

export default function PlayBoard({ options }: { options: ChessboardOptions }) {
  const { settings } = useSettings();
  return (
    <div className="board-frame">
      <Chessboard
        options={{
          pieces,
          showNotation: settings.coordinates,
          lightSquareStyle: { backgroundColor: 'var(--light)' },
          darkSquareStyle: { backgroundColor: 'var(--dark)' },
          lightSquareNotationStyle: { color: '#3b2415', fontWeight: 700 },
          darkSquareNotationStyle: { color: '#3b2415', fontWeight: 700 },
          // Small enough not to cover the pieces on a phone.
          alphaNotationStyle: { position: 'absolute', bottom: 1, right: 3, fontSize: 'clamp(8px, 2.2vw, 11px)', lineHeight: 1, userSelect: 'none' },
          numericNotationStyle: { position: 'absolute', top: 2, left: 2, fontSize: 'clamp(8px, 2.2vw, 11px)', lineHeight: 1, userSelect: 'none' },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(255,253,246,.85)' },
          animationDurationInMs: 180,
          dragActivationDistance: 5,
          allowDrawingArrows: true,
          ...options,
        }}
      />
    </div>
  );
}
