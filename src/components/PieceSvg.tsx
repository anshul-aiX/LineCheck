import type { ReactElement } from 'react';
import type { PieceType } from '../lib/chess';

// Plain, flat pieces drawn for this site: solid shapes with no engraving.
const SHAPES: Record<PieceType, ReactElement> = {
  P: (
    <>
      <circle cx="50" cy="30" r="13" />
      <path d="M38 48 H62 C60 60 66 70 70 82 H30 C34 70 40 60 38 48 Z" />
    </>
  ),
  R: <path d="M27 20 H39 V30 H44 V20 H56 V30 H61 V20 H73 V42 L66 50 V72 L73 82 H27 L34 72 V50 L27 42 Z" />,
  N: (
    <>
      <path d="M30 82 C30 62 36 48 46 40 L35 38 L38 26 L50 16 L52 8 L59 20 C74 26 76 44 72 58 C70 68 70 76 70 82 Z" />
      <circle cx="53" cy="28" r="2.6" className="eye" />
    </>
  ),
  B: (
    <>
      <circle cx="50" cy="14" r="6" />
      <ellipse cx="50" cy="38" rx="15" ry="21" />
      <path d="M40 56 H60 C60 66 64 72 70 82 H30 C36 72 40 66 40 56 Z" />
      <path d="M50 28 L58 38" className="cut" />
    </>
  ),
  Q: (
    <>
      <path d="M28 82 L22 34 L34 54 L36 26 L44 52 L50 20 L56 52 L64 26 L66 54 L78 34 L72 82 Z" />
      {[22, 36, 50, 64, 78].map((x, i) => <circle key={x} cx={x} cy={i % 2 === 0 ? 29 : 21} r="5" />)}
    </>
  ),
  K: (
    <>
      <path d="M46 8 H54 V16 H62 V24 H54 V32 H46 V24 H38 V16 H46 Z" />
      <path d="M30 82 C28 62 36 50 42 40 H58 C64 50 72 62 70 82 Z" />
    </>
  ),
};

export default function SimplePiece({ type, color }: { type: PieceType; color: 'w' | 'b' }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" className={`simple-piece ${color}`} style={{ display: 'block', userSelect: 'none' }} aria-hidden="true">
      <rect x="22" y="84" width="56" height="7" rx="3.5" />
      {SHAPES[type]}
    </svg>
  );
}
