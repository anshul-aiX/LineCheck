export type Cheer = { kind: 'solved' | 'retry' | 'brilliant' | 'great'; id: number };

const COLOURS = ['#e5b93c', '#7fb069', '#e4572e', '#3f8efc', '#c77dff', '#2ec4b6'];

/** A short animation over the board. Each kind looks different: confetti, a star burst, sparkles, a ripple. */
export default function Celebrate({ cheer }: { cheer: Cheer }) {
  const n = cheer.kind === 'solved' ? 28 : cheer.kind === 'brilliant' ? 18 : cheer.kind === 'retry' ? 10 : 0;
  return (
    <div className={`celebrate celebrate-${cheer.kind}`} key={`${cheer.kind}${cheer.id}`} aria-hidden="true">
      {(cheer.kind === 'great' || cheer.kind === 'brilliant') && <i className="ring" />}
      {cheer.kind === 'great' && <i className="ring ring2" />}
      {Array.from({ length: n }, (_, i) => {
        const angle = (i / n) * 360 + (cheer.kind === 'solved' ? (i % 3) * 7 : 0);
        const far = 34 + ((i * 17) % 22);
        return (
          <i
            key={i}
            className="bit"
            style={{
              ['--a' as string]: `${angle}deg`,
              ['--d' as string]: `${far}%`,
              ['--c' as string]: COLOURS[i % COLOURS.length],
              ['--s' as string]: `${6 + ((i * 5) % 8)}px`,
              animationDelay: `${(i % 5) * 25}ms`,
            }}
          />
        );
      })}
      <b className="cheer-word">{cheer.kind === 'solved' ? 'Correct!' : cheer.kind === 'retry' ? 'Solved!' : cheer.kind === 'brilliant' ? 'Brilliant!' : 'Great move!'}</b>
    </div>
  );
}
