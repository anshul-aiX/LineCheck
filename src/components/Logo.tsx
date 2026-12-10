import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="logo">
      <svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true" className="logo-mark">
        <rect width="34" height="34" rx="9" />
        <path d="M9 18l6 6 11-13" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>
        LineCheck<b>.Com</b>
      </span>
    </Link>
  );
}
