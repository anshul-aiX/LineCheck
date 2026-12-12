import { useEffect, useMemo, useState } from 'react';
import { loadedLine } from './games';
import { reviewGame, type Review } from './review';
import { useSettings } from './settings';
import { getCachedReview, putCachedReview } from './reviewCache';

// Finished reviews, so moving between pages does not run the engine again.
const done = new Map<string, Review>();

/** The loaded game and its Stockfish review (run once, then remembered). */
export function useReview() {
  const { settings } = useSettings();
  const game = useMemo(loadedLine, []);
  const { rootFen, moves } = game;
  const hasGame = moves.length > 0;
  const key = `${rootFen}|${moves.join()}|${settings.strength}`;

  const [review, setReview] = useState<Review | undefined>(() => done.get(key));
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!hasGame || done.has(key)) return;
    const abort = new AbortController();
    setError('');
    setProgress(0);
    // A review done before on this device opens straight away.
    getCachedReview(key)
      .then((cached) => {
        if (abort.signal.aborted) return undefined;
        if (cached) {
          done.set(key, cached);
          setReview(cached);
          return undefined;
        }
        return reviewGame(rootFen, moves, settings.strength, (n) => setProgress(n), abort.signal).then((result) => {
          done.set(key, result);
          setReview(result);
          putCachedReview(key, result);
        });
      })
      .catch((e: Error) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
    // `key` stands for the game and strength.
  }, [key, attempt]);

  return {
    ...game,
    hasGame,
    review,
    progress,
    error,
    loading: hasGame && !review && !error,
    retry: () => setAttempt((n) => n + 1),
  };
}
