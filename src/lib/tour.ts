import { useEffect, useState } from 'react';

// The guided tour started from the home page. It lives for this tab only.
const KEY = 'linecheck.tour';
const EVENT = 'linecheck:tour';

export const tourOn = () => {
  try { return sessionStorage.getItem(KEY) === 'on'; } catch { return false; }
};
export function setTour(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, 'on');
    else sessionStorage.removeItem(KEY);
  } catch {
    // Not saved: the tour just does not continue on the next page.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useTour(): boolean {
  const [on, setOn] = useState(tourOn);
  useEffect(() => {
    const change = () => setOn(tourOn());
    window.addEventListener(EVENT, change);
    return () => window.removeEventListener(EVENT, change);
  }, []);
  return on;
}
