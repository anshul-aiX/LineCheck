export default function Reviewing({ progress, total }: { progress: number; total: number }) {
  return (
    <div className="reviewing" role="status">
      <span className="spinner" aria-hidden="true" />
      <strong>Reviewing the game…</strong>
      <progress value={progress} max={total} aria-label="Review progress" />
      <small>Move {progress} of {total} ({Math.round((progress / Math.max(total, 1)) * 100)}%)</small>
    </div>
  );
}
