import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';
import { useSettings } from '../lib/settings';
import { fetchGames, type Site } from '../lib/online';
import { BAD, describe, reviewForReport, storedReviews, type Played, type Phase, type Reviewed } from '../lib/report';
import { dayKey, trainingDays } from '../lib/streak';
import { usageByDay } from '../lib/usage';

const DAY = 86_400_000;
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const duration = (s: number) => {
  const minutes = Math.round(s / 60);
  if (minutes < 1) return s > 0 ? 'under 1 min' : '0 min';
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};
const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
const MAX_REVIEW = 8;

interface Loaded { site: Site; user: string; games: Played[] }

export default function Report() {
  useSeo({ title: 'Weekly Report | LineCheck.Com', path: '/report', noindex: true });
  const { settings } = useSettings();
  const [site, setSite] = useState<Site>('chesscom');
  const [names, setNames] = useState<Record<Site, string>>({ chesscom: settings.chesscom, lichess: settings.lichess });
  const [loaded, setLoaded] = useState<Loaded[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reviews, setReviews] = useState<Record<string, Reviewed>>(storedReviews);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  // ---- Time on the site ----
  const week = useMemo(() => {
    const usage = usageByDay();
    const trained = trainingDays();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * DAY);
      const key = dayKey(d);
      return { key, label: WEEKDAY[d.getDay()], seconds: usage[key] ?? 0, trained: trained.has(key) };
    });
  }, []);
  const total = week.reduce((a, d) => a + d.seconds, 0);
  const peak = Math.max(60, ...week.map((d) => d.seconds));

  // ---- Games ----
  const load = async () => {
    setError('');
    setLoading(true);
    setLoaded([]);
    try {
      const sites = [site];
      if (!names[site].trim()) throw new Error('Enter your username first.');
      const from = Date.now() - 7 * DAY;
      const out: Loaded[] = [];
      for (const site of sites) {
        const user = names[site].trim();
        let page = await fetchGames(site, user, { from });
        const records = [...page.games];
        while (page.more && records.length < 60) {
          page = await page.more();
          records.push(...page.games);
        }
        out.push({ site, user, games: records.flatMap((r) => describe(r, user) ?? []) });
      }
      setLoaded(out);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const games = loaded.flatMap((l) => l.games);
  const wins = games.filter((g) => g.result === 'win').length;
  const losses = games.filter((g) => g.result === 'loss').length;
  const draws = games.filter((g) => g.result === 'draw').length;
  const byColor = (c: 'w' | 'b') => {
    const mine = games.filter((g) => g.color === c);
    return { n: mine.length, score: percent(mine.filter((g) => g.result === 'win').length + mine.filter((g) => g.result === 'draw').length / 2, mine.length) };
  };

  const openings = useMemo(() => {
    const map = new Map<string, { n: number; w: number; d: number; l: number }>();
    for (const g of games) {
      const row = map.get(g.opening) ?? { n: 0, w: 0, d: 0, l: 0 };
      row.n++;
      if (g.result === 'win') row.w++;
      else if (g.result === 'draw') row.d++;
      else if (g.result === 'loss') row.l++;
      map.set(g.opening, row);
    }
    return [...map].sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  }, [loaded]);

  // Chess.com ratings are not shown.
  const rating = loaded.filter((l) => l.site === 'lichess').map(({ site, games: g }) => {
    const withElo = g.filter((x) => x.yourElo);
    if (withElo.length < 2) return null;
    // Games come newest first.
    return { site, from: withElo.at(-1)!.yourElo!, to: withElo[0].yourElo! };
  }).filter(Boolean) as { site: Site; from: number; to: number }[];

  // ---- Mistakes (Stockfish, once per game) ----
  const analyse = async () => {
    const todo = games.slice(0, MAX_REVIEW);
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setError('');
    try {
      const next = { ...reviews };
      for (let i = 0; i < todo.length; i++) {
        setProgress({ done: i, total: todo.length });
        next[todo[i].id] = await reviewForReport(todo[i], 'fast', () => {}, controller.signal);
      }
      setReviews(next);
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const reviewed = games.map((g) => reviews[g.id]).filter(Boolean) as Reviewed[];
  const mistakes = useMemo(() => {
    const phases: Record<Phase, { moves: number; bad: number; blunders: number }> = {
      Opening: { moves: 0, bad: 0, blunders: 0 }, Middlegame: { moves: 0, bad: 0, blunders: 0 }, Endgame: { moves: 0, bad: 0, blunders: 0 },
    };
    const byOpening = new Map<string, number>();
    const kinds: Record<string, number> = { Inaccuracy: 0, Mistake: 0, Blunder: 0, Miss: 0 };
    for (const r of reviewed) {
      for (const m of r.moves) {
        phases[m.phase].moves++;
        if (BAD.includes(m.grade)) {
          phases[m.phase].bad++;
          kinds[m.grade]++;
          if (m.grade !== 'Inaccuracy') byOpening.set(m.opening, (byOpening.get(m.opening) ?? 0) + 1);
        }
        if (m.grade === 'Blunder') phases[m.phase].blunders++;
      }
    }
    const accuracies = reviewed.map((r) => r.accuracy).filter((a): a is number => a !== null);
    const accuracy = accuracies.length ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : null;
    return { phases, kinds, accuracy, worstOpening: [...byOpening].sort((a, b) => b[1] - a[1])[0] };
  }, [reviews, loaded]);

  const brilliantGames = games
    .map((g) => ({ g, n: (reviews[g.id]?.moves ?? []).filter((m) => m.grade === 'Brilliant').length }))
    .filter((x) => x.n > 0);
  const brilliantTotal = brilliantGames.reduce((a, x) => a + x.n, 0);

  const insights: string[] = [];
  if (reviewed.length) {
    const rate = (p: Phase) => (mistakes.phases[p].moves ? mistakes.phases[p].bad / mistakes.phases[p].moves : 0);
    const worst = (['Opening', 'Middlegame', 'Endgame'] as Phase[]).filter((p) => mistakes.phases[p].moves >= 8).sort((a, b) => rate(b) - rate(a))[0];
    if (worst && rate(worst) >= 0.04) insights.push(`Most of your slips come in the ${worst.toLowerCase()}: about ${Math.round(rate(worst) * 100)} in 100 moves there were inaccuracies or worse.`);
    if (mistakes.kinds.Blunder) insights.push(`${mistakes.kinds.Blunder} blunder${mistakes.kinds.Blunder === 1 ? '' : 's'} in ${reviewed.length} games. Training on those positions is the quickest gain.`);
    if (mistakes.worstOpening) insights.push(`Your costly mistakes cluster in the ${mistakes.worstOpening[0]}. Review that line first.`);
    if (mistakes.accuracy !== null) {
      insights.push(mistakes.accuracy >= 85 ? 'Your accuracy is high. Gains now come from converting advantages and from the few big errors.' : mistakes.accuracy >= 70 ? 'Solid accuracy. Cutting the biggest mistakes will move your rating more than polishing small ones.' : 'Accuracy is where the rating is being lost. Work through your mistakes with Engine Training after each game.');
    }
  }

  const hasName = names[site].trim();

  return (
    <div className="weekly">
      <h1>Weekly Report</h1>
      <p className="hint">Your last 7 days: time on the site, your games and the mistakes that keep coming back.</p>

      <section className="card">
        <h2>Time on LineCheck</h2>
        <div className="weekly-total"><b>{duration(total)}</b> <span>this week · {week.filter((d) => d.trained).length} training day{week.filter((d) => d.trained).length === 1 ? '' : 's'}</span></div>
        <div className="week-bars" role="img" aria-label="Time on the site each day">
          {week.map((d) => (
            <div key={d.key} className={d.trained ? 'trained' : ''}>
              <span style={{ height: `${Math.max(3, (d.seconds / peak) * 100)}%` }} title={duration(d.seconds)} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
        <small className="muted">Counted in this browser while the page is open and in use.</small>
      </section>

      <section className="card">
        <h2>Your games this week</h2>
        <div className="tabs" role="group" aria-label="Chess site">
          {(['chesscom', 'lichess'] as Site[]).map((s) => (
            <button key={s} type="button" aria-pressed={site === s} onClick={() => { setSite(s); setLoaded([]); setError(''); }}>
              {s === 'chesscom' ? 'Chess.com' : 'Lichess'}
            </button>
          ))}
        </div>
        <div className="weekly-names">
          <input aria-label="Username" value={names[site]} onChange={(e) => setNames({ ...names, [site]: e.target.value })} placeholder="Username" />
        </div>
        <button type="button" className="btn gold" disabled={loading || !hasName} onClick={load}>{loading ? 'Loading…' : loaded.length ? 'Refresh' : 'Load my week'}</button>
        {error && <div className="status" role="alert">{error}</div>}

        {loaded.length > 0 && games.length === 0 && <p className="hint">No standard games found in the last 7 days.</p>}
        {games.length > 0 && (
          <>
            <div className="weekly-total"><b>{games.length}</b> <span>games · {wins} won · {draws} drawn · {losses} lost</span></div>
            <div className="wdl" role="img" aria-label="Wins, draws and losses">
              <i className="w" style={{ flex: wins }} /><i className="d" style={{ flex: draws }} /><i className="l" style={{ flex: losses }} />
            </div>
            <p className="hint">
              Score as White {byColor('w').n ? `${byColor('w').score}%` : '–'} ({byColor('w').n} game{byColor('w').n === 1 ? '' : 's'}), as Black {byColor('b').n ? `${byColor('b').score}%` : '–'} ({byColor('b').n} game{byColor('b').n === 1 ? '' : 's'}).
              {rating.map((r) => ` Lichess rating ${r.from} → ${r.to} (${r.to - r.from >= 0 ? '+' : ''}${r.to - r.from}).`).join('')}
            </p>
            <h3>Openings you played</h3>
            <table className="report-table">
              <thead><tr><th>Opening</th><th>Games</th><th>W-D-L</th><th>Score</th></tr></thead>
              <tbody>
                {openings.map(([name, o]) => (
                  <tr key={name}><td>{name}</td><td>{o.n}</td><td>{o.w}-{o.d}-{o.l}</td><td>{percent(o.w + o.d / 2, o.n)}%</td></tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {games.length > 0 && (
        <section className="card">
          <h2>Common mistakes and strength</h2>
          <p className="hint">Stockfish checks your {Math.min(MAX_REVIEW, games.length)} most recent games. It takes a few minutes the first time, then it is remembered.</p>
          <button type="button" className="btn gold" disabled={!!progress} onClick={analyse}>
            {progress ? `Checking game ${progress.done + 1} of ${progress.total}…` : reviewed.length ? 'Check again' : 'Find my common mistakes'}
          </button>
          {reviewed.length > 0 && (
            <>
              <div className="weekly-total"><b>{mistakes.accuracy !== null ? mistakes.accuracy.toFixed(1) : '–'}</b> <span>average accuracy over {reviewed.length} games</span></div>
              <table className="report-table">
                <thead><tr><th>Phase</th><th>Your moves</th><th>Slips</th><th>Blunders</th></tr></thead>
                <tbody>
                  {(['Opening', 'Middlegame', 'Endgame'] as Phase[]).map((p) => (
                    <tr key={p}><td>{p}</td><td>{mistakes.phases[p].moves}</td><td>{mistakes.phases[p].bad}</td><td>{mistakes.phases[p].blunders}</td></tr>
                  ))}
                </tbody>
              </table>
              <div className="weekly-total"><b>{brilliantTotal}</b> <span>brilliant move{brilliantTotal === 1 ? '' : 's'} played</span></div>
              {brilliantGames.length > 0 && (
                <table className="report-table">
                  <thead><tr><th>Game</th><th>Date</th><th>Brilliant</th></tr></thead>
                  <tbody>
                    {brilliantGames.map(({ g, n }) => (
                      <tr key={g.id}><td>vs {g.opponent} · {g.opening}</td><td>{g.date}</td><td>{n}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              <ul className="insights">{insights.map((t) => <li key={t}>{t}</li>)}</ul>
              <Link className="btn outline" to="/games">Train on these games</Link>
            </>
          )}
        </section>
      )}
    </div>
  );
}
