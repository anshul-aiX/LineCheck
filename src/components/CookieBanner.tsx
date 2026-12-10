import { Link } from 'react-router-dom';
import { setConsent, useConsent } from '../lib/consent';

export default function CookieBanner() {
  const consent = useConsent();
  if (consent) return null;
  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie choices">
      <p>
        We use essential storage to keep you signed in and remember your settings. With your permission we may also use
        cookies for advertising and to understand how the site is used. See our <Link to="/privacy">Privacy Policy</Link>.
      </p>
      <div>
        <button type="button" className="btn soft" onClick={() => setConsent('essential')}>Essential only</button>
        <button type="button" className="btn primary" onClick={() => setConsent('all')}>Accept all</button>
      </div>
    </div>
  );
}
