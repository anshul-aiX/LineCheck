import { useEffect, useRef, useState } from 'react';
import { useSeo } from '../lib/seo';
import { useHold } from '../lib/useHold';
import { Link } from 'react-router-dom';
import { Chess } from 'chess.js';
import EvalBar from '../components/EvalBar';
import EvalGraph from '../components/EvalGraph';
import GradeBadge from '../components/GradeBadge';
import Icon from '../components/Icon';
import MoveBoard from '../components/MoveBoard';
import PlayerRow from '../components/Players';
import Reviewing from '../components/Reviewing';
import Tries from '../components/Tries';
import { cueFor, feedback } from '../lib/feedback';
import { useSettings } from '../lib/settings';
import { recordToday } from '../lib/streak';
import { answers, describeLine, isLost, questions, sanOf, toMove, TRIES, variation, whyBad, whyBest, type Side } from '../lib/training';
import { useReview } from '../lib/useReview';

const HINT = { backgroundColor: '#7fb069' };
const BEST_ARROW = 'rgba(63,122,50,.8)';
const PIECES: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const ARTICLE: Record<string, string> = { Inaccuracy: 'an inaccuracy', Mistake: 'a mistake', Blunder: 'a blunder', Miss: 'a missed chance' };

/** The question being worked on. */
interface Attempt {
  at: number;
  wrong: number;
  outcome?: 'solved' | 'failed';
  guess?: string;
}

