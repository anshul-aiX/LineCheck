import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Chess, type Square } from 'chess.js';
import type { ChessboardOptions } from 'react-chessboard';
import PlayBoard from './PlayBoard';
import { pieceName } from '../lib/chess';
import { PieceGlyph } from './Cburnett';
import { feedback } from '../lib/feedback';
import { useSettings } from '../lib/settings';
import GradeBadge from './GradeBadge';
import type { Grade } from '../lib/review';
import Celebrate, { type Cheer } from './Celebrate';

const LAST: CSSProperties = { backgroundColor: '#e5b93c' };
const SELECTED: CSSProperties = { backgroundColor: '#d9a21f' };
const CHECK: CSSProperties = { background: 'radial-gradient(circle, #d0392b 20%, rgba(208,57,43,.55) 55%, transparent 75%), var(--dark)' };
const DOT = 'radial-gradient(circle, rgba(46,29,18,.38) 17%, transparent 19%)';
const RING = 'radial-gradient(circle, transparent 62%, rgba(46,29,18,.38) 64%, rgba(46,29,18,.38) 76%, transparent 78%)';

interface Props {
  fen: string;
  /** Squares of the last move. */
  last?: string[];
  orientation: 'white' | 'black';
  /** Extra square colours, e.g. a hint. */
  marks?: Record<string, CSSProperties>;
  arrows?: ChessboardOptions['arrows'];
  /** Leave out to make the board view-only. Return false to put the piece back. */
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  /** A move grade shown on a square, popping in. */
  badge?: { square: string; grade: Grade };
  /** A short celebration over the board. */
  cheer?: Cheer | null;
}

/** A board that only allows legal moves: dots, check highlight and promotion. */
export default function MoveBoard({ fen, last = [], orientation, marks = {}, arrows = [], onMove, badge, cheer }: Props) {
  const { settings } = useSettings();
  const chess = useMemo(() => new Chess(fen), [fen]);
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [fen, onMove === undefined]);

  const targets = useMemo(
    () => (selected ? chess.moves({ square: selected as Square, verbose: true }) : []),
    [chess, selected],
  );
  const isMine = (square: string) => !!onMove && chess.get(square as Square)?.color === chess.turn();

  const tryMove = (from: string, to: string): boolean => {
    const options = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
    if (!options.length) {
      feedback('illegal', settings);
      return false;
    }
    setSelected(null);
    if (options[0].promotion) {
      setPromotion({ from, to });
      return false;
    }
    return onMove!(from, to);
  };

  const clickSquare = (square: string) => {
    if (!onMove) return;
    if (promotion) return setPromotion(null);
    if (selected && targets.some((m) => m.to === square)) return void tryMove(selected, square);
    if (isMine(square)) return setSelected(selected === square ? null : square);
    if (selected) feedback('illegal', settings);
    setSelected(null);
  };

  const styles: Record<string, CSSProperties> = {};
  // Only the square the piece moved to is marked, not the one it left.
  const arrived = last.at(-1);
  if (arrived) styles[arrived] = LAST;
  if (chess.inCheck()) {
    const king = chess.findPiece({ type: 'k', color: chess.turn() })[0];
    if (king) styles[king] = CHECK;
  }
  Object.assign(styles, marks);
  if (selected) styles[selected] = SELECTED;
  targets.forEach((m) => {
    styles[m.to] = { ...styles[m.to], backgroundImage: m.captured ? RING : DOT, cursor: 'pointer' };
  });

  return (
    <div className="board-wrap">
      <PlayBoard
        overlay={badge && <BoardBadge badge={badge} orientation={orientation} />}
        options={{
          id: 'play',
          position: fen,
          boardOrientation: orientation,
          squareStyles: styles,
          arrows: selected ? [] : arrows,
          allowDragOffBoard: false,
          canDragPiece: ({ square }) => !!square && isMine(square),
          onPieceDrag: ({ square }) => setSelected((cur) => (cur === square ? cur : square)),
          onSquareClick: ({ square }) => clickSquare(square),
          onPieceDrop: ({ sourceSquare, targetSquare }) =>
            !!targetSquare && targetSquare !== sourceSquare && tryMove(sourceSquare, targetSquare),
        }}
      />
      {cheer && <Celebrate cheer={cheer} />}
      {promotion && (
        <div className="promotion" role="dialog" aria-label="Choose a piece to promote to" onClick={() => setPromotion(null)}>
          <div className="card">
            {(['Q', 'R', 'B', 'N'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`swatch piece ${chess.turn()}`}
                aria-label={pieceName(`${chess.turn()}${t}`)}
                onClick={() => onMove?.(promotion.from, promotion.to, t.toLowerCase())}
              >
                <PieceGlyph code={`${chess.turn()}${t}`} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BoardBadge({ badge, orientation }: { badge: { square: string; grade: Grade }; orientation: 'white' | 'black' }) {
  const file = badge.square.charCodeAt(0) - 97;
  const rank = Number(badge.square[1]);
  const white = orientation === 'white';
  return (
    <div className="board-badges" aria-hidden="true">
      <div className="board-badge" key={`${badge.square}${badge.grade}`} style={{ left: `${(white ? file : 7 - file) * 12.5}%`, top: `${(white ? 8 - rank : rank - 1) * 12.5}%` }}>
        <GradeBadge grade={badge.grade} />
      </div>
    </div>
  );
}
