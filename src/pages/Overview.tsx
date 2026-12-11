import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';
import { Chess } from 'chess.js';
import Board from '../components/Board';
import EvalBar from '../components/EvalBar';
import GradeBadge from '../components/GradeBadge';
import PlayerRow from '../components/Players';
import OpeningName from '../components/OpeningName';
import Reviewing from '../components/Reviewing';
import TourTip from '../components/TourTip';
import { fromFen, startPosition } from '../lib/chess';
import { loadedLine } from '../lib/games';
import { toMove } from '../lib/training';
import { GRADES } from '../lib/review';
import { useReview } from '../lib/useReview';
import { useSettings } from '../lib/settings';

export default function Overview() {
  useSeo({ title: 'Game overview | LineCheck.Com', path: '/', noindex: true });
  const { settings } = useSettings();
  const { record, moves, hasGame, review, progress, loading, error, retry } = useReview();
  const white = record?.white ?? 'Player 1';
  const black = record?.black ?? 'Player 2';
  const final = review?.positions[review.positions.length - 1];
  // Shown blurred, so it can be worked out before the review finishes.
  const lastFen = final?.fen ?? finalFen();
  const lastMove = moves.at(-1);
  const accuracy = (v: number | null | undefined) => (v == null ? '–' : v.toFixed(1));

  return (
    <div className="workspace">
      <div className="board-col">
        <PlayerRow name={black} />
        <div className="with-eval">
          <EvalBar share={final?.share ?? 0.5} label={final?.label ?? '0.0'} flipped={false} />
          <div className="review-board">
            <div className={hasGame ? 'blurred' : undefined}>
              <Board
                position={(lastFen && fromFen(lastFen)?.position) || startPosition()}
                highlight={lastMove ? [lastMove.slice(2, 4)] : []}
                label={hasGame ? 'Final position of the game' : 'Starting position'}
              />
            </div>
            {loading && <Reviewing progress={progress} total={moves.length} />}
          </div>
        </div>
        <PlayerRow name={white} />
      </div>

      <div className="panel wide">
        <TourTip step={3} title={review ? 'Your game is checked' : 'Stockfish is checking your game'}>
          {review ? 'This is your game overview: accuracy and how many Mistakes and Blunders you made. Press Start Training to work through your mistakes.' : 'It runs on your own device and takes about a minute. The result is remembered for next time.'}
        </TourTip>
        <section className="card overview" aria-busy={loading}>
          <h1>Game Overview</h1>
          {review && <OpeningName fens={review.positions.slice(0, 40).map((p) => p.fen)} />}
          <div className="grade-row"><b>Players</b><b className="name">{white}</b><span /><b className="name">{black}</b></div>
          <div className="grade-row accuracy">
            <b>Accuracy</b>
            <span className="score">{accuracy(review?.accuracy.w)}</span>
            <span />
            <span className="score">{accuracy(review?.accuracy.b)}</span>
          </div>
          {GRADES.map((name) => (
            <div key={name} className="grade-row">
              <b>{name}</b>
              <span>{review?.counts[name].w ?? '–'}</span>
              <GradeBadge grade={name} />
              <span>{review?.counts[name].b ?? '–'}</span>
            </div>
          ))}
        </section>

        {error && (
          <div className="status" role="alert">
            {error} <button type="button" className="text-btn" onClick={retry}>Try again</button>
          </div>
        )}
        {!hasGame && (
          <p className="hint">
            No game to review yet. Paste a PGN on <Link to="/">Home</Link> or pick one from <Link to="/games">Your Games</Link>.
          </p>
        )}
        {!review ? (
          <button type="button" className="btn primary tall" disabled>Start Training</button>
        ) : (
          <Link to="/training/session" className="btn primary tall">{settings.flow === 'review' ? 'Open Review' : 'Start Training'}</Link>
        )}
      </div>
    </div>
  );
}

/** The last position of the loaded game, replayed without the engine. */
function finalFen(): string | undefined {
  const { rootFen, moves } = loadedLine();
  if (!moves.length) return undefined;
  const chess = new Chess(rootFen);
  moves.forEach((m) => chess.move(toMove(m)));
  return chess.fen();
}
