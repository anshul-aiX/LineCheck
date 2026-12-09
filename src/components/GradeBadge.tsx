import Icon from './Icon';
import type { Grade } from '../lib/review';

const SYMBOL: Record<Grade, string> = {
  Brilliant: '!!', Great: '!', Good: '✓', Best: '★', Book: '',
  Inaccuracy: '?!', Mistake: '?', Blunder: '??', Miss: '✕',
};

export default function GradeBadge({ grade, small }: { grade: Grade; small?: boolean }) {
  return (
    <span className={`badge ${grade.toLowerCase()}${small ? ' small' : ''}`} title={grade} aria-label={grade} role="img">
      {SYMBOL[grade] || <Icon name="book" size={small ? 11 : 15} />}
    </span>
  );
}
