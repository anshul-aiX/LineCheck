import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="logo">
      <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'%3E%3Crect width='34' height='34' rx='9' fill='%23EBC76B'/%3E%3Cpath d='M9 18l6 6 11-13' fill='none' stroke='%232E1D12' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" width="34" height="34" alt="" />
      <span>
        LineCheck<b>.Com</b>
      </span>
    </Link>
  );
}
