import type { Review } from '../lib/review';

const NOTABLE = ['Brilliant', 'Great', 'Inaccuracy', 'Mistake', 'Blunder', 'Miss'];

/** White's chances over the whole game. Click to jump to a move. */
export default function EvalGraph({ review, ply, onSelect }: { review: Review; ply: number; onSelect: (ply: number) => void }) {
  const last = review.positions.length - 1;
  const x = (i: number) => (i / last) * 100;
  // Kept a little inside the edges so the dots are not cut off.
  const y = (i: number) => 5 + (1 - review.positions[i].share) * 90;
  const area = `M0 100 ${review.positions.map((_, i) => `L${x(i)} ${y(i)}`).join(' ')} L100 100 Z`;

  return (
    <div
      className="eval-graph"
      role="img"
      aria-label="Evaluation graph of the game"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onSelect(Math.round(((e.clientX - box.left) / box.width) * last));
      }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={area} fill="#fffdf6" />
        <path d="M0 50H100" stroke="#a86f14" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" fill="none" />
        <path d={`M${x(ply)} 0V100`} stroke="#e5b93c" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
      </svg>
      {review.moves.map((move, i) =>
        NOTABLE.includes(move.grade) ? (
          <span key={i} className={`dot badge ${move.grade.toLowerCase()}`} style={{ left: `${x(i + 1)}%`, top: `${y(i + 1)}%` }} />
        ) : null,
      )}
    </div>
  );
}
