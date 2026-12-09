import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { useAuth } from '../lib/auth';

export default function ProfileMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="profile-menu" ref={ref}>
      <button type="button" className="profile" aria-label="Profile" aria-expanded={open} onClick={() => setOpen(!open)}>
        {user?.email ? <b aria-hidden="true">{user.email[0].toUpperCase()}</b> : <Icon name="user" size={24} />}
      </button>
      {open && (
        <div className="card dropdown">
          {user ? (
            <>
              <span className="who">{user.email}</span>
              <Link to="/settings" onClick={() => setOpen(false)}>Settings</Link>
              <button type="button" onClick={() => { setOpen(false); signOut(); }}>Sign out</button>
            </>
          ) : (
            <Link to="/login">Sign in / Login</Link>
          )}
        </div>
      )}
    </div>
  );
}
