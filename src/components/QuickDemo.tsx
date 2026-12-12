import { useNavigate } from 'react-router-dom';
import { openGame, recordFromPgn } from '../lib/games';
import { SAN } from '../lib/operaGame';
import { setTour } from '../lib/tour';
import { useAuth } from '../lib/auth';
import { hasUsedSite } from '../lib/used';

/** The Opera Game (Morphy vs Duke Karl and Count Isouard, Paris 1858) as a PGN. */
const operaPgn = () => {
  const moves = SAN.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ');
  return `[Event "Paris"]\n[Site "Paris FRA"]\n[Date "1858.??.??"]\n[White "Paul Morphy"]\n[Black "Duke Karl / Count Isouard"]\n[Result "1-0"]\n\n${moves} 1-0`;
};

/** One click loads a famous sample game into the review, so a new visitor sees the tool at work straight away. */
export default function QuickDemo() {
  const navigate = useNavigate();
  const { user } = useAuth();
  if (user || hasUsedSite()) return null;
  const start = () => {
    openGame(recordFromPgn(operaPgn()));
    setTour(true);
    navigate('/training/overview');
  };
  return (
    <div className="demo-open">
      <button type="button" className="btn soft" onClick={start}>Or try a sample game: Morphy’s Opera Game</button>
    </div>
  );
}
