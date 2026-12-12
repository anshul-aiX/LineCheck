import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Logo from './Logo';
import ProfileMenu from './ProfileMenu';
import { useAuth } from '../lib/auth';
import { startUsageTracking } from '../lib/usage';
import { useConsent } from '../lib/consent';
import { startAnalytics } from '../lib/analytics';

const GearIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5h0a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
  </svg>
);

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
  const consent = useConsent();
  useEffect(() => { if (consent === 'all') startAnalytics(); }, [consent]);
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
          <Link to="/settings" className={`gear${current === 'settings' ? ' active' : ''}`} aria-label="Settings" title="Settings"><GearIcon /></Link>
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
        </nav>
        <div className="sidebar-foot">
          {!user && <Link to="/login" className="signin">Sign in / Login</Link>}
          <Link to="/settings" className={`gear${current === 'settings' ? ' active' : ''}`} aria-label="Settings" title="Settings"><GearIcon /></Link>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
