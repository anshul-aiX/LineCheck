// Analytics load only after the visitor chooses "Accept all" in the cookie banner.
const CLARITY = 'zruvj610if';
const GTM = 'GTM-5K9VC4Q6';

let started = false;

export function startAnalytics() {
  if (started || typeof document === 'undefined') return;
  started = true;
  type Loose = Record<string, unknown> & { clarity?: { (...args: unknown[]): void; q?: unknown[] }; dataLayer?: unknown[] };
  const w = window as unknown as Loose;
  w.clarity = w.clarity || function (...args: unknown[]) { (w.clarity!.q = w.clarity!.q || []).push(args); };
  const clarity = document.createElement('script');
  clarity.async = true;
  clarity.src = `https://www.clarity.ms/tag/${CLARITY}`;
  document.head.appendChild(clarity);

  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtm.js?id=${GTM}`;
  document.head.appendChild(tag);
}
