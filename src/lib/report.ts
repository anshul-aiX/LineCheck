import { Chess } from 'chess.js';
import { openingFor } from './openings';
import { treeFromPgn, type GameRecord } from './games';
import { reviewGame, type Grade } from './review';
import type { Settings } from './settings';

export type Phase = 'Opening' | 'Middlegame' | 'Endgame';
export const BAD: Grade[] = ['Inaccuracy', 'Mistake', 'Blunder', 'Miss'];

export interface Played {
  id: string;
  date: string;
  time: string;
  opponent: string;
  color: 'w' | 'b';
  result: 'win' | 'loss' | 'draw' | 'unknown';
  opening: string;
  eco: string;
  yourElo?: number;
  theirElo?: number;
  record: GameRecord;
}

const tag = (pgn: string, name: string) => pgn.match(new RegExp(`\\[${name} "([^"]*)"\\]`))?.[1];

/** One game from the player's point of view. */
export function describe(record: GameRecord, user: string): Played | null {
  const color: 'w' | 'b' = record.you ?? (record.black.toLowerCase() === user.toLowerCase() ? 'b' : 'w');
  const outcome = record.result === '1/2-1/2' ? 'draw' : record.result === '1-0' ? (color === 'w' ? 'win' : 'loss') : record.result === '0-1' ? (color === 'b' ? 'win' : 'loss') : 'unknown';
  let opening = { eco: '', name: 'Unknown opening' };
  try {
    const nodes = treeFromPgn(record.pgn).nodes;
    const fens: string[] = [];
    for (let n = nodes[0]; n; n = nodes[n.children[0]]) {
      fens.push(n.fen);
      if (fens.length > 40 || !n.children.length) break;
    }
    opening = openingFor(fens) ?? opening;
  } catch {
    return null;
  }
  const elo = (c: 'w' | 'b') => Number(tag(record.pgn, c === 'w' ? 'WhiteElo' : 'BlackElo')) || undefined;
  return {
    id: record.id,
    date: record.date,
    time: record.time,
    opponent: color === 'w' ? record.black : record.white,
    color,
    result: outcome,
    opening: opening.name.split(':')[0],
    eco: opening.eco,
    yourElo: elo(color),
    theirElo: elo(color === 'w' ? 'b' : 'w'),
    record,
  };
}

export interface Reviewed {
  /** Your moves only. */
  moves: { grade: Grade; phase: Phase; opening: string }[];
  accuracy: number | null;
}

const phaseOf = (fen: string, ply: number): Phase => {
  const board = fen.split(' ')[0];
  const heavy = board.replace(/[^qrbnQRBN]/g, '').length;
  return ply < 20 ? 'Opening' : heavy <= 6 ? 'Endgame' : 'Middlegame';
};

const KEY = 'linecheck.week';
const stored = (): Record<string, Reviewed> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
};
export const storedReviews = stored;

/** Runs Stockfish over a game once and remembers the counts, so the next visit is instant. */
export async function reviewForReport(game: Played, strength: Settings['strength'], onProgress: (n: number) => void, signal: AbortSignal): Promise<Reviewed> {
  const known = stored()[game.id];
  if (known) return known;
  const nodes = treeFromPgn(game.record.pgn).nodes;
  const moves: string[] = [];
  for (let n = nodes[0]; n.children.length; ) {
    n = nodes[n.children[0]];
    moves.push(n.from + n.to + (n.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''));
  }
  const review = await reviewGame(nodes[0].fen, moves, strength, onProgress, signal);
  const mine = review.moves
    .map((m, i) => ({ grade: m.grade, phase: phaseOf(review.positions[i].fen, i), mover: new Chess(review.positions[i].fen).turn(), opening: game.opening }))
    .filter((m) => m.mover === game.color)
    .map(({ grade, phase, opening }) => ({ grade, phase, opening }));
  const result: Reviewed = { moves: mine, accuracy: review.accuracy[game.color] };
  const all = stored();
  all[game.id] = result;
  const keys = Object.keys(all).slice(-60);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keys.map((k) => [k, all[k]]))));
  } catch {
    // Storage blocked: the counts are used now but not kept.
  }
  return result;
}
