import { Chess, type Move, type Square } from 'chess.js';
import { workerUrl } from './engine';
import { isBook } from './openings';
import type { Settings } from './settings';

export const GRADES = ['Brilliant', 'Great', 'Good', 'Best', 'Book', 'Inaccuracy', 'Mistake', 'Blunder', 'Miss'] as const;
export type Grade = (typeof GRADES)[number];

export interface ReviewedMove {
  san: string;
  grade: Grade;
  /** The engine's preferred move in that position, in coordinates. */
  best: string;
  accuracy: number;
}

export interface Score {
  /** From the side to move: centipawns, or moves to mate. */
  value: number;
  mate: boolean;
  move: string;
  /** The engine's expected continuation, in coordinates. */
  pv: string[];
}

export interface PositionInfo {
  fen: string;
  /** Up to three best moves, strongest first. Empty when the game is over. */
  lines: Score[];
  /** White's share of the evaluation bar and its label. */
  share: number;
  label: string;
}

export interface Review {
  moves: ReviewedMove[];
  /** One more than the moves: the position before each move, then the last one. */
  positions: PositionInfo[];
  accuracy: { w: number | null; b: number | null };
  counts: Record<Grade, { w: number; b: number }>;
}

// Search per position. Lighter than live analysis because every move is checked.
export const EFFORT: Record<Settings['strength'], { depth: number; ms: number }> = {
  fast: { depth: 12, ms: 1000 },
  normal: { depth: 16, ms: 3000 },
  deep: { depth: 20, ms: 7000 },
};

/** Chance of winning (0–100) for a centipawn score; the curve Lichess publishes. */
export const winChance = (s: Score) =>
  s.mate ? (s.value > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * s.value));

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** Material the side to move can win by capturing on a square. */
function exchange(chess: Chess, square: Square): number {
  const captures = chess.moves({ verbose: true }).filter((m) => m.to === square && m.captured);
  if (!captures.length) return 0;
  const cheapest = captures.reduce((a, b) => (VALUE[b.piece] < VALUE[a.piece] ? b : a));
  chess.move(cheapest);
  const gain = VALUE[cheapest.captured!] - exchange(chess, square);
  chess.undo();
  return Math.max(0, gain);
}

/** Did the move offer a piece (knight or more) for less than it is worth? */
function isSacrifice(move: Move): boolean {
  if (move.piece === 'p' || move.piece === 'k' || move.promotion) return false;
  const offered = exchange(new Chess(move.after), move.to);
  return offered - (move.captured ? VALUE[move.captured] : 0) >= 2;
}

function grade(move: Move, best: Score, second: Score | undefined, after: Score, opponentLoss: number, beforeOpponent: number) {
  const winBefore = winChance(best);
  const isBest = move.lan === best.move;
  // `after` is scored for the opponent, so flip it.
  const winAfter = isBest ? Math.max(winBefore, 100 - winChance(after)) : 100 - winChance(after);
  const loss = Math.max(0, winBefore - winAfter);
  const accuracy = Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

  const grade = ((): Grade => {
    if (loss < 2 && winAfter >= 45 && winChance(second ?? best) < 97 && second && isSacrifice(move)) return 'Brilliant';
    // The only good move: every other choice is clearly worse. Plain recaptures do not count.
    if (isBest && second && winBefore - winChance(second) >= 15 && !move.captured && !move.san.endsWith('#')) return 'Great';
    if (isBest || loss < 0.5 || move.san.endsWith('#')) return 'Best';
    if (loss < 5) return 'Good';
    // The opponent slipped and the chance was not taken.
    if (loss >= 10 && opponentLoss >= 10 && winAfter >= beforeOpponent - 5) return 'Miss';
    if (loss < 10) return 'Inaccuracy';
    if (loss < 20) return 'Mistake';
    return 'Blunder';
  })();

  return { grade, accuracy, loss, winBefore };
}

/** Runs one Stockfish search at a time. */
async function startEngine(signal: AbortSignal) {
  const worker = new Worker(await workerUrl());
  let listen: (line: string) => void = () => {};
  let fail: (e: Error) => void = () => {};
  const stop = () => {
    worker.terminate();
    fail(new Error('stopped'));
  };
  signal.addEventListener('abort', stop);
  worker.onmessage = (e) => listen(String(e.data));
  worker.onerror = () => fail(new Error('The engine could not start.'));

  const ask = (commands: string[], until: string, each?: (line: string) => void) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(new Error('stopped'));
      const timer = window.setTimeout(() => reject(new Error('The engine stopped responding.')), 30000);
      const done = (error?: Error) => {
        window.clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      };
      fail = done;
      listen = (line) => {
        each?.(line);
        if (line.startsWith(until)) done();
      };
      commands.forEach((c) => worker.postMessage(c));
    });

  await ask(['uci'], 'uciok');
  await ask(['setoption name MultiPV value 3', 'ucinewgame', 'isready'], 'readyok');
  return { ask, quit: () => worker.terminate() };
}

