import { setConsent } from '../lib/consent';
import { useState, type FormEvent } from 'react';
import Board from '../components/Board';
import ProfileMenu from '../components/ProfileMenu';
import Streak from '../components/Streak';
import QuickDemo from '../components/QuickDemo';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { trainingDays } from '../lib/streak';
import { openGame, recordFromPgn } from '../lib/games';
import { useSettings } from '../lib/settings';
import { positionAt, SAN } from '../lib/operaGame';
import { useSeo } from '../lib/seo';

const SOURCES = {
  chesscom: { name: 'Chess.com', label: 'Chess.com username', placeholder: 'e.g. your_username' },
  lichess: { name: 'Lichess', label: 'Lichess username', placeholder: 'e.g. your_username' },
  pgn: { name: 'PGN', label: 'Paste your PGN', placeholder: '1. e4 e5 2. Nf3 d6 ...' },
};
type Source = keyof typeof SOURCES;

const FEATURES = [
  ['Move grades', 'From Brilliant to Blunder, so you can spot the key moments at a glance.'],
  ['Accuracy and eval graph', 'An accuracy score for both sides and the swing of the whole game.'],
  ['Engine lines', "Stockfish's top choices for any position, ready to play through."],
  ['Opening name', 'Know what you played and where you left the book.'],
  ['Biggest mistake', 'Jump straight to the move that cost you the most.'],
  ['Any source', 'Import by username from Chess.com or Lichess, or paste a PGN.'],
];

const FAQS = [
  ['Is LineCheck free?', 'Yes. Game review and Engine Training are free to use.'],
  ['What is the best chess training for players rated 1600 to 2400?', 'Train on your own games: review them, find the moments that decided them, and try to find the better move yourself. Engine Training on LineCheck does exactly this, then explains the engine’s top three moves.'],
  ['Which rating is LineCheck made for?', 'It is built for players rated roughly 1600 to 2400 on Chess.com, or the equivalent on Lichess, though anyone can use it.'],
  ['Do I need an account?', 'No. Enter a username or paste a PGN to start. Your training streak is saved in this browser.'],
  ['Which games can I review?', 'Games from Chess.com and Lichess, plus any game in PGN format.'],
  ['What does the report show?', 'Move grades, accuracy, an evaluation graph, the opening, engine lines and your biggest mistake.'],
  ['Which engine does it use?', 'Stockfish, a widely used open-source chess engine.'],
];

const toReview = () => document.getElementById('review')?.scrollIntoView({ behavior: 'smooth' });

