import { Link, Outlet, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../lib/auth';

export default function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const current = pathname === '/' ? 'home' : pathname === '/settings' ? 'settings' : pathname === '/games' ? 'games' : /^\/(training|analysis)/.test(pathname) ? 'training' : '';
  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Main">
          <Link to="/" className={current === 'home' ? 'active' : ''}>Home</Link>
          <Link to="/games" className={current === 'games' ? 'active' : ''}>Your Games</Link>
          <Link to="/training" className={current === 'training' ? 'active' : ''}>Engine Training</Link>
          <Link to="/settings" className={current === 'settings' ? 'active' : ''}>Settings</Link>
        </nav>
        {!user && <Link to="/login" className="signin">Sign in / Login</Link>}
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
