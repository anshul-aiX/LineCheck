import { useEffect, useState, type FormEvent } from 'react';
import { useSeo } from '../lib/seo';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import GameList, { outcome } from '../components/GameList';
import { openGame, saveGame, savedGames, type GameRecord } from '../lib/games';
import { fetchGames, type Page, type Site } from '../lib/online';
import { useSettings } from '../lib/settings';

// Lists already loaded, so coming back from the board does not fetch again.
const cache = new Map<string, Page>();
let lastSearch = '';
let lastResult = 'All';

const RESULTS = ['All', 'Won', 'Lost', 'Draw'];
const time = (date: string, clock: string) => (date ? new Date(`${date}T${clock}`).getTime() : undefined);

export default function Games() {
  useSeo({ title: 'Your Games | LineCheck.Com', path: '/', noindex: true });
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams(lastSearch);
  const site: Site = params.get('site') === 'lichess' ? 'lichess' : 'chesscom';
  const user = params.get('user')?.trim() ?? '';
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const key = `${site}:${user.toLowerCase()}:${from}:${to}`;

  const [tab, setTab] = useState<Site>(site);
  const [name, setName] = useState(user || settings[site]);
  const [since, setSince] = useState(from);
  const [until, setUntil] = useState(to);
  const [result, setResult] = useState(lastResult);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [page, setPage] = useState<Page | undefined>(() => cache.get(key));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(() => new Set(savedGames().map((g) => g.id)));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    lastSearch = params.toString();
    setError('');
    setNote('');
    setPicked(new Set());
    const known = cache.get(key);
    setPage(known);
    if (known) return;
    let stale = false;
    setLoading(true);
    fetchGames(site, user, { from: time(from, '00:00:00'), to: time(to, '23:59:59.999') })
      .then((found) => {
        if (stale) return;
        cache.set(key, found);
        setPage(found);
      })
      .catch((e: Error) => !stale && setError(e.message))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
      setLoading(false);
    };
    // `key` covers site, user and dates.
  }, [key, attempt]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const username = name.trim();
    if (!username) return setError('Enter a username first.');
    if (since && until && since > until) return setError('The "From" date is after the "To" date.');
    cache.delete(`${tab}:${username.toLowerCase()}:${since}:${until}`); // asking again means "refresh"
    setParams({ site: tab, user: username, ...(since && { from: since }), ...(until && { to: until }) });
    setAttempt((n) => n + 1);
  };

  const navigate = useNavigate();
  // Opens the newest game of this player and goes straight to its review.
  const latest = async () => {
    const username = name.trim();
    if (!username) return setError('Enter a username first.');
    setLoading(true);
    setError('');
    setNote('');
    try {
      const found = await fetchGames(tab, username, {});
      const newest = found.games[0];
      if (!newest) {
        setError('No games found for that username.');
      } else {
        openGame(newest);
        navigate('/training/overview');
        return;
      }
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  };

  const loadMore = async () => {
    if (!page?.more) return;
    setLoading(true);
    setError('');
    try {
      const older = await page.more();
      const all = { games: [...page.games, ...older.games], more: older.more };
      cache.set(key, all);
      setPage(all);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  };

  const shown = page?.games.filter((g) => result === 'All' || outcome(g) === result) ?? [];
  const selectable = shown.filter((g) => !saved.has(g.id));
  // Only games that are both ticked and visible get added.
  const chosen = selectable.filter((g) => picked.has(g.id));
  const allPicked = selectable.length > 0 && chosen.length === selectable.length;

  const save = (games: GameRecord[]) => {
    [...games].reverse().forEach(saveGame); // keeps newest first
    setSaved(new Set([...saved, ...games.map((g) => g.id)]));
    setPicked(new Set());
    setNote(games.length === 1 ? 'Added 1 game to Saved Games.' : `Added ${games.length} games to Saved Games.`);
  };

  const toggle = (g: GameRecord) => {
    const next = new Set(picked);
    if (!next.delete(g.id)) next.add(g.id);
    setPicked(next);
    setNote('');
  };

  return (
    <div className="games-page">
      <div className="games-head">
        <h1>Your Games</h1>
        <Link to="/report" className="btn soft">Weekly Report</Link>
      </div>

      <div className="card search">
        <div className="tabs" role="group" aria-label="Chess site">
          {(['chesscom', 'lichess'] as Site[]).map((s) => (
            <button key={s} type="button" aria-pressed={tab === s} onClick={() => { setTab(s); setName(settings[s]); }}>
              {s === 'chesscom' ? 'Chess.com' : 'Lichess'}
            </button>
          ))}
        </div>
        <form onSubmit={submit}>
          <input aria-label="Username" placeholder="Username" value={name} onChange={(e) => setName(e.target.value)} />
          <label>
            From
            <input type="date" value={since} max={until || undefined} onChange={(e) => setSince(e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={until} min={since || undefined} onChange={(e) => setUntil(e.target.value)} />
          </label>
          <button type="submit" className="btn primary">Show games</button>
          <button type="button" className="btn gold" disabled={loading} onClick={latest}>Latest game</button>
          {(since || until) && (
            <button type="button" className="text-btn" onClick={() => { setSince(''); setUntil(''); }}>Clear dates</button>
          )}
        </form>
        <small>Have a PGN? <Link to="/">Paste it on the home page</Link>.</small>
      </div>

      <div role="status" className="status">{loading ? 'Loading games…' : error}</div>

      {page && page.games.length > 0 && (
        <>
          <div className="toolbar">
            <div className="tabs choice" role="group" aria-label="Filter by result">
              {RESULTS.map((r) => (
                <button key={r} type="button" aria-pressed={result === r} onClick={() => { setResult(r); lastResult = r; }}>{r}</button>
              ))}
            </div>
            <small>{shown.length} of {page.games.length} loaded games</small>
          </div>
          <div className="toolbar">
            <label className="select-all">
              <input
                type="checkbox"
                className="tick"
                checked={allPicked}
                disabled={!selectable.length}
                onChange={() => { setPicked(new Set(allPicked ? [] : selectable.map((g) => g.id))); setNote(''); }}
              />
              Select all shown
            </label>
            <button type="button" className="btn gold" disabled={!chosen.length} onClick={() => save(chosen)}>
              Add {chosen.length || ''} to Saved Games
            </button>
          </div>
          <div role="status" className="status">
            {note && <>{note} <Link to="/training/saved">View saved games</Link></>}
          </div>
        </>
      )}

      {page && (shown.length ? (
        <GameList
          games={shown}
          selection={{ has: (g) => picked.has(g.id), disabled: (g) => saved.has(g.id), toggle }}
          action={(g) => (saved.has(g.id) ? { label: 'Saved', disabled: true } : { label: 'Save' })}
          onAction={(g) => save([g])}
        />
      ) : (
        <p className="hint">
          {page.games.length
            ? `No ${result.toLowerCase()} games among those loaded.${page.more ? ' Load more to look further back.' : ''}`
            : from || to ? 'No games found between those dates.' : 'No standard chess games found for this player.'}
        </p>
      ))}

      {page?.more && (
        <button type="button" className="btn soft more" disabled={loading} onClick={loadMore}>Load more</button>
      )}
    </div>
  );
}
