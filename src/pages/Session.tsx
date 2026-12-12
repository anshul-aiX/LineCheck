import { useEffect, useMemo, useRef, useState } from 'react';
import { useSeo } from '../lib/seo';
import { useHold } from '../lib/useHold';
import { Link } from 'react-router-dom';
import { Chess } from 'chess.js';
import EvalBar from '../components/EvalBar';
import EvalGraph from '../components/EvalGraph';
import GradeBadge from '../components/GradeBadge';
import Icon from '../components/Icon';
import MoveBoard from '../components/MoveBoard';
import MoveList from '../components/MoveList';
import TourTip from '../components/TourTip';
import { type Cheer } from '../components/Celebrate';
import Reviewing from '../components/Reviewing';
import Tries from '../components/Tries';
import { scoreText, useEngine, whiteShare } from '../lib/engine';
import { celebrate, cueFor, feedback } from '../lib/feedback';
import { useSettings } from '../lib/settings';
import { addPuzzles, puzzleAt } from '../lib/puzzles';
import { recordToday } from '../lib/streak';
import { chessAt, gameFromMoves, play, type Game } from '../lib/tree';
import { baseSeconds, clockAt, clocksFromPgn, formatClock } from '../lib/clocks';
import { speak, stopSpeaking } from '../lib/voice';
import { answers, describeLine, isLost, questions, sanOf, toMove, TRIES, variation, whyBad, whyBest, type Side } from '../lib/training';
import { useReview } from '../lib/useReview';
import { reviewGame, type Grade } from '../lib/review';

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
  // After training: try other moves on the board. `explore` is the game with the side lines added.
  const [explore, setExplore] = useState<Game | null>(null);
  const clocks = useMemo(() => clocksFromPgn(record?.pgn ?? ''), [record?.pgn]);
  const [engineOn, setEngineOn] = useState(false);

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

  const exploreNode = explore ? explore.nodes[explore.current] : null;
  const onMainLine = !explore || explore.current <= total;
  const mainPly = explore ? (explore.current <= total ? explore.current : (() => { let n = explore.current; while (n > total) n = explore.nodes[n].parent; return n; })()) : ply;
  const engineRequest = useMemo(() => {
    if (!engineOn || mode !== 'review' || !review) return null;
    const root = review.positions[0].fen;
    if (explore) {
      const history = chessAt(explore).history({ verbose: true }).map((m) => m.lan);
      return { fen: explore.nodes[explore.current].fen, rootFen: root, moves: history, lines: settings.engineLines, strength: settings.strength };
    }
    return { fen: review.positions[ply].fen, rootFen: root, moves: moves.slice(0, ply), lines: settings.engineLines, strength: settings.strength };
  }, [engineOn, mode, review, explore, ply, settings.engineLines, settings.strength]);
  const { analysis, failed } = useEngine(engineOn, engineRequest);
  const engineLines = analysis?.lines ?? [];

  const goTo = (n: number, sound = true) => {
    if (explore) {
      if (n < 0 || n > total) return;
      setExplore({ ...explore, current: n });
      setPly(n);
      if (sound && n > 0) feedback(n === explore.current + 1 ? cueFor(review!.moves[n - 1].san) : 'move', settings);
      return;
    }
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

  // "Review only": skip the questions and open the review straight away.
  const opened = useRef('');
  useEffect(() => {
    if (!review || settings.flow !== 'review' || opened.current === record?.id) return;
    opened.current = record?.id ?? '';
    setMode('review');
    setPly(0);
  }, [review, settings.flow, record?.id]);

  // Reaching the end of the game completes the training.
  useEffect(() => {
    if (!review || mode !== 'train' || ply !== total || total === 0 || settings.flow === 'train') return;
    const timer = window.setTimeout(() => {
      setMode('review');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [review, mode, ply, settings.flow]);

  /** One move back or forward, along the game or the side line being explored. */
  const step = (dir: 1 | -1) => {
    if (!explore) return goTo(ply + dir);
    const node = explore.nodes[explore.current];
    const id = dir === -1 ? node.parent : node.children[0];
    if (id === undefined || id < 0) return;
    selectNode(id);
  };
  const selectNode = (id: number) => {
    if (!explore || id === explore.current) return;
    const forward = explore.nodes[id].parent === explore.current;
    setExplore({ ...explore, current: id });
    if (id <= total) setPly(id);
    feedback(forward ? cueFor(explore.nodes[id].san) : 'move', settings);
  };
  /** A move played on the board after training: it starts a side line if it differs from the game. */
  const explorePlay = (from: string, to: string, promotion?: string) => {
    if (!review) return false;
    const base = explore ?? { ...gameFromMoves(review.positions[0].fen, review.moves.map((m) => m.san), review.positions.map((p) => p.fen), moves), current: ply };
    const result = play(base, from, to, promotion);
    if (!result) return false;
    setExplore(result.game);
    if (result.game.current <= total) setPly(result.game.current);
    feedback(cueFor(result.san), settings);
    return true;
  };

  const guess = (from: string, to: string, promotion = '') => {
    const uci = from + to + promotion;
    recordToday();
    if (answers(position!.lines, played).includes(uci)) {
      setAttempt({ ...now, outcome: 'solved', guess: uci });
      addPuzzles([puzzleAt(review!, ply, record, moves, 'solved')]);
      feedback(cueFor(sanOf(position!.fen, uci)), settings);
      return true;
    }
    const wrong = now.wrong + 1;
    // The sixth miss is the one allowed after the hint.
    setAttempt(wrong > TRIES ? { ...now, wrong, outcome: 'failed' } : { ...now, wrong });
    if (wrong > TRIES) addPuzzles([puzzleAt(review!, ply, record, moves, 'failed')]);
    feedback('illegal', settings);
    return false;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asking || e.altKey || e.ctrlKey || e.metaKey) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const holdPrev = useHold(() => { if (review && !asking) step(-1); });
  const holdNext = useHold(() => { if (review && !asking) step(1); });

  // Spoken coaching: the question and its explanation while training, and every move in the review.
  const coachRef = useRef<HTMLDivElement>(null);
  // A side line is announced once; its moves are not read out one by one.
  const sideLine = mode === 'review' && !onMainLine;
  const spokenKey = `${record?.id}|${mode}|${sideLine ? 'side' : ply}|${asking}|${now.outcome ?? ''}`;
  useEffect(() => {
    if (settings.voice === 'off' || !review) return stopSpeaking();
    // Side lines are only shown as text, never read aloud.
    if (sideLine) return stopSpeaking();
    const speakable = mode === 'review' || (asking && (!!now.outcome || now.wrong === 0));
    if (!speakable || !coachRef.current) return;
    const text = [...coachRef.current.querySelectorAll('strong, p:not(.coach-note)')].map((e) => (e as HTMLElement).dataset.say ?? e.textContent ?? '').join('. ');
    speak(text, settings.voice);
  }, [spokenKey, settings.voice, !!review]);
  useEffect(() => stopSpeaking, []);

  // Grades for moves played in side lines: each new side-line move is checked by the engine a moment after it is played.
  const [sideGrades, setSideGrades] = useState<Record<number, Grade>>({});
  useEffect(() => { if (!explore) setSideGrades({}); }, [!explore]);
  useEffect(() => {
    if (!explore || !review || explore.current <= total || sideGrades[explore.current] !== undefined) return;
    const chain: number[] = [];
    let n = explore.current;
    while (n > total) { chain.unshift(n); n = explore.nodes[n].parent; }
    const ucis = chain.map((id) => explore.nodes[id].from + explore.nodes[id].to + (explore.nodes[id].san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''));
    const controller = new AbortController();
    reviewGame(explore.nodes[n].fen, ucis, 'fast', () => {}, controller.signal)
      .then((result) => setSideGrades((old) => ({ ...old, ...Object.fromEntries(chain.map((id, k) => [id, result.moves[k].grade])) })))
      .catch(() => {});
    return () => controller.abort();
  }, [explore?.current, !!review]);

  // Celebrations: a solved question in training, a brilliant or great move in the review.
  const [cheer, setCheer] = useState<Cheer | null>(null);
  const cheerId = useRef(0);
  const cheerNow = (kind: Cheer['kind']) => {
    cheerId.current += 1;
    setCheer({ kind, id: cheerId.current });
    celebrate(kind, settings);
  };
  useEffect(() => {
    if (mode === 'train' && now.outcome === 'solved') cheerNow(now.wrong === 0 ? 'solved' : 'retry');
  }, [now.outcome, ply]);
  useEffect(() => {
    if (mode !== 'review' || !review || ply === 0 || !onMainLine || showBest) return setCheer(null);
    const grade = review.moves[ply - 1]?.grade;
    if (grade === 'Brilliant' || grade === 'Great') cheerNow(grade === 'Brilliant' ? 'brilliant' : 'great');
    else setCheer(null);
  }, [mode, ply, !!review]);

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
  const clockRow = (colour: 'w' | 'b') => {
    const shown = mode === 'review' ? mainPly : ply;
    const { left } = clockAt(clocks, shown, colour === 'w', baseSeconds(record?.pgn ?? ''));
    return (
      <div className="player clockrow">
        <strong>{colour === 'w' ? white : black}</strong>
        <span className={`clock${left == null ? ' off' : left < 30 ? ' low' : ''}`} title="Time left on the clock">{left == null ? '–:––' : formatClock(left)}</span>
      </div>
    );
  };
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
  if (mode === 'review' && explore && exploreNode) {
    fen = exploreNode.fen;
    last = exploreNode.id ? [exploreNode.from, exploreNode.to] : [];
    arrows = [];
  }
  const orientation = asking ? (mover === 'b' ? 'black' : 'white') : flipped ? 'black' : 'white';
  const reviewBar = review?.positions[showBest && ply > 0 ? ply - 1 : (explore ? mainPly : ply)];
  const top = engineLines[0];
  const boardChess = new Chess(fen);
  const bar = engineOn && mode === 'review'
    ? boardChess.isCheckmate()
      ? { share: boardChess.turn() === 'w' ? 0 : 1, label: boardChess.turn() === 'w' ? '0-1' : '1-0' }
      : top
        ? { share: whiteShare(top), label: scoreText(top) }
        : reviewBar
    : reviewBar;
  const sideBadge = mode === 'review' && explore && exploreNode && !onMainLine && sideGrades[explore.current] !== undefined
    ? { square: exploreNode.to, grade: sideGrades[explore.current] }
    : undefined;
  const mainGrades: Record<number, Grade> = review ? Object.fromEntries(review.moves.map((m, i) => [i + 1, m.grade])) : {};
  const badge = sideBadge ?? (mode === 'review' && review && onMainLine && !showBest && ply > 0 && !(explore && explore.current !== ply)
    ? { square: moves[ply - 1].slice(2, 4), grade: review.moves[ply - 1].grade }
    : undefined);

  // ---- The coach box ----
  const solved = Object.values(results).filter(Boolean).length;
  const coach = () => {
    if (!review) return null;
    if (mode === 'review' && explore && !onMainLine) {
      return (
        <>
          <strong>Exploring a side line</strong>
          <p>This is not the game. Play moves, turn the engine on, or go back to see the game's own move.</p>
          <button type="button" className="text-btn" onClick={() => { setExplore(null); setPly(mainPly); }}>Back to the game</button>
        </>
      );
    }
    if (mode === 'review') {
      if (ply === 0) {
        return (
          <>
            <strong>{settings.flow === 'review' ? 'Game review' : 'Training complete'}</strong>
            <p>
              {settings.flow === 'review' ? `${list.length ? `${list.length} move${list.length === 1 ? '' : 's'} to learn from. ` : 'No big mistakes. '}` : list.length ? `You solved ${solved} of ${list.length}. ` : 'There was nothing to fix. '}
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
            <strong data-say={`${nameOf(review.positions[ply - 1].fen.split(' ')[1])} played ${move.san}, ${ARTICLE[move.grade] ?? (move.grade === 'Book' ? 'a book move' : 'a ' + move.grade.toLowerCase() + ' move')}`}>{label(ply - 1)} is {ARTICLE[move.grade] ?? (move.grade === 'Book' ? 'a book move' : move.grade.toLowerCase())}</strong>
          </div>
          {clocks[ply - 1] !== undefined && (() => {
            const { spent } = clockAt(clocks, ply, (ply - 1) % 2 === 0, baseSeconds(record?.pgn ?? ''));
            return <p className="coach-note clock-note">Clock after this move: {formatClock(clocks[ply - 1])}{spent !== null ? ` (took ${spent < 60 ? `${Math.round(spent)}s` : formatClock(spent)})` : ''}</p>;
          })()}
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

    if (mode === 'train' && settings.flow === 'train' && ply === total && total > 0) {
      return (
        <>
          <strong>Training complete</strong>
          <p>{list.length ? `You solved ${solved} of ${list.length}.` : 'There was nothing to fix.'}</p>
          <button type="button" className="btn primary" onClick={() => { setPly(0); setReached(0); setResults({}); setAttempt({ at: -1, wrong: 0 }); setPreview(null); }}>Train again</button>
          <Link to="/games" className="text-btn">Back to your games</Link>
        </>
      );
    }
    if (asking) {
      if (now.outcome === 'solved') {
        return (
          <>
            <strong className="good-text">Correct! {sanOf(position!.fen, now.guess!)}</strong>
            <p>{now.guess === best!.move ? 'That is the engine’s first choice.' : `One of the engine’s top moves. Its first choice was ${sanOf(position!.fen, best!.move)}.`}</p>
            <button type="button" className="btn primary" onClick={carryOn}>Continue</button>
          </>
        );
      }
      if (now.outcome === 'failed') {
        return (
          <>
            <strong>The best move was {sanOf(position!.fen, best!.move)}</strong>
            <p>{whyBad(review, ply)}</p>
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
        {clocks[i] !== undefined && <span className="clk" title="Time left on the clock after this move">{formatClock(clocks[i])}</span>}
        {mode === 'review' && <GradeBadge grade={review.moves[i].grade} small />}
      </button>
    );
  };

  const nextMistake = () => goTo(list.find((i) => i > ply && results[i] === undefined) ?? total, false);

  const coachBox = <div className="coach" role="region" aria-label="Coach" ref={coachRef}>{coach()}</div>;
  const engineCard = review && (
    <div className="card engine small-engine">
      <div className="engine-head">
        <div>
          <strong>Engine</strong>
          <small role="status">{!engineOn ? 'Off' : failed ? 'Could not start' : !analysis ? 'Starting…' : `Depth ${analysis.depth}${analysis.done ? ', done' : '…'}`}</small>
        </div>
        <button type="button" role="switch" className="switch-toggle" aria-checked={engineOn} aria-label="Engine on or off" onClick={() => setEngineOn(!engineOn)}>
          <span />
        </button>
      </div>
      {engineOn && !failed && (
        <ol className="engine-lines">
          {Array.from({ length: Math.min(2, boardChess.moves().length) }, (_, i) => {
            const line = engineLines[i];
            return (
              <li key={i}>
                {line ? (
                  <button type="button" title={line.text} onClick={() => explorePlay(line.first.slice(0, 2), line.first.slice(2, 4), line.first[4])}>
                    <b className={line.score < 0 ? 'brown' : 'white'}>{scoreText(line)}</b>
                    <span>{line.text}</span>
                  </button>
                ) : (
                  <span className="waiting">…</span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );

  return (
    <div className={`workspace session${mode === 'review' ? ' open-page' : ''}`}>
      {mode === 'review' ? (
        <TourTip step={5} last title="Training done. Now look around">
          Step through the game with the arrow buttons. Turn on the Engine switch, or move a piece to try your own idea. Your mistakes are saved as Puzzles, and Weekly Report is in the menu.
        </TourTip>
      ) : asking && now.outcome ? (
        <TourTip step={4} title="Read why, then continue">Press Continue to carry on with the game.</TourTip>
      ) : asking && now.wrong > 0 ? (
        <TourTip step={4} title="Not quite, try again">You have five tries. Stuck? Press the hint to see which piece to move.</TourTip>
      ) : asking ? (
        <TourTip step={4} title="Your turn: find the better move">This is a position where you went wrong in your game. Drag a piece to the move you think the engine prefers.</TourTip>
      ) : (
        <TourTip step={4} title="Playing through your game">Press the next arrow. LineCheck stops at your mistakes and asks you for a better move.</TourTip>
      )}
      <div className="board-col">
        {mode === 'review' ? engineCard : coachBox}
        <div className="board-stack">
        {clockRow(orientation === 'white' ? 'b' : 'w')}
        <div className="with-eval">
          {mode === 'review' && bar ? <EvalBar share={bar.share} label={bar.label} flipped={orientation === 'black'} /> : <div className="evalbar-gap" aria-hidden="true" />}
          <div className="review-board">
            <MoveBoard
              fen={fen}
              last={last}
              orientation={orientation}
              arrows={arrows}
              marks={hinting ? { [best!.move.slice(0, 2)]: HINT } : {}}
              onMove={asking && !now.outcome ? guess : mode === 'review' && review && !showBest ? explorePlay : undefined}
              badge={badge}
              cheer={cheer}
            />
            {loading && <Reviewing progress={progress} total={total} />}
          </div>
        </div>
        {clockRow(orientation === 'white' ? 'w' : 'b')}
        </div>
      </div>

      <div className="panel">
        {error && (
          <div className="status" role="alert">
            {error} <button type="button" className="text-btn" onClick={retry}>Try again</button>
          </div>
        )}
        {mode === 'review' && coachBox}
        {mode === 'review' && review && (
          <div className="card summary">
            <div>
              <span>{white} <b>{review.accuracy.w?.toFixed(1) ?? '–'}</b></span>
              <span>{black} <b>{review.accuracy.b?.toFixed(1) ?? '–'}</b></span>
            </div>
            <EvalGraph review={review} ply={explore ? mainPly : ply} onSelect={(n) => (explore ? (setExplore({ ...explore, current: n }), setPly(n)) : goTo(n))} />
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
          {mode === 'review' && explore ? (
            <MoveList game={explore} onSelect={selectNode} grades={{ ...mainGrades, ...sideGrades }} />
          ) : (
          <div ref={rows}>
            {Array.from({ length: Math.ceil((visible ? cells.length : 0) / 2) }, (_, n) => (
              <div key={n} className="move-row">
                <span>{Number(firstNumber) + n}.</span>
                {moveCell(cells[n * 2])}
                {moveCell(cells[n * 2 + 1])}
              </div>
            ))}
          </div>
          )}
        </section>
        <div className="pair nav">
          <button type="button" {...holdPrev} className="btn soft tall hold" aria-label="Previous move" disabled={!review || asking || (explore ? explore.current === 0 : ply === 0)}><Icon name="prev" size={24} /></button>
          <button type="button" {...holdNext} className="btn soft tall hold" aria-label="Next move" disabled={!review || asking || (explore ? explore.nodes[explore.current].children.length === 0 : ply === total)}><Icon name="next" size={24} /></button>
        </div>
        {mode === 'train' ? (
          <button type="button" className="btn outline" disabled={!review || asking || ply === total} onClick={nextMistake}>
            {list.some((i) => i > ply && results[i] === undefined) ? 'Skip to the next mistake' : 'Go to the end'}
          </button>
        ) : (
          <div className="pair">
            <button type="button" className="btn soft" onClick={() => setFlipped(!flipped)}>Flip board</button>
            {settings.flow !== 'review' && <button type="button" className="btn soft" onClick={() => { setMode('train'); setExplore(null); setEngineOn(false); setPly(0); setReached(0); setResults({}); setAttempt({ at: -1, wrong: 0 }); setShowBest(false); setPreview(null); }}>
              Train again
            </button>}
          </div>
        )}
      </div>
    </div>
  );
}
