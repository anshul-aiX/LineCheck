import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openGame, SOURCE_NAME, type GameRecord } from '../lib/games';
import { createPuzzlesFromGame } from '../lib/puzzles';

export function outcome(g: GameRecord): string {
  if (g.result === '1/2-1/2') return 'Draw';
  if (g.result !== '1-0' && g.result !== '0-1') return '';
  if (!g.you) return g.result;
  return (g.result === '1-0') === (g.you === 'w') ? 'Won' : 'Lost';
}

export default function GameList({ games, action, onAction, selection }: {
  games: GameRecord[];
  /** Adds a tickbox to every row. */
  selection?: { has: (g: GameRecord) => boolean; disabled: (g: GameRecord) => boolean; toggle: (g: GameRecord) => void };
  /** Label of the second button for a game, e.g. "Save". */
  action: (g: GameRecord) => { label: string; disabled?: boolean };
  onAction: (g: GameRecord) => void;
}) {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  // Making puzzles: which game is being checked, and what finished games produced.
  const [making, setMaking] = useState<string | null>(null);
  const [made, setMade] = useState<Record<string, string>>({});
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const puzzles = async (g: GameRecord) => {
    if (making) return;
    const controller = new AbortController();
    abort.current = controller;
    setMaking(g.id);
    setMessage('');
    try {
      const { made: count, total } = await createPuzzlesFromGame(g, () => {}, controller.signal);
      setMade((m) => ({ ...m, [g.id]: total === 0 ? 'No mistakes' : count === 0 ? 'Already added' : `${count} added` }));
    } catch (e) {
      if (!controller.signal.aborted) setMessage((e as Error).message || 'Could not make puzzles from this game.');
    } finally {
      setMaking(null);
    }
  };

  const analyze = (g: GameRecord) => {
    try {
      openGame(g);
      navigate('/analysis');
    } catch {
      setMessage('This game has no moves that can be shown.');
    }
  };

  return (
    <>
      <div role="status" className="status">{message}</div>
      <ul className="game-list">
        {games.map((g) => {
          const result = outcome(g);
          const second = action(g);
          return (
            <li key={g.id}>
              {selection && (
                <input
                  type="checkbox"
                  className="tick"
                  aria-label={`Select ${g.white} vs ${g.black}, ${g.date}`}
                  checked={selection.has(g)}
                  disabled={selection.disabled(g)}
                  onChange={() => selection.toggle(g)}
                />
              )}
              <div className="game-info">
                <strong>{g.white} vs {g.black}</strong>
                <small>{[SOURCE_NAME[g.source], g.time, g.date].filter(Boolean).join(' · ')}</small>
              </div>
              <span className={`result ${result.toLowerCase()}`}>{result}</span>
              <button type="button" className="btn primary" onClick={() => analyze(g)}>Analyze</button>
              <button type="button" className="btn soft" disabled={!!making} title="Turn your mistakes in this game into puzzles" onClick={() => puzzles(g)}>
                {making === g.id ? 'Checking…' : made[g.id] ?? 'Create puzzles'}
              </button>
              <button type="button" className="btn soft" disabled={second.disabled} onClick={() => onAction(g)}>{second.label}</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
