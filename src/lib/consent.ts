import { useEffect, useState } from 'react';

export type Consent = 'all' | 'essential' | null;
const KEY = 'linecheck.consent';

export function getConsent(): Consent {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'all' || value === 'essential' ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(value: Consent) {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
  window.dispatchEvent(new Event('linecheck:consent'));
}

/** The visitor's cookie choice. Ads and analytics may only load when this is 'all'. */
export function useConsent(): Consent {
  const [value, setValue] = useState(getConsent);
  useEffect(() => {
    const update = () => setValue(getConsent());
    window.addEventListener('linecheck:consent', update);
    return () => window.removeEventListener('linecheck:consent', update);
  }, []);
  return value;
}
