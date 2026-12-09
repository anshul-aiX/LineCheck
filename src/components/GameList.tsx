import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openGame, SOURCE_NAME, type GameRecord } from '../lib/games';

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
              <button type="button" className="btn soft" disabled={second.disabled} onClick={() => onAction(g)}>{second.label}</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
