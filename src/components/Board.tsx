import { useSettings } from '../lib/settings';
import { FILES, GLYPH, type PieceType, type Position } from '../lib/chess';
import SimplePiece from './PieceSvg';
import { CburnettPiece } from './Cburnett';

interface Props {
  position: Position;
  highlight?: string[];
  coordinates?: boolean;
  label?: string;
}

/** A still board for diagrams. The playable one is PlayBoard. */
export default function Board({ position, highlight = [], coordinates = true, label = 'Chess board' }: Props) {
  const { settings } = useSettings();
  const labels = coordinates && settings.coordinates;
  return (
    <div className="board" role="img" aria-label={label}>
      {Array.from({ length: 64 }, (_, i) => {
        const row = Math.floor(i / 8);
        const col = i % 8;
        const rank = 8 - row;
        const name = `${FILES[col]}${rank}`;
        const piece = position[name];
        const tone = highlight.includes(name) ? 'mark' : (col + rank) % 2 === 0 ? 'light' : 'dark';
        return (
          <div key={name} className={`square ${tone}`}>
            {labels && col === 0 && <span className="rank">{rank}</span>}
            {labels && row === 7 && <span className="file">{FILES[col]}</span>}
            {piece && (settings.pieces === 'cburnett' ? (
              <span className="piece plain"><CburnettPiece code={piece} /></span>
            ) : settings.pieces === 'simple' ? (
              <span className="piece plain"><SimplePiece type={piece[1] as PieceType} color={piece[0] as 'w' | 'b'} /></span>
            ) : (
              <span className={`piece ${piece[0]}`}>{GLYPH[piece[1] as PieceType]}</span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
