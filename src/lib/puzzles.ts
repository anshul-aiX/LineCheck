import { Chess } from 'chess.js';
import { treeFromPgn, type GameRecord } from './games';
import { dayKey } from './streak';
import { reviewGame, type Grade, type Review } from './review';
import { answers, questions, sanOf, type Side } from './training';
import { notifyChange } from './sync';

/** A position from one of your own games where you went wrong, to be solved again later. */
export interface Puzzle {
  id: string;
  /** The position before your mistake. */
  fen: string;
  /** Moves (e.g. "e2e4") that solve it. */
  solutions: string[];
  /** The move you played in the game. */
  played: string;
  grade: Grade;
  /** "Name vs Name, date" of the game and a label like "14… Nf6". */
  game: string;
  label: string;
  added: number;
  /** Leitner box 0 to 5: the higher, the longer until it comes back. */
  box: number;
  due: number;
  solved: number;
  failed: number;
}

const KEY = 'linecheck.puzzles';
const DAILY = 'linecheck.puzzles.daily';
const DAY = 86_400_000;
const GAPS = [0, 1, 3, 7, 14, 30];
const CAP = 600;

export function loadPuzzles(): Puzzle[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? (saved as Puzzle[]) : [];
  } catch {
    return [];
  }
}

export function savePuzzles(list: Puzzle[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, CAP)));
  } catch {
    // Storage blocked: puzzles last until the tab closes.
  }
  notifyChange();
}

/** Adds puzzles that are not stored yet. Returns how many were new. */
export function addPuzzles(fresh: Puzzle[]): number {
  const list = loadPuzzles();
  const known = new Set(list.map((p) => p.id));
  const added = fresh.filter((p) => !known.has(p.id));
  if (added.length) savePuzzles([...added, ...list]);
  return added.length;
}

const gameName = (r: GameRecord) => [`${r.white} vs ${r.black}`, r.date].filter(Boolean).join(', ');

/** The puzzle for question `i` of a reviewed game. */
export function puzzleAt(review: Review, i: number, record: GameRecord | null | undefined, moves: string[], result?: 'solved' | 'failed'): Puzzle {
  const position = review.positions[i];
  const [, turn, , , , number] = position.fen.split(' ');
  const solved = result === 'solved';
  return {
    id: `${record?.id ?? position.fen}#${i}`,
    fen: position.fen,
    solutions: answers(position.lines, moves[i]),
    played: moves[i],
    grade: review.moves[i].grade,
    game: record ? gameName(record) : 'Your game',
    label: `${number}${turn === 'w' ? '.' : '…'} ${review.moves[i].san}`,
    added: Date.now(),
    box: solved ? 1 : 0,
    due: Date.now() + (solved ? DAY : 0),
    solved: solved ? 1 : 0,
    failed: result === 'failed' ? 1 : 0,
  };
}

/** Reviews a game with the engine and keeps a puzzle for each of your mistakes. */
export async function createPuzzlesFromGame(record: GameRecord, onProgress: (n: number) => void, signal: AbortSignal): Promise<{ made: number; total: number }> {
  const nodes = treeFromPgn(record.pgn).nodes;
  const moves: string[] = [];
  for (let n = nodes[0]; n.children.length; ) {
    n = nodes[n.children[0]];
    moves.push(n.from + n.to + (n.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''));
  }
  const review = await reviewGame(nodes[0].fen, moves, 'fast', onProgress, signal);
  const side: Side = record.you ?? 'both';
  const list = questions(review, side);
  const made = addPuzzles(list.map((i) => puzzleAt(review, i, record, moves)));
  return { made, total: list.length };
}

/** Result of a try: moves the puzzle between boxes. */
export function recordResult(id: string, firstTry: boolean) {
  const list = loadPuzzles();
  const puzzle = list.find((p) => p.id === id);
  if (!puzzle) return;
  puzzle.box = firstTry ? Math.min(5, puzzle.box + 1) : Math.max(0, puzzle.box - 1);
  puzzle.due = Date.now() + GAPS[puzzle.box] * DAY;
  if (firstTry) puzzle.solved++;
  else puzzle.failed++;
  savePuzzles(list);
}

export const removePuzzle = (id: string) => savePuzzles(loadPuzzles().filter((p) => p.id !== id));

// A small seeded shuffle, so the day's set stays the same all day.
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Daily { date: string; ids: string[]; done: string[] }

/** Today's puzzles: due ones first, in a random but steady order. */
export function dailyPuzzles(size = 10): { daily: Daily; puzzles: Puzzle[] } {
  const all = loadPuzzles();
  const today = dayKey(new Date());
  let daily: Daily | null = null;
  try {
    daily = JSON.parse(localStorage.getItem(DAILY) ?? 'null');
  } catch {
    daily = null;
  }
  if (!daily || daily.date !== today) {
    const random = seeded(Number(today.replace(/-/g, '')));
    const shuffle = (list: Puzzle[]) => list.map((p) => [random(), p] as const).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
    const now = Date.now();
    const due = shuffle(all.filter((p) => p.due <= now));
    const rest = shuffle(all.filter((p) => p.due > now));
    daily = { date: today, ids: [...due, ...rest].slice(0, size).map((p) => p.id), done: [] };
    saveDaily(daily);
  } else {
    // Puzzles added later today join the set until it is full.
    const missing = size - daily.ids.length;
    if (missing > 0) {
      const have = new Set(daily.ids);
      const extra = all.filter((p) => !have.has(p.id) && p.due <= Date.now()).slice(0, missing);
      if (extra.length) {
        daily = { ...daily, ids: [...daily.ids, ...extra.map((p) => p.id)] };
        saveDaily(daily);
      }
    }
  }
  const byId = new Map(all.map((p) => [p.id, p]));
  return { daily, puzzles: daily.ids.flatMap((id) => byId.get(id) ?? []) };
}

export function saveDaily(daily: Daily) {
  try {
    localStorage.setItem(DAILY, JSON.stringify(daily));
  } catch {
    // Storage blocked.
  }
}

export const solutionText = (p: Puzzle) => p.solutions.map((uci) => sanOf(p.fen, uci)).join(' or ');
export const sideToMove = (p: Puzzle): 'white' | 'black' => (new Chess(p.fen).turn() === 'w' ? 'white' : 'black');
