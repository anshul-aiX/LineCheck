import { useState } from 'react';
import { useSeo } from '../lib/seo';
import { Link } from 'react-router-dom';
import GameList from '../components/GameList';
import { loadedLine, removeGame, savedGames } from '../lib/games';

export default function Saved() {
  useSeo({ title: 'Saved games | LineCheck.Com', path: '/', noindex: true });
  const [games, setGames] = useState(savedGames);
  return (
    <div className="saved">
      <h1>Saved Games</h1>
      <div className="card saved-list" role="region" aria-label="Saved games list">
        {games.length ? (
          <GameList
            games={games}
            action={() => ({ label: 'Remove' })}
            onAction={(g) => {
              removeGame(g.id);
              setGames(savedGames());
            }}
          />
        ) : (
          <p className="hint">
            No saved games yet. Save one from <Link to="/games">Your Games</Link>.
          </p>
        )}
      </div>
      {loadedLine().moves.length ? (
        <Link to="/training/overview" className="btn gold">Engine Training</Link>
      ) : (
        <>
          <button type="button" className="btn gold" disabled>Engine Training</button>
          <small className="note">Press Analyze on a game to load it first.</small>
        </>
      )}
    </div>
  );
}
