import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Logo from './Logo';
import ProfileMenu from './ProfileMenu';
import { useAuth } from '../lib/auth';
import { startUsageTracking } from '../lib/usage';

const PHONE = '(max-width: 900px)';
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE);
    const change = () => setPhone(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return phone;
}

export default function Layout() {
  const { user } = useAuth();
  // The menu stays open or closed when you move between pages.
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('linecheck.menu') === 'closed'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('linecheck.menu', collapsed ? 'closed' : 'open'); } catch { /* not saved */ }
  }, [collapsed]);
  useEffect(startUsageTracking, []);
  const phone = usePhone();
  const [menuOpen, setMenuOpen] = useState(false);
  const [trainOpen, setTrainOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  const current = pathname === '/' ? 'home' : pathname === '/settings' ? 'settings' : pathname === '/games' ? 'games' : pathname === '/report' ? 'report' : pathname === '/puzzles' ? 'puzzles' : /^\/(training|analysis)/.test(pathname) ? 'training' : '';
  return (
    <div className={`shell${collapsed && !phone ? ' collapsed' : ''}`}>
      <header className="mobile-bar">
        <Logo />
        <div className="mobile-actions">
          <ProfileMenu />
          <button type="button" className="mobile-burger" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{menuOpen ? <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}</svg>
          </button>
        </div>
        {menuOpen && (
          <nav className="mobile-menu" aria-label="Main">
            <Link to="/" className={current === 'home' ? 'active' : ''}>Home</Link>
            <div className={`mobile-group${current === 'training' ? ' active' : ''}`}>
              <Link to="/training">Engine Training</Link>
              <button type="button" aria-label="Show training options" aria-expanded={trainOpen} onClick={() => setTrainOpen(!trainOpen)}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{ transform: trainOpen ? 'rotate(180deg)' : undefined }}><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            {trainOpen && (
              <div className="mobile-sub">
                <Link to="/training/saved">Saved games</Link>
                <Link to="/analysis">Analysis Board</Link>
              </div>
            )}
            <Link to="/games" className={current === 'games' ? 'active' : ''}>Your Games</Link>
            <Link to="/puzzles" className={current === 'puzzles' ? 'active' : ''}>Puzzles</Link>
          <Link to="/report" className={current === 'report' ? 'active' : ''}>Weekly Report</Link>
            <Link to="/settings" className={current === 'settings' ? 'active' : ''}>Settings</Link>
          </nav>
        )}
      </header>
      {collapsed && !phone && (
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
          <Link to="/puzzles" className={current === 'puzzles' ? 'active' : ''}>Puzzles</Link>
          <Link to="/report" className={current === 'report' ? 'active' : ''}>Weekly Report</Link>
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