export default function Session() {
  useSeo({ title: 'Engine Training | LineCheck.Com', path: '/', noindex: true });
  const { settings } = useSettings();
  const { record, hasGame, moves, review, progress, loading, error, retry } = useReview();

  const [ply, setPly] = useState(0);
  const [reached, setReached] = useState(0);
  const [mode, setMode] = useState<'train' | 'review'>('train');
  const [side, setSide] = useState<Side>(record?.you ?? 'both');
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [attempt, setAttempt] = useState<Attempt>({ at: -1, wrong: 0 });
  const [showBest, setShowBest] = useState(false);
  // An engine line being looked at on the board: which line, and how many of its moves are played.
  const [preview, setPreview] = useState<{ i: number; step: number } | null>(null);
  const [flipped, setFlipped] = useState(record?.you === 'b');

  const total = moves.length;
  const rows = useRef<HTMLDivElement>(null);

  // Keep the current move visible without scrolling the page.
  useEffect(() => {
    const box = rows.current;
    const move = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !move) return;
    const offset = move.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (offset < 0 || offset > box.clientHeight - move.offsetHeight) box.scrollTop += offset - box.clientHeight / 2;
  }, [ply, mode]);
  const list = review ? questions(review, side) : [];
  const asking = !!review && mode === 'train' && list.includes(ply) && results[ply] === undefined;
  const now: Attempt = attempt.at === ply ? attempt : { at: ply, wrong: 0 };
  const position = review?.positions[ply];
  const mover = position?.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const played = asking ? moves[ply] : '';
  const best = asking ? position!.lines[0] : undefined;
  // A question already worked on: going back to it shows the solution again.
  const answered = !!review && mode === 'train' && list.includes(ply) && results[ply] !== undefined;
  const hinting = asking && now.wrong >= TRIES && !now.outcome;
  // The question is over, so the engine's moves can be read and tried on the board.
  const revealed = !!review && mode === 'train' && (answered || (asking && !!now.outcome));

  // On a phone the moves and the explanation share one box.
  const [tab, setTab] = useState<'moves' | 'explain'>('moves');
  useEffect(() => { setTab(revealed ? 'explain' : 'moves'); }, [revealed, ply]);

  const goTo = (n: number, sound = true) => {
    if (!review || n === ply || n < 0 || n > total) return;
    setPly(n);
    setReached((r) => Math.max(r, n));
    setShowBest(false);
    setPreview(null);
    if (sound && n > 0) {
      const drawn = review.positions[n].label === '½';
      feedback(drawn ? 'draw' : n === ply + 1 ? cueFor(review.moves[n - 1].san) : 'move', settings);
    }
    if (n > 0) recordToday();
  };

  /** Leaves a finished question and plays the move from the game. */
  const carryOn = () => {
    setResults((r) => ({ ...r, [ply]: now.outcome === 'solved' }));
    goTo(ply + 1);
  };

  // Reaching the end of the game completes the training.
  useEffect(() => {
    if (!review || mode !== 'train' || ply !== total || total === 0) return;
    const timer = window.setTimeout(() => {
      setMode('review');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [review, mode, ply]);

  const guess = (from: string, to: string, promotion = '') => {
    const uci = from + to + promotion;
    recordToday();
    if (answers(position!.lines, played).includes(uci)) {
      setAttempt({ ...now, outcome: 'solved', guess: uci });
      feedback(cueFor(sanOf(position!.fen, uci)), settings);
      return true;
    }
    const wrong = now.wrong + 1;
    // The sixth miss is the one allowed after the hint.
    setAttempt(wrong > TRIES ? { ...now, wrong, outcome: 'failed' } : { ...now, wrong });
    feedback('illegal', settings);
    return false;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asking || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') goTo(ply - 1);
      else if (e.key === 'ArrowRight') goTo(ply + 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const holdPrev = useHold(() => { if (review && !asking) goTo(ply - 1); });
  const holdNext = useHold(() => { if (review && !asking) goTo(ply + 1); });

  if (!hasGame) {
    return (
      <div className="saved">
        <h1>Engine Training</h1>
        <p className="hint">
          Load a game first: paste a PGN on <Link to="/">Home</Link> or pick one from <Link to="/games">Your Games</Link>.
        </p>
      </div>
    );
  }

  const white = record?.white ?? 'Player 1';
  const black = record?.black ?? 'Player 2';
  const nameOf = (color: string) => (color === 'w' ? 'White' : 'Black');
  const label = (i: number) => {
    const [, turn, , , , number] = review!.positions[i].fen.split(' ');
    return `${number}${turn === 'w' ? '.' : '…'} ${review!.moves[i].san}`;
  };

  // ---- What the board shows ----
  let fen = position?.fen ?? new Chess().fen();
  let last = ply && review ? [moves[ply - 1].slice(0, 2), moves[ply - 1].slice(2, 4)] : [];
  let arrows: { startSquare: string; endSquare: string; color: string }[] = [];
  const arrow = (uci: string) => ({ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color: BEST_ARROW });

  if (asking && now.outcome) {
    const shown = now.outcome === 'solved' ? now.guess! : best!.move;
    const chess = new Chess(fen);
    chess.move(toMove(shown));
    fen = chess.fen();
    last = [shown.slice(0, 2), shown.slice(2, 4)];
  } else if (mode === 'review' && showBest && ply > 0 && review) {
    fen = review.positions[ply - 1].fen;
    last = [];
    arrows = [arrow(review.moves[ply - 1].best)];
  }

  if (answered && !preview) arrows = [arrow(position!.lines[0].move)];
  if (revealed && preview) {
    const pv = position!.lines[preview.i].pv;
    const chess = new Chess(position!.fen);
    let shown = pv[0];
    for (let k = 0; k <= preview.step && k < pv.length; k++) {
      try {
        chess.move(toMove(pv[k]));
        shown = pv[k];
      } catch {
        break;
      }
    }
    fen = chess.fen();
    last = [shown.slice(0, 2), shown.slice(2, 4)];
    arrows = [];
  }
  const orientation = asking ? (mover === 'b' ? 'black' : 'white') : flipped ? 'black' : 'white';
  const bar = review?.positions[showBest && ply > 0 ? ply - 1 : ply];

  // ---- The coach box ----
  const solved = Object.values(results).filter(Boolean).length;
  const coach = () => {
    if (!review) return null;
    if (mode === 'review') {
      if (ply === 0) {
        return (
          <>
            <strong>Training complete</strong>
            <p>
              {list.length ? `You solved ${solved} of ${list.length}. ` : 'There was nothing to fix. '}
              Step through the game to see every move graded.
            </p>
          </>
        );
      }
      const move = review.moves[ply - 1];
      const isBest = move.best === moves[ply - 1] || ['Best', 'Brilliant', 'Great', 'Book'].includes(move.grade);
      const bad = ['Inaccuracy', 'Mistake', 'Blunder', 'Miss'].includes(move.grade);
      return (
        <>
          <div className="coach-title">
            <GradeBadge grade={move.grade} />
            <strong>{label(ply - 1)} is {ARTICLE[move.grade] ?? (move.grade === 'Book' ? 'a book move' : move.grade.toLowerCase())}</strong>
          </div>
          {bad && <p>{whyBad(review, ply - 1)}</p>}
          {isBest && (
            <p>
              {move.grade === 'Brilliant' ? 'A piece offered for free, and it works.'
                : move.grade === 'Great' ? 'The only good move in the position.'
                : move.grade === 'Book' ? 'A known opening move.'
                : 'The strongest choice in the position.'}
            </p>
          )}
          {!isBest && (
            <>
              <p>{whyBest(review.positions[ply - 1].fen, review.positions[ply - 1].lines[0])}</p>
              <button type="button" className="text-btn" onClick={() => setShowBest(!showBest)}>
                {showBest ? 'Back to the game move' : 'Show best move on the board'}
              </button>
            </>
          )}
        </>
      );
    }

    if (asking) {
      if (now.outcome === 'solved') {
        return (
          <>
            <strong className="good-text">Correct! {sanOf(position!.fen, now.guess!)}</strong>
            <p>{now.guess === best!.move ? 'That is the engine’s first choice.' : `One of the engine’s top moves. Its first choice was ${sanOf(position!.fen, best!.move)}.`} The engine moves are on the right.</p>
            <button type="button" className="btn primary" onClick={carryOn}>Continue</button>
          </>
        );
      }
      if (now.outcome === 'failed') {
        return (
          <>
            <strong>The best move was {sanOf(position!.fen, best!.move)}</strong>
            <p>{whyBad(review, ply)} The engine moves are on the right.</p>
            <button type="button" className="btn primary" onClick={carryOn}>Continue</button>
          </>
        );
      }
      const piece = new Chess(position!.fen).get(best!.move.slice(0, 2) as never);
      return (
        <>
          <div className="coach-title">
            <GradeBadge grade={review.moves[ply].grade} />
            <strong>{nameOf(mover)} played {label(ply)}, {ARTICLE[review.moves[ply].grade]}.</strong>
          </div>
          <p>
            Find a better move for {nameOf(mover)}.
            {isLost(best!) && ' This position is lost, so only the engine’s top move counts.'}
          </p>
          <Tries wrong={now.wrong} />
          <p role="status" className="coach-note">
            {hinting
              ? `Hint: move the ${PIECES[piece!.type]} on ${best!.move.slice(0, 2)}. One last try.`
              : now.wrong > 0 ? 'Not that one. Try again.' : ''}
          </p>
        </>
      );
    }

    if (answered) {
      const top = position!.lines[0];
      return (
        <>
          <div className="coach-title">
            <GradeBadge grade={review.moves[ply].grade} />
            <strong>{results[ply] ? 'You solved this one.' : 'You did not find this one.'}</strong>
          </div>
          <p>
            {label(ply)} was {ARTICLE[review.moves[ply].grade]}. The best move was <b>{sanOf(position!.fen, top.move)}</b>. {whyBad(review, ply)}
          </p>
        </>
      );
    }
    if (ply === total) return <strong>That’s the whole game.</strong>;
    return (
      <>
        <strong>{ply === 0 ? 'Let’s review your game' : 'Keep going'}</strong>
        <p>
          {list.length
            ? ply === 0
              ? `Press › to play through it. I’ll stop you ${list.length} ${list.length === 1 ? 'time' : 'times'} to find a better move.`
              : `${Object.keys(results).length} of ${list.length} positions done, ${solved} solved.`
            : 'No mistakes to train on here. Play through to see the full review.'}
        </p>
        {ply === 0 && Object.keys(results).length === 0 && (
          <div className="tabs choice" role="group" aria-label="Whose mistakes to train">
            {([['w', 'White'], ['b', 'Black'], ['both', 'Both']] as [Side, string][]).map(([value, text]) => (
              <button key={value} type="button" aria-pressed={side === value} onClick={() => { setSide(value); if (value !== 'both') setFlipped(value === 'b'); }}>
                {text}
              </button>
            ))}
          </div>
        )}
      </>
    );
  };

  // ---- Move list: moves stay hidden until reached, until the training is done ----
  const visible = mode === 'review' ? total : reached;
  const [, firstTurn, , , , firstNumber] = (review?.positions[0].fen ?? new Chess().fen()).split(' ');
  const cells: (number | null)[] = [...(firstTurn === 'b' ? [null] : []), ...Array.from({ length: visible }, (_, i) => i)];

  const moveCell = (i: number | null | undefined) => {
    if (i === null) return <span>…</span>;
    if (i === undefined || !review) return null;
    return (
      <button type="button" className={`move${list.includes(i) ? ` quiz ${results[i] === undefined ? '' : results[i] ? 'solved' : 'missed'}` : ''}`} title={list.includes(i) ? 'Training question' : undefined} aria-current={ply === i + 1} disabled={asking} onClick={() => goTo(i + 1)}>
        {review.moves[i].san}
        {mode === 'review' && <GradeBadge grade={review.moves[i].grade} small />}
      </button>
    );
  };

  const nextMistake = () => goTo(list.find((i) => i > ply && results[i] === undefined) ?? total, false);

  return (
    <div className={`workspace session${mode === 'review' ? ' open-page' : ''}`}>
      <div className="board-col">
        <div className="coach" role="region" aria-label="Coach">{coach()}</div>
        <PlayerRow name={orientation === 'white' ? black : white} />
        <div className="with-eval">
          {mode === 'review' && bar ? <EvalBar share={bar.share} label={bar.label} flipped={orientation === 'black'} /> : <div className="evalbar-gap" aria-hidden="true" />}
          <div className="review-board">
            <MoveBoard
              fen={fen}
              last={last}
              orientation={orientation}
              arrows={arrows}
              marks={hinting ? { [best!.move.slice(0, 2)]: HINT } : {}}
              onMove={asking && !now.outcome ? guess : undefined}
            />
            {loading && <Reviewing progress={progress} total={total} />}
          </div>
        </div>
        <PlayerRow name={orientation === 'white' ? white : black} />
      </div>

      <div className="panel">
        {error && (
          <div className="status" role="alert">
            {error} <button type="button" className="text-btn" onClick={retry}>Try again</button>
          </div>
        )}
        {mode === 'review' && review && (
          <div className="card summary">
            <div>
              <span>{white} <b>{review.accuracy.w?.toFixed(1) ?? '–'}</b></span>
              <span>{black} <b>{review.accuracy.b?.toFixed(1) ?? '–'}</b></span>
            </div>
            <EvalGraph review={review} ply={ply} onSelect={(n) => goTo(n)} />
          </div>
        )}
        {mode === 'train' && review && (
          <div className="panel-tabs" role="tablist" aria-label="Moves or explanation">
            <button type="button" role="tab" aria-selected={tab === 'moves'} onClick={() => setTab('moves')}>Moves</button>
            <button type="button" role="tab" aria-selected={tab === 'explain'} onClick={() => setTab('explain')}>Explanation</button>
          </div>
        )}
        {mode === 'train' && (
          <section className={`card lines${tab === 'explain' ? ' on' : ''}`} aria-label="Explanation">
            <h1>Explanation</h1>
            <div className="lines-body">
              {revealed && position ? (
                <>
                  <p className="hint">The engine's best moves here. Press one to try it on the board.</p>
            {position.lines.slice(0, 3).map((line, i) => {
              const info = describeLine(position.fen, line, position.lines[0], i);
              const open = preview?.i === i;
              const moveList = variation(position.fen, line.pv);
              const text = line.mate ? `M${Math.abs(line.value)}` : `${line.value > 0 ? '+' : ''}${(line.value / 100).toFixed(1)}`;
              const tags = [line.move === moves[ply] ? 'played in the game' : '', (now.guess ?? '') === line.move && attempt.at === ply ? 'your answer' : ''].filter(Boolean);
              return (
                <div key={line.move} className={`line${open ? ' open' : ''}`}>
                  <button type="button" className="line-head" aria-expanded={open} onClick={() => setPreview(open ? null : { i, step: 0 })}>
                    <b>{i + 1}</b>
                    <strong>{info.san}</strong>
                    <span className="score">{text}</span>
                    {tags.length > 0 && <em>{tags.join(', ')}</em>}
                  </button>
                  <p className="verdict">{info.verdict}</p>
                  <p>{info.idea} {info.next} {info.result}</p>
                  {open && (
                    <div className="variation" aria-label="Variation">
                      {moveList.map((m, k) => (
                        <span key={k}>
                          {m.label && <small>{m.label}</small>}
                          <button type="button" aria-current={preview!.step === k} onClick={() => setPreview({ i, step: k })}>{m.san}</button>
                        </span>
                      ))}
                      <button type="button" className="text-btn" onClick={() => setPreview(null)}>Back to the game</button>
                    </div>
                  )}
                </div>
              );
            })}
                </>
              ) : (
                <p className="hint">Once you have solved this position, or used all five tries, the engine's top three moves are explained here, with the ideas behind them.</p>
              )}
            </div>
          </section>
        )}
        <section className={`card move-list${mode === 'review' ? ' short' : ''}${tab === 'moves' ? ' on' : ''}`} aria-label="Moves">
          <h1>Moves</h1>
          <div ref={rows}>
            {Array.from({ length: Math.ceil((visible ? cells.length : 0) / 2) }, (_, n) => (
              <div key={n} className="move-row">
                <span>{Number(firstNumber) + n}.</span>
                {moveCell(cells[n * 2])}
                {moveCell(cells[n * 2 + 1])}
              </div>
            ))}
          </div>
        </section>
        <div className="pair nav">
          <button type="button" {...holdPrev} className="btn soft tall hold" aria-label="Previous move" disabled={!review || asking || ply === 0}><Icon name="prev" size={24} /></button>
          <button type="button" {...holdNext} className="btn soft tall hold" aria-label="Next move" disabled={!review || asking || ply === total}><Icon name="next" size={24} /></button>
        </div>
        {mode === 'train' ? (
          <button type="button" className="btn outline" disabled={!review || asking || ply === total} onClick={nextMistake}>
            {list.some((i) => i > ply && results[i] === undefined) ? 'Skip to the next mistake' : 'Go to the end'}
          </button>
        ) : (
          <div className="pair">
            <button type="button" className="btn soft" onClick={() => setFlipped(!flipped)}>Flip board</button>
            <button type="button" className="btn soft" onClick={() => { setMode('train'); setPly(0); setReached(0); setResults({}); setAttempt({ at: -1, wrong: 0 }); setShowBest(false); setPreview(null); }}>
              Train again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
