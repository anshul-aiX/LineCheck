import { dayKey } from './streak';

// Seconds spent on the site per day, counted only while the page is visible and being used.
const KEY = 'linecheck.usage';

export function usageByDay(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return saved && typeof saved === 'object' ? (saved as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/** Adds days from the account, keeping the larger time for a day both have. */
export function mergeUsage(remote: Record<string, number>) {
  const all = usageByDay();
  for (const [day, seconds] of Object.entries(remote)) {
    if (typeof seconds === 'number') all[day] = Math.max(all[day] ?? 0, seconds);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage blocked.
  }
}

const TICK = 5;
const IDLE_AFTER = 60_000;

/** Starts counting. Returns a function that stops it. */
export function startUsageTracking(): () => void {
  let lastActive = Date.now();
  const touch = () => { lastActive = Date.now(); };
  const events = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'] as const;
  events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
  const timer = window.setInterval(() => {
    if (document.visibilityState !== 'visible' || Date.now() - lastActive > IDLE_AFTER) return;
    const all = usageByDay();
    const today = dayKey(new Date());
    all[today] = (all[today] ?? 0) + TICK;
    // Keep about a quarter of a year.
    const keep = Object.keys(all).sort().slice(-90);
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep.map((k) => [k, all[k]]))));
    } catch {
      // Storage blocked: time is not saved.
    }
  }, TICK * 1000);
  return () => {
    events.forEach((e) => window.removeEventListener(e, touch));
    window.clearInterval(timer);
  };
}
