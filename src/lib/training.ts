import { Chess, type Move } from 'chess.js';
import { winChance, type Grade, type Review, type Score } from './review';

export const TRIES = 5;
const TRAIN: Grade[] = ['Inaccuracy', 'Mistake', 'Blunder', 'Miss'];

export type Side = 'w' | 'b' | 'both';

/** Indexes of the moves the player will be asked to improve on. */
export function questions(review: Review, side: Side): number[] {
  return review.moves.flatMap((move, i) => {
    const [placement, mover, , , , number] = review.positions[i].fen.split(' ');
    // Never on the very first move of a game: that is just choosing an opening.
    if (number === '1' && placement.replace(/[^a-z]/gi, '').length === 32) return [];
    return TRAIN.includes(move.grade) && (side === 'both' || side === mover) ? [i] : [];
  });
}

/** Hopeless positions: only the engine's first choice counts there. */
export const isLost = (best: Score) => winChance(best) < 20;

/**
 * The moves that solve a question: the engine's top three, leaving out any that
 * are themselves clearly bad, and the move that was played in the game.
 */
export function answers(lines: Score[], played: string): string[] {
  const best = lines[0];
  if (isLost(best)) return [best.move];
  return lines
    .slice(0, 3)
    .filter((line, i) => i === 0 || (line.move !== played && winChance(best) - winChance(line) < 10))
    .map((line) => line.move);
}

export const toMove = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

export function sanOf(fen: string, uci: string): string {
  try {
    return new Chess(fen).move(toMove(uci)).san;
  } catch {
    return uci;
  }
}

const NAME: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Follows a line and reports the material the side starting it comes out with. */
function follow(fen: string, pv: string[]) {
  const chess = new Chess(fen);
  const mover = chess.turn();
  const moves: Move[] = [];
  let material = 0;
  let settled = 0;
  for (const uci of pv.slice(0, 7)) {
    let move: Move;
    try {
      move = chess.move(toMove(uci));
    } catch {
      break;
    }
    moves.push(move);
    const gain = (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0);
    material += move.color === mover ? gain : -gain;
    // Count only after the other side has had a chance to take back.
    if (moves.length % 2 === 0 || !move.captured) settled = material;
  }
  return { moves, material: settled, text: moves.map((m) => m.san).join(' ') };
}

const amount = (points: number) =>
  points >= 8 ? 'a queen' : points >= 5 ? 'a rook' : points >= 3 ? 'a piece' : points === 2 ? 'material' : 'a pawn';

/** Why the engine's move is good, in plain words built from its own line. */
export function whyBest(fen: string, line: Score, withLine = true): string {
  const { moves, material, text } = follow(fen, line.pv);
  const move = moves[0];
  if (!move) return '';
  let reason: string;
  if (move.san.endsWith('#')) reason = 'is checkmate';
  else if (line.mate && line.value > 0) reason = `forces checkmate in ${line.value}`;
  else if (material >= 1) reason = `wins ${amount(material)}`;
  else if (move.san.startsWith('O-O')) reason = 'brings the king to safety and activates a rook';
  else if (move.captured) reason = `takes the ${NAME[move.captured]} on ${move.to}`;
  else if (move.san.endsWith('+')) reason = 'gives check and keeps the initiative';
  else if ('nb'.includes(move.piece) && /[18]$/.test(move.from)) reason = `develops the ${NAME[move.piece]}`;
  else if (move.piece === 'p' && /[de][45]/.test(move.to)) reason = 'claims space in the centre';
  else reason = `puts the ${NAME[move.piece]} on a better square`;
  return `${move.san} ${reason}.${withLine && moves.length > 1 ? ` Main line: ${text}.` : ''}`;
}

/** What the opponent can do after the move that was played. */
export function whyBad(review: Review, i: number): string {
  const after = review.positions[i + 1];
  const reply = after.lines[0];
  const san = review.moves[i].san;
  if (!reply) return '';
  const { moves, material } = follow(after.fen, reply.pv);
  if (!moves.length) return '';
  if (reply.mate && reply.value > 0) return `After ${san}, ${moves[0].san} leads to checkmate in ${reply.value}.`;
  if (material >= 1) return `After ${san}, the reply ${moves[0].san} wins ${amount(material)}.`;
  return `After ${san}, the reply ${moves[0].san} gives the opponent the better of it.`;
}

/** A line of play as numbered moves, e.g. 16. Nf3 Nf6 17. d4. */
export function variation(fen: string, pv: string[], max = 10): { san: string; label: string }[] {
  const chess = new Chess(fen);
  const out: { san: string; label: string }[] = [];
  for (const uci of pv.slice(0, max)) {
    const number = chess.moveNumber();
    const white = chess.turn() === 'w';
    let move: Move;
    try {
      move = chess.move(toMove(uci));
    } catch {
      break;
    }
    out.push({ san: move.san, label: white ? `${number}.` : out.length === 0 ? `${number}…` : '' });
  }
  return out;
}

const share = (line: Score) => winChance(line);

/** A deeper explanation of one engine move: its idea, what follows, and how it compares with the best. */
export function describeLine(fen: string, line: Score, best: Score, rank: number): { san: string; verdict: string; idea: string; next: string; result: string } {
  const { moves, material } = follow(fen, line.pv);
  const san = sanOf(fen, line.move);
  const gap = Math.round(share(best) - share(line));
  const verdict = rank === 0
    ? 'The engine’s first choice.'
    : gap <= 1 ? 'Practically as good as the first choice.' : `About ${gap} points less winning chance than the first choice.`;
  const idea = whyBest(fen, line, false);
  const reply = moves[1];
  const rest = moves.slice(2, 6).map((m) => m.san).join(' ');
  const next = reply
    ? `The best reply is ${reply.san}${rest ? `, and play could continue ${rest}` : ''}.`
    : 'The game ends here.';
  let result: string;
  if (line.mate) result = line.value > 0 ? `This leads to checkmate in ${line.value}.` : `This line runs into checkmate in ${Math.abs(line.value)}.`;
  else {
    const pawns = line.value / 100;
    const size = Math.abs(pawns);
    const word = size < 0.3 ? 'The position stays about equal' : pawns > 0 ? `You end up about ${size.toFixed(1)} pawns better` : `You end up about ${size.toFixed(1)} pawns worse`;
    result = `${word}${material >= 1 ? `, after winning ${amount(material)}` : ''}.`;
  }
  return { san, verdict, idea, next, result };
}