/** Evaluation of a position from White's side. */
function describe(chess: Chess, scores: Score[]): PositionInfo {
  const best = scores[0];
  const white = chess.turn() === 'w';
  const share = (white ? winChance(best) : 100 - winChance(best)) / 100;
  let label: string;
  if (chess.isCheckmate()) label = white ? '0-1' : '1-0';
  else if (chess.isGameOver()) label = '½';
  else if (best.mate) label = `M${Math.abs(best.value)}`;
  else label = (Math.abs(best.value) / 100).toFixed(1);
  return {
    fen: chess.fen(),
    lines: chess.isGameOver() ? [] : scores,
    share: chess.isGameOver() && !chess.isCheckmate() ? 0.5 : share,
    label,
  };
}

/** How many engines to run at once: about half the processor cores, fewer on a phone. */
function workerCount(): number {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
  const phone = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  return Math.max(1, Math.min(phone ? 2 : 4, Math.floor(cores / 2)));
}

export async function reviewGame(
  rootFen: string,
  uciMoves: string[],
  strength: Settings['strength'],
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<Review> {
  const chess = new Chess(rootFen);
  const moves = uciMoves.map((u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  const total = moves.length;
  const { depth, ms } = EFFORT[strength];

  // Every position is searched on its own, so several engines work on different positions at once.
  const fens: string[] = [rootFen];
  const over: { mate: boolean; over: boolean }[] = [];
  const replay = new Chess(rootFen);
  over.push({ mate: replay.isCheckmate(), over: replay.isGameOver() });
  moves.forEach((m) => {
    replay.move(m.san);
    fens.push(replay.fen());
    over.push({ mate: replay.isCheckmate(), over: replay.isGameOver() });
  });
  const crew = Math.max(1, Math.min(workerCount(), total + 1));
  const engines: Awaited<ReturnType<typeof startEngine>>[] = [];
  const scores: Score[][] = new Array(total + 1);
  let next = 0;
  let finished = 0;
  try {
    for (let k = 0; k < crew; k++) engines.push(await startEngine(signal));
    await Promise.all(
      engines.map(async (engine) => {
        for (;;) {
          const i = next++;
          if (i > total) return;
          if (over[i].over) {
            scores[i] = [{ value: over[i].mate ? -1 : 0, mate: over[i].mate, move: '', pv: [] }];
          } else {
            const found: Score[] = [];
            const history = uciMoves.slice(0, i).join(' ');
            await engine.ask(
              [`position fen ${rootFen}${history ? ` moves ${history}` : ''}`, `go depth ${depth} movetime ${ms}`],
              'bestmove',
              (line) => {
                const m = !/bound/.test(line) && line.match(/multipv (\d+) score (cp|mate) (-?\d+) .* pv (.+)$/);
                if (!m) return;
                const pv = m[4].split(' ');
                found[Number(m[1]) - 1] = { value: Number(m[3]), mate: m[2] === 'mate', move: pv[0], pv };
              },
            );
            if (!found[0]) throw new Error('The engine gave no answer.');
            scores[i] = found;
          }
          finished++;
          onProgress(Math.min(finished, total), total);
        }
      }),
    );
  } finally {
    engines.forEach((e) => e.quit());
  }
  const positions: PositionInfo[] = [];
  const again = new Chess(rootFen);
  for (let i = 0; i <= total; i++) {
    if (i > 0) again.move(moves[i - 1].san);
    positions.push(describe(again, scores[i]));
  }

  const counts = Object.fromEntries(GRADES.map((g) => [g, { w: 0, b: 0 }])) as Review['counts'];
  const accuracies = { w: [] as number[], b: [] as number[] };
  const reviewed: ReviewedMove[] = [];
  let inBook = true;
  let opponentLoss = 0;
  let beforeOpponent = 50;

  moves.forEach((move, i) => {
    const [best, second] = scores[i];
    const result = grade(move, best, second, scores[i + 1][0], opponentLoss, beforeOpponent);
    inBook = inBook && isBook(move.after);
    const name: Grade = inBook ? 'Book' : result.grade;
    const accuracy = inBook ? 100 : result.accuracy;
    counts[name][move.color]++;
    accuracies[move.color].push(accuracy);
    reviewed.push({ san: move.san, grade: name, best: best.move, accuracy });
    // For the next player: how much was just given away, and where they stood before it.
    opponentLoss = inBook ? 0 : result.loss;
    beforeOpponent = 100 - result.winBefore;
  });

  // Average of the plain and harmonic means, so one bad blunder counts.
  const score = (list: number[]) => {
    if (!list.length) return null;
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    const harmonic = list.length / list.reduce((a, b) => a + 1 / Math.max(b, 1), 0);
    return (mean + harmonic) / 2;
  };

  return {
    moves: reviewed,
    accuracy: { w: score(accuracies.w), b: score(accuracies.b) },
    counts,
    positions,
  };
}
