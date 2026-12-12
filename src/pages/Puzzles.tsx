import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Link } from 'react-router-dom';
import MoveBoard from '../components/MoveBoard';
import GradeBadge from '../components/GradeBadge';
import { useSeo } from '../lib/seo';
import { useSettings } from '../lib/settings';
import { celebrate, cueFor, feedback } from '../lib/feedback';
import { type Cheer } from '../components/Celebrate';
import { dailyPuzzles, loadPuzzles, recordResult, saveDaily, sideToMove, solutionText, type Daily, type Puzzle } from '../lib/puzzles';
import { recordToday } from '../lib/streak';
import { sanOf } from '../lib/training';

const HINT = { backgroundColor: '#7fb069' };

export default function Puzzles() {
  useSeo({ title: 'Puzzles | LineCheck.Com', path: '/puzzles', noindex: true });
  const { settings } = useSettings();
  const initial = useMemo(() => dailyPuzzles(), []);
  const [daily, setDaily] = useState<Daily>(initial.daily);
  const [puzzles] = useState<Puzzle[]>(initial.puzzles);
  const total = loadPuzzles().length;

  const remaining = puzzles.filter((p) => !daily.done.includes(p.id));
  const puzzle = remaining[0];
  const [wrong, setWrong] = useState(0);
  const [state, setState] = useState<'open' | 'solved' | 'shown'>('open');
  const [shownFen, setShownFen] = useState<string | null>(null);

  const [cheer, setCheer] = useState<Cheer | null>(null);
  const [lastMove, setLastMove] = useState('');
  const finish = (done: Puzzle) => {
    setCheer(null);
    const next = { ...daily, done: [...daily.done, done.id] };
    setDaily(next);
    saveDaily(next);
    setWrong(0);
    setState('open');
    setShownFen(null);
  };

  // After a correct answer, enjoy it for a moment, then go to the next puzzle by itself.
  useEffect(() => {
    if (state !== 'solved' || !puzzle) return;
    const timer = window.setTimeout(() => finish(puzzle), 1900);
    return () => window.clearTimeout(timer);
  }, [state, puzzle?.id]);

  if (!total) {
    return (
      <div className="puzzles">
        <h1>Puzzles</h1>
        <section className="card">
          <p className="hint">
            Your puzzles come from your own mistakes. Every Engine Training question you answer is saved here, and on <Link to="/games">Your Games</Link> you can press <b>Create puzzles</b> on any game to turn all its mistakes into puzzles.
          </p>
          <Link to="/games" className="btn gold">Go to Your Games</Link>
        </section>
      </div>
    );
  }

  if (!puzzle) {
    const solvedToday = puzzles.length;
    return (
      <div className="puzzles">
        <h1>Puzzles</h1>
        <section className="card">
          <h2>{solvedToday ? 'Today’s puzzles are done' : 'Nothing is due today'}</h2>
          <p className="hint">{total} puzzle{total === 1 ? '' : 's'} saved. New ones are picked each day, and the ones you miss come back sooner. Create more from <Link to="/games">Your Games</Link>.</p>
        </section>
      </div>
    );
  }

  const check = (from: string, to: string, promotion = '') => {
    const uci = from + to + promotion;
    recordToday();
    if (puzzle.solutions.includes(uci)) {
      feedback(cueFor(sanOf(puzzle.fen, uci)), settings);
      recordResult(puzzle.id, wrong === 0 && state === 'open');
      // Keep the piece on its new square instead of snapping back.
      const after = new Chess(puzzle.fen);
      after.move({ from, to, promotion: promotion || undefined });
      setShownFen(after.fen());
      setLastMove(uci);
      const kind = wrong === 0 ? 'solved' : 'retry';
      setCheer({ kind, id: Date.now() });
      celebrate(kind, settings);
      setState('solved');
      return true;
    }
    feedback('illegal', settings);
    setWrong((n) => n + 1);
    return false;
  };

  const showSolution = () => {
    recordResult(puzzle.id, false);
    setState('shown');
  };

  const answer = state !== 'open' ? puzzle.solutions[0] : '';
  const orientation = sideToMove(puzzle);
  const hint = wrong >= 2 && state === 'open';
  const bestFrom = puzzle.solutions[0].slice(0, 2);
  const position = shownFen ?? puzzle.fen;

  return (
    <div className="workspace puzzles-page">
      <div className="board-col">
        <div className="coach" role="region" aria-label="Puzzle">
          {state === 'open' ? (
            <>
              <strong>{orientation === 'white' ? 'White' : 'Black'} to move: find the best move</strong>
              <p>{wrong ? `Not that one (${wrong} wrong). ` : ''}{hint ? 'The highlighted piece is the one to move.' : 'You went wrong here in a game. Try to find what you missed.'}</p>
            </>
          ) : state === 'solved' ? (
            <>
              <strong className="good-text">{wrong === 0 ? 'Correct!' : 'Solved'}</strong>
              <p>{wrong === 0 ? 'First try, so this one comes back later.' : 'You needed more than one try, so it will come back soon.'} In the game you played {sanOf(puzzle.fen, puzzle.played)}. The next puzzle starts in a moment.</p>
            </>
          ) : (
            <>
              <strong>The answer was {solutionText(puzzle)}</strong>
              <p>In the game you played {sanOf(puzzle.fen, puzzle.played)}. This puzzle will come back soon.</p>
            </>
          )}
        </div>
        <div className="review-board">
          <MoveBoard
            fen={position}
            orientation={orientation}
            marks={hint ? { [bestFrom]: HINT } : {}}
            last={state === 'solved' && lastMove ? [lastMove.slice(0, 2), lastMove.slice(2, 4)] : []}
            cheer={cheer}
            onMove={state === 'open' ? check : undefined}
            arrows={state === 'shown' ? [{ startSquare: answer.slice(0, 2), endSquare: answer.slice(2, 4), color: 'rgba(63,122,50,.8)' }] : []}
          />
        </div>
      </div>
      <div className="panel">
        <div className="card puzzle-info">
          <small>Puzzle {daily.done.length + 1} of {puzzles.length} today</small>
          <div className="coach-title"><GradeBadge grade={puzzle.grade} /><strong>{puzzle.label}</strong></div>
          <p className="hint">{puzzle.game}</p>
          <small>{total} puzzle{total === 1 ? '' : 's'} saved</small>
        </div>
        {state === 'open' ? (
          <>
            <button type="button" className="btn soft" disabled={wrong < 1} onClick={() => setWrong((n) => Math.max(n, 2))}>Show a hint</button>
            <button type="button" className="btn outline" onClick={showSolution}>Show the answer</button>
          </>
        ) : state === 'shown' ? (
          <button type="button" className="btn gold" onClick={() => finish(puzzle)}>{remaining.length > 1 ? 'Next puzzle' : 'Finish'}</button>
        ) : (
          <p className="hint">Next puzzle coming up…</p>
        )}
      </div>
    </div>
  );
}
