const KEY = 'linecheck.used';

/** Remembers that this browser has opened a game, so first-visit helpers can disappear. */
export const markUsed = () => {
  try { localStorage.setItem(KEY, '1'); } catch { /* not saved */ }
};
export const hasUsedSite = () => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};
