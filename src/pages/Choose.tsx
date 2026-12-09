import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const OPTIONS = [
  { to: '/training/saved', icon: 'bookmark', name: 'Saved Games', text: 'Train on a game you have saved.' },
  { to: '/analysis', icon: 'board', name: 'Analysis Board', text: 'Set up a position and study it.' },
] as const;

export default function Choose() {
  return (
    <div className="choose">
      <h1>Engine Training</h1>
      <div className="options">
        {OPTIONS.map((o) => (
          <Link key={o.to} to={o.to} className="card option">
            <span className="option-icon"><Icon name={o.icon} size={40} /></span>
            <h2>{o.name}</h2>
            <span>{o.text}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
