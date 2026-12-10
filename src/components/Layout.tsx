import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Logo from './Logo';
import { useAuth } from '../lib/auth';

export default function Layout() {
  const { user } = useAuth();
  // The menu stays open or closed when you move between pages.
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('linecheck.menu') === 'closed'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('linecheck.menu', collapsed ? 'closed' : 'open'); } catch { /* not saved */ }
  }, [collapsed]);
  const { pathname } = useLocation();
  const current = pathname === '/' ? 'home' : pathname === '/settings' ? 'settings' : pathname === '/games' ? 'games' : /^\/(training|analysis)/.test(pathname) ? 'training' : '';
  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}`}>
      {collapsed && (
        <button type="button" className="menu-open" aria-label="Show menu" title="Show menu" onClick={() => setCollapsed(false)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      )}
      <aside className="sidebar" hidden={collapsed}>
        <div className="sidebar-top">
          <Logo />
          <button type="button" className="menu-close" aria-label="Hide menu" title="Hide menu" onClick={() => setCollapsed(true)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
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
