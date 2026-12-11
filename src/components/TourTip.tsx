import { setTour, useTour } from '../lib/tour';

/** One short instruction during the guided tour. Shows nothing when the tour is off. */
export default function TourTip({ step, of = 5, title, children, last }: { step: number; of?: number; title: string; children: string; last?: boolean }) {
  if (!useTour()) return null;
  return (
    <aside className="tour-tip" role="status" aria-live="polite">
      <small>Quick tour · Step {step} of {of}</small>
      <strong>{title}</strong>
      <p>{children}</p>
      <button type="button" className="text-btn" onClick={() => setTour(false)}>{last ? 'Finish the tour' : 'Skip the tour'}</button>
    </aside>
  );
}
