// Training days are kept in this browser, and copied to the account when signed in.
import { notifyChange } from './sync';
const KEY = 'linecheck.days';

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

export function trainingDays(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

export function setTrainingDays(days: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...days]));
  } catch {
    // Storage blocked: the streak cannot be saved.
  }
}

export function recordToday() {
  const days = trainingDays();
  const today = dayKey(new Date());
  if (days.has(today)) return;
  days.add(today);
  setTrainingDays(days);
  notifyChange();
}

/** Consecutive days up to today. A streak stays alive until today is over. */
export function currentStreak(days: Set<string>, today = new Date()): number {
  let day = days.has(dayKey(today)) ? today : shift(today, -1);
  let count = 0;
  while (days.has(dayKey(day))) {
    count++;
    day = shift(day, -1);
  }
  return count;
}

export function bestStreak(days: Set<string>): number {
  let best = 0;
  let run = 0;
  let previous = '';
  for (const key of [...days].sort()) {
    const [y, m, d] = key.split('-').map(Number);
    run = previous === dayKey(shift(new Date(y, m - 1, d), -1)) ? run + 1 : 1;
    best = Math.max(best, run);
    previous = key;
  }
  return best;
}
