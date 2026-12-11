import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { openGame } from '../lib/games';
import { fetchGames, type Site } from '../lib/online';
import { useSettings } from '../lib/settings';
import { setTour } from '../lib/tour';

/** A guided first run: type a username, import the latest game, then the tips follow you into training. */
export default function QuickDemo() {
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [site, setSite] = useState<Site>('chesscom');
  const [name, setName] = useState(settings.chesscom);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <div className="demo-open">
        <button type="button" className="btn gold" onClick={() => setOpen(true)}>Try the 1-minute guided demo</button>
        <Link to="/guides/how-to-use-linecheck" className="text-btn">Read the full guide</Link>
      </div>
    );
  }

  const importLatest = async () => {
    const user = name.trim();
    if (!user) return setError('Type your username first.');
    setBusy(true);
    setError('');
    try {
      const found = await fetchGames(site, user, {});
      if (!found.games[0]) throw new Error('No games found for that username. Check the spelling, or try the other site.');
      openGame(found.games[0]);
      setTour(true);
      navigate('/training/overview');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <section className="card demo" aria-label="Guided demo">
      <small>Guided demo · Step {step} of 2, then we follow you into training</small>
      {step === 1 ? (
        <>
          <h2>1. Tell us where you play</h2>
          <p>Choose your site and type your username. We only read your public games.</p>
          <div className="tabs" role="group" aria-label="Chess site">
            {(['chesscom', 'lichess'] as Site[]).map((s) => (
              <button key={s} type="button" aria-pressed={site === s} onClick={() => { setSite(s); setName(settings[s]); }}>{s === 'chesscom' ? 'Chess.com' : 'Lichess'}</button>
            ))}
          </div>
          <input aria-label="Username" placeholder="Username" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />
          <div className="demo-actions">
            <button type="button" className="btn primary" disabled={!name.trim()} onClick={() => setStep(2)}>Next</button>
            <button type="button" className="text-btn" onClick={() => setOpen(false)}>Close</button>
          </div>
        </>
      ) : (
        <>
          <h2>2. Import your latest game</h2>
          <p>We load your most recent game from {site === 'chesscom' ? 'Chess.com' : 'Lichess'} as <b>{name.trim()}</b>. Stockfish then checks it, and a short guide shows you what to do at every step.</p>
          <div className="demo-actions">
            <button type="button" className="btn primary" disabled={busy} onClick={importLatest}>{busy ? 'Loading…' : 'Import my latest game'}</button>
            <button type="button" className="text-btn" onClick={() => setStep(1)}>Back</button>
          </div>
        </>
      )}
      <div role="status" className="status">{error}</div>
    </section>
  );
}
