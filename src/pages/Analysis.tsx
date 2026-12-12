import { useEffect, useMemo, useState } from 'react';
import { useSeo } from '../lib/seo';
import { PieceGlyph } from '../components/Cburnett';
import { useHold } from '../lib/useHold';
import { Link } from 'react-router-dom';
import EvalBar from '../components/EvalBar';
import Icon from '../components/Icon';
import MoveBoard from '../components/MoveBoard';
import MoveList from '../components/MoveList';
import PlayBoard from '../components/PlayBoard';
import { fromFen, PIECE_TYPES, pieceName, startPosition, toFen, type Color, type Piece, type Position } from '../lib/chess';
import { scoreText, STRENGTH, useEngine, whiteShare, type Request } from '../lib/engine';
import { clearCurrent, currentGame, loadTree, saveGame, savedGames, saveTree } from '../lib/games';
import { cueFor, feedback } from '../lib/feedback';
import { useSettings } from '../lib/settings';
import OpeningName from '../components/OpeningName';
import { chessAt, newGame, play, statusText, type Game } from '../lib/tree';
import { positionProblem } from '../lib/validate';

const PALETTE: Piece[] = (['w', 'b'] as Color[]).flatMap((c) => PIECE_TYPES.map((t): Piece => `${c}${t}`));
const ENGINE_KEY = 'linecheck.engine';
const STRENGTH_NAME = { fast: 'Fast', normal: 'Normal', deep: 'Chess.com / Lichess level' };

function engineWasOn() {
  try {
    return sessionStorage.getItem(ENGINE_KEY) === 'on';
  } catch {
    return false;
  }
}

// The analysis survives moving to another page and back.
function restore(): Game {
  try {
    const saved = loadTree();
    if (saved && chessAt(saved)) return saved;
  } catch {
    // Nothing usable saved.
  }
  return newGame();
}

