import { TRIES } from '../lib/training';

/** Five small circles; one breaks for every wrong move. */
export default function Tries({ wrong }: { wrong: number }) {
  return (
    <div className="tries" role="img" aria-label={`${Math.max(TRIES - wrong, 0)} of ${TRIES} tries left`}>
      {Array.from({ length: TRIES }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={i < wrong ? 'broken' : ''} aria-hidden="true">
          {i < wrong ? (
            <>
              <path d="M8.5 2.2A8 8 0 0 0 7 17.4L9.5 13 7 10l3-3z" />
              <path d="M12 2.5A8 8 0 0 1 10.5 18L12 13.5 9.8 10.5 13 7.2z" />
            </>
          ) : (
            <circle cx="10" cy="10" r="8" />
          )}
        </svg>
      ))}
    </div>
  );
}