export default function Home() {
  const { settings } = useSettings();
  const { user } = useAuth();
  // The streak appears after signing in or finishing a first training.
  const showStreak = !!user || trainingDays().size > 0;
  const [source, setSource] = useState<Source>('chesscom');
  const [query, setQuery] = useState(settings.chesscom);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(0);

  const navigate = useNavigate();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (!text) return setMessage(source === 'pgn' ? 'Paste a PGN first.' : 'Enter a username first.');
    if (source !== 'pgn') return navigate(`/games?${new URLSearchParams({ site: source, user: text })}`);
    try {
      openGame(recordFromPgn(text));
      navigate('/training/overview');
    } catch {
      setMessage('That PGN could not be read. Check that the moves are complete and legal.');
    }
  };

  useSeo({ title: 'Free Chess Review, Engine Training & Puzzles | LineCheck', description: 'Free chess game review with Stockfish. Train on your own mistakes, solve puzzles made from your games and track progress. Works with Chess.com and Lichess.', path: '/' });

  return (
    <div className="home">
      <ProfileMenu />

      <div className="home-body">
        <section id="review" className="hero">
          <h1>Check every line. Find the move you missed.</h1>
          <p>Free game review with Stockfish, then train by finding the better move yourself. Works with Chess.com, Lichess and PGN.</p>
          <div className="review-box">
            <div className="tabs" role="group" aria-label="Game source">
              {(Object.keys(SOURCES) as Source[]).map((key) => (
                <button key={key} type="button" aria-pressed={source === key} onClick={() => { setSource(key); setQuery(key === 'pgn' ? '' : settings[key]); setMessage(''); }}>
                  {SOURCES[key].name}
                </button>
              ))}
            </div>
            <form onSubmit={submit}>
              <label htmlFor="game">{SOURCES[source].label}</label>
              {source === 'pgn' ? (
                // A single-line input would strip the line breaks out of a pasted PGN.
                <textarea id="game" rows={5} value={query} placeholder={SOURCES[source].placeholder} onChange={(e) => { setQuery(e.target.value); setMessage(''); }} />
              ) : (
                <input id="game" value={query} placeholder={SOURCES[source].placeholder} onChange={(e) => { setQuery(e.target.value); setMessage(''); }} />
              )}
              <button type="submit" className="btn primary">Review games</button>
            </form>
            <div role="status" className="status">{message}</div>
          </div>
          <QuickDemo />
        </section>

        {showStreak && <Streak />}

        <section className="report">
          <figure>
            <Board position={positionAt(SAN.length)} highlight={['d1', 'd8']} coordinates={false} label="Final position of the Opera Game: checkmate" />
            <figcaption>Morphy vs Duke Karl and Count Isouard, Paris 1858</figcaption>
          </figure>
          <div className="report-text">
            <h2>Get review with Deep Explanation, novel ideas and different variations</h2>
            <p>See where the game turned, which move was best and why your choice worked or failed.</p>
            <ul className="card sample-moves">
              <li><strong>15. Bxd7+</strong><span className="chip best">Best</span></li>
              <li><strong>16. Qb8+</strong><span className="chip brilliant">Brilliant !!</span></li>
              <li><strong>17. Rd8#</strong><span className="chip mate">Checkmate</span></li>
            </ul>
            <svg viewBox="0 0 400 90" className="graph" role="img" aria-label="Sample evaluation graph">
              <path d="M0 90V48L40 45L80 50L120 36L160 40L200 28L240 33L280 20L320 24L360 10L400 4V90Z" fill="#F6E7B8" />
              <path d="M0 45H400" stroke="#A86F14" strokeDasharray="4 5" />
            </svg>
            <small>Sample report for illustration</small>
          </div>
        </section>

        <section>
          <h2>What your game review shows</h2>
          <div className="features">
            {FEATURES.map(([title, text]) => (
              <div key={title} className="card">
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="levels">
          <h2>Chess training for your level</h2>
          <div className="level-cards">
            <Link to="/chess-training-for-club-players" className="card guide-card">
              <strong>Chess training for 1600–2000 players</strong>
              <span>A weekly plan built on your own games: tactics, endgames, openings and a blunder check.</span>
            </Link>
            <Link to="/chess-training-for-advanced-players" className="card guide-card">
              <strong>Chess training for 2000–2400 players</strong>
              <span>Calculation, critical positions and engine-assisted review for players who want the next step.</span>
            </Link>
          </div>
        </section>

        <section className="faq">
          <h2>Frequently asked questions</h2>
          {FAQS.map(([q, a], i) => (
            <div key={q} className="faq-item">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{q}</span>
                <span className="sign">{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <p>{a}</p>}
            </div>
          ))}
        </section>
      </div>

      <footer>
        <div className="footer-inner">
          <div className="footer-brand">
            <strong>LineCheck.Com</strong>
            <p>Game review and training for chess players.</p>
          </div>
          <div>
            <strong>Product</strong>
            <button type="button" onClick={toReview}>Game Review</button>
            <Link to="/training">Engine Training</Link>
            <Link to="/guides">Guides</Link>
          </div>
          <div>
            <strong>Learn</strong>
            <Link to="/free-chess-game-review">Free chess game review</Link>
            <Link to="/chess-game-analysis">Chess game analysis</Link>
            <Link to="/chess-engine-training">Chess engine training</Link>
            <Link to="/chess-puzzles">Chess puzzles</Link>
            <Link to="/chess-improvement">How to improve at chess</Link>
          </div>
          <div>
            <strong>About</strong>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms</Link>
            <button type="button" onClick={() => setConsent(null)}>Cookie choices</button>
          </div>
        </div>
        <p className="legal">© 2026 LineCheck.Com. Not affiliated with Chess.com, Lichess or Stockfish. Analysis by{' '}
          <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a>, licensed under{' '}
          <a href="https://www.gnu.org/licenses/gpl-3.0.html">GPLv3</a>.{' '}
          Lichess piece set “cburnett” by{' '}
          <a href="https://en.wikipedia.org/wiki/User:Cburnett">Colin M.L. Burnett</a>, licensed under{' '}
          <a href="https://www.gnu.org/licenses/gpl-2.0.txt">GPLv2+</a>.{' '}
          <a href="https://github.com/anshul-aiX/linecheck">Source code</a>.</p>
      </footer>
    </div>
  );
}