export default function Analysis() {
  useSeo({ title: 'Free Chess Analysis Board with Stockfish | LineCheck.Com', description: 'Set up any position, play moves and see Stockfish’s best lines on a free online chess analysis board.', path: '/analysis' });
  const { settings } = useSettings();
  const [game, setGame] = useState(restore);
  // The loaded game (from a PGN or a game list), if any.
  const [record, setRecord] = useState(currentGame);
  const [saved, setSaved] = useState(() => savedGames().some((g) => g.id === record?.id));
  const [flipped, setFlipped] = useState(record?.you === 'b');
  const [engineOn, setEngineOn] = useState(engineWasOn);

  const [editing, setEditing] = useState(false);
  const [position, setPosition] = useState<Position>({});
  const [turn, setTurn] = useState<Color>('w');
  const [tool, setTool] = useState<Piece | null>('wP');
  const [fenDraft, setFenDraft] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const chess = useMemo(() => chessAt(game), [game]);
  const node = game.nodes[game.current];
  const pathFens = useMemo(() => {
    const fens: string[] = [];
    for (let n = game.current; n >= 0; n = game.nodes[n].parent) fens.unshift(game.nodes[n].fen);
    return fens;
  }, [game]);
  const fen = toFen(position, turn);

  useEffect(() => saveTree(game), [game]);

  // A new or edited position is no longer the loaded game.
  const startOver = (next: Game) => {
    setGame(next);
    setRecord(null);
    clearCurrent();
  };

  useEffect(() => {
    try {
      sessionStorage.setItem(ENGINE_KEY, engineOn ? 'on' : 'off');
    } catch {
      // Storage blocked.
    }
  }, [engineOn]);

  // ---- Engine ----
  const request = useMemo((): Request | null => {
    if (!engineOn || editing || chess.isGameOver()) return null;
    return {
      fen: node.fen,
      rootFen: game.nodes[0].fen,
      moves: chess.history({ verbose: true }).map((m) => m.lan),
      lines: settings.engineLines,
      strength: settings.strength,
    };
  }, [engineOn, editing, chess, node, game, settings.engineLines, settings.strength]);
  const { analysis, failed } = useEngine(engineOn, request);
  const lines = analysis?.lines ?? [];
  const best = lines[0];

  // The bar keeps its last value while the next position is being searched.
  const [bar, setBar] = useState({ share: 0.5, label: '0.0' });
  if (engineOn) {
    const over = chess.isCheckmate()
      ? { share: chess.turn() === 'w' ? 0 : 1, label: chess.turn() === 'w' ? '0-1' : '1-0' }
      : chess.isGameOver()
        ? { share: 0.5, label: '½' }
        : best && { share: whiteShare(best), label: scoreText(best) };
    if (over && (over.share !== bar.share || over.label !== bar.label)) setBar(over);
  }

  const engineState = !engineOn
    ? 'Off'
    : failed
      ? 'Could not start. Turn it off and on again.'
      : chess.isGameOver()
        ? 'Game over'
        : !analysis
          ? 'Starting…'
          : `Depth ${analysis.depth}${analysis.done ? ', done' : '…'}`;

  const goTo = (id: number) => {
    if (id === game.current) return;
    const forward = game.nodes[id].parent === game.current;
    setGame({ ...game, current: id });
    feedback(forward ? cueFor(game.nodes[id].san) : 'move', settings);
  };

  const lineEnd = () => {
    let id = game.current;
    while (game.nodes[id].children.length) id = game.nodes[id].children[0];
    return id;
  };
  const back = () => node.parent >= 0 && goTo(node.parent);
  const next = () => node.children.length && goTo(node.children[0]);
  const holdBack = useHold(() => { back(); });
  const holdNext = useHold(() => { next(); });

  useEffect(() => {
    if (editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
      const action = { ArrowLeft: back, ArrowRight: next, ArrowUp: () => goTo(0), ArrowDown: () => goTo(lineEnd()) }[e.key];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const make = (from: string, to: string, piece?: string): boolean => {
    const result = play(game, from, to, piece);
    if (!result) return false;
    setGame(result.game);
    const after = chessAt(result.game);
    feedback(after.isCheckmate() ? 'end' : after.isGameOver() ? 'draw' : cueFor(result.san), settings);
    return true;
  };

  // Training needs a game on the board.
  const canTrain = !!record || game.nodes[0].children.length > 0;

  // ---- Edit Position ----
  const openEditor = () => {
    const parsed = fromFen(node.fen);
    if (!parsed) return;
    setPosition(parsed.position);
    setTurn(parsed.turn);
    setEditing(true);
    setMessage('');
  };

  const change = (next: Position) => {
    setPosition(next);
    setFenDraft(null);
    setMessage('');
  };

  const place = (square: string) => {
    const next = { ...position };
    if (tool && next[square] !== tool) next[square] = tool;
    else delete next[square];
    change(next);
  };

  const dragPiece = (from: string, to: string | null) => {
    const next = { ...position };
    const piece = next[from];
    delete next[from];
    if (to && piece) next[to] = piece;
    change(next);
    return true;
  };

  const typeFen = (text: string) => {
    setFenDraft(text);
    const parsed = fromFen(text);
    if (parsed) {
      setPosition(parsed.position);
      setTurn(parsed.turn);
      setMessage('');
    } else {
      setMessage('That FEN is not complete or not valid.');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fen);
      setMessage('FEN copied.');
    } catch {
      setMessage('Select the FEN text to copy it.');
    }
  };

  const analyze = () => {
    const problem = positionProblem(position, turn);
    if (problem) {
      setMessage(problem);
      feedback('illegal', settings);
      return;
    }
    // An unchanged position keeps the moves already made.
    const same = (f: string) => f.split(' ').slice(0, 2).join(' ');
    if (same(fen) !== same(node.fen)) startOver(newGame(fen));
    setEditing(false);
    setFenDraft(null);
    setMessage('');
  };

  const orientation = flipped ? 'black' : 'white';

  return (
    <div className={`workspace ${editing ? 'editing' : 'viewing'}`}>
      <h1 className="page-title">{editing ? 'Edit Position' : 'Analysis Board'}</h1>
      {record && !editing && (
        <div className="loaded">
          <strong>{record.white} vs {record.black}</strong>
          {record.result !== '*' && <span>{record.result}</span>}
          <button type="button" className="text-btn" disabled={saved} onClick={() => { saveGame(record); setSaved(true); }}>
            {saved ? 'Saved' : 'Save game'}
          </button>
        </div>
      )}

      <div className="board-col with-tools">
        {engineOn && !editing && <EvalBar share={bar.share} label={bar.label} flipped={flipped} />}
        {editing ? (
          <div className="board-wrap">
            <PlayBoard
              options={{
                id: 'editor',
                position: fen,
                boardOrientation: orientation,
                allowDragOffBoard: true,
                showAnimations: false, // placed pieces appear at once
                onSquareClick: ({ square }) => place(square),
                onPieceDrop: ({ sourceSquare, targetSquare }) => dragPiece(sourceSquare, targetSquare),
              }}
            />
          </div>
        ) : (
          <MoveBoard
            fen={node.fen}
            last={node.from ? [node.from, node.to] : []}
            orientation={orientation}
            arrows={best ? [{ startSquare: best.first.slice(0, 2), endSquare: best.first.slice(2, 4), color: 'rgba(63,122,50,.75)' }] : []}
            onMove={make}
          />
        )}
        {editing && (
          <div className="tools">
            <button type="button" className="btn soft icon" aria-label="Flip board" onClick={() => setFlipped(!flipped)}><Icon name="flip" /></button>
            <button type="button" className="btn soft icon" aria-label="Reset to starting position" onClick={() => { change(startPosition()); setTurn('w'); }}><Icon name="reset" /></button>
            <button type="button" className="btn soft icon" aria-label="Clear board" onClick={() => change({})}><Icon name="trash" /></button>
          </div>
        )}
      </div>

      <div className="panel">
        {editing ? (
          <>
            <div className="card palette">
              <div role="group" aria-label="Pieces">
                {PALETTE.map((p) => (
                  <button key={p} type="button" className={`swatch piece ${p[0]}`} aria-label={pieceName(p)} aria-pressed={tool === p} onClick={() => setTool(p)}>
                    <PieceGlyph code={p} />
                  </button>
                ))}
              </div>
              <button type="button" className="btn soft eraser" aria-pressed={tool === null} onClick={() => setTool(null)}>Eraser</button>
              <p className="hint">Tap a square to place. Drag a piece to move it, or off the board to remove it.</p>
            </div>
            <div role="status" className="status grow">{message}</div>
            <button type="button" className="btn outline" onClick={() => { setTurn(turn === 'w' ? 'b' : 'w'); setFenDraft(null); setMessage(''); }}>
              {turn === 'w' ? 'White' : 'Black'} to move (tap to change)
            </button>
            <div className="input-row">
              <input value={fenDraft ?? fen} aria-label="FEN of this position" className="mono" spellCheck={false} onChange={(e) => typeFen(e.target.value)} />
              <button type="button" className="btn soft" onClick={copy}>Copy</button>
            </div>
            <button type="button" className="btn primary tall" onClick={analyze}>Analyze position</button>
          </>
        ) : (
          <>
            <div className="card engine">
              <div className="engine-head">
                <div>
                  <h2>Engine</h2>
                  <small role="status">{engineState}</small>
                </div>
                <button type="button" role="switch" className="switch-toggle" aria-checked={engineOn} aria-label="Engine on or off" onClick={() => setEngineOn(!engineOn)}>
                  <span />
                </button>
              </div>
              {engineOn && !failed && !chess.isGameOver() && (
                <>
                  <ol className="engine-lines">
                    {Array.from({ length: Math.min(settings.engineLines, chess.moves().length) }, (_, i) => {
                      const line = lines[i];
                      return (
                        <li key={i}>
                          {line ? (
                            <button type="button" title={line.text} onClick={() => make(line.first.slice(0, 2), line.first.slice(2, 4), line.first[4])}>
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
                  <small className="engine-note">
                    Stockfish · {STRENGTH_NAME[settings.strength]} (depth {STRENGTH[settings.strength].depth}) · <Link to="/settings">Change</Link>
                  </small>
                </>
              )}
            </div>
            <section className={`card moves-box${engineOn ? ' compact' : ''}`} aria-label="Moves">
              <OpeningName fens={pathFens} />
              <div role="status" className="game-status">{statusText(chess)}</div>
              <MoveList game={game} onSelect={goTo} />
              <div className="moves-foot">
                <button type="button" className="text-btn" onClick={() => startOver(newGame())}>New game</button>
              </div>
            </section>
            <div className="action-row">
              <button type="button" {...holdBack} className="btn soft icon hold" aria-label="Previous move" disabled={node.parent < 0}><Icon name="prev" size={22} /></button>
              <button type="button" {...holdNext} className="btn soft icon hold" aria-label="Next move" disabled={!node.children.length}><Icon name="next" size={22} /></button>
              <button type="button" className="btn soft" onClick={() => setFlipped(!flipped)}>Flip board</button>
              <button type="button" className="btn soft" onClick={openEditor}>Edit Position</button>
            </div>
            {canTrain ? (
              <Link to="/training/overview" className="btn gold">Engine Training</Link>
            ) : (
              <>
                <button type="button" className="btn gold" disabled>Engine Training</button>
                <small className="note">Load a game or play some moves to start training.</small>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
