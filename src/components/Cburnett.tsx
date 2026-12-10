import wK from '../assets/cburnett/wK.svg';
import wQ from '../assets/cburnett/wQ.svg';
import wR from '../assets/cburnett/wR.svg';
import wB from '../assets/cburnett/wB.svg';
import wN from '../assets/cburnett/wN.svg';
import wP from '../assets/cburnett/wP.svg';
import bK from '../assets/cburnett/bK.svg';
import bQ from '../assets/cburnett/bQ.svg';
import bR from '../assets/cburnett/bR.svg';
import bB from '../assets/cburnett/bB.svg';
import bN from '../assets/cburnett/bN.svg';
import bP from '../assets/cburnett/bP.svg';
import { GLYPH, type PieceType } from '../lib/chess';
import { useSettings } from '../lib/settings';

// The "cburnett" piece set by Colin M.L. Burnett (GPLv2+), as used on Lichess.
const URLS: Record<string, string> = { wK, wQ, wR, wB, wN, wP, bK, bQ, bR, bB, bN, bP };

export function CburnettPiece({ code }: { code: string }) {
  return <img className="cb-piece" src={URLS[code]} alt="" draggable={false} />;
}

/** A piece for buttons and menus: the picture when that set is chosen, the letter symbol otherwise. */
export function PieceGlyph({ code }: { code: string }) {
  const { settings } = useSettings();
  return settings.pieces === 'cburnett' ? <CburnettPiece code={code} /> : <>{GLYPH[code[1] as PieceType]}</>;
}
