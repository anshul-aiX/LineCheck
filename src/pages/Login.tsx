import { useEffect, useState, type FormEvent } from 'react';
import { useSeo } from '../lib/seo';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

// Browsers cannot return from Google or an email link to a file on your computer.
const LOCAL_FILE = window.location.protocol === 'file:';
const back = () => (LOCAL_FILE ? undefined : window.location.origin + '/login');

export default function Login() {
  useSeo({ title: 'Sign in | LineCheck.Com', path: '/', noindex: true });
  const { user, recovering } = useAuth();
  const navigate = useNavigate();
  const [signup, setSignup] = useState(false);
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [engineLove, setEngineLove] = useState(5);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Signed in (and not choosing a new password): nothing to do here.
  useEffect(() => {
    if (user && !recovering) navigate('/', { replace: true });
  }, [user, recovering]);

  const run = async (work: () => Promise<string | void>) => {
    setBusy(true);
    setMessage('');
    try {
      const result = await work();
      if (result) setMessage(result);
    } catch {
      setMessage('Could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (recovering) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) return error.message;
        navigate('/', { replace: true });
        return;
      }
      if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: back(), data: { engine_love: engineLove } },
        });
        if (error) return error.message;
        // An address that already has an account comes back without any identities.
        if (data.user && data.user.identities?.length === 0) return 'That email already has an account. Try signing in.';
        return data.session ? undefined : 'Check your email and open the link we sent to finish creating your account.';
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? (error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message) : undefined;
    });
  };

  const google = () =>
    run(async () => {
      if (LOCAL_FILE) return 'Google sign in works on the live website. For now, use email.';
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back() } });
      return error?.message;
    });

  const forgot = () =>
    run(async () => {
      if (!email) return 'Type your email above first.';
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: back() });
      return error ? error.message : 'We sent a password reset link to your email.';
    });

  return (
    <div className="login">
      <div className="login-side">
        <Logo />
        <div>
          <h2>Check every line. Find the move you missed.</h2>
          <p>Sign in to save your reviews and track your progress.</p>
        </div>
        <div className="checker" aria-hidden="true" />
      </div>

      <main className="login-main">
        <div className="login-form">
          <div>
            <h1>{recovering ? 'Choose a new password' : signup ? 'Create your account' : 'Welcome back'}</h1>
            <p>{recovering ? 'Then you are signed in.' : signup ? 'It takes less than a minute.' : 'Sign in to continue to LineCheck.'}</p>
          </div>
          {!recovering && (
            <>
              <button type="button" className="btn provider" disabled={busy} onClick={google}>Continue with Google</button>
              <div className="divider">or use email</div>
            </>
          )}
          <form onSubmit={submit}>
            {!recovering && (
              <>
                <label htmlFor="email">Email (Gmail or any other)</label>
                <input id="email" type="email" required autoComplete="email" placeholder="you@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                {signup && (
                  <>
                    <label htmlFor="love">How much do you want to play like an engine? <b>{engineLove}</b> / 10</label>
                    <input id="love" type="range" min={1} max={10} value={engineLove} onChange={(e) => setEngineLove(Number(e.target.value))} />
                    <small className="field-note">1 means hardly at all, 10 means as much as you can.</small>
                  </>
                )}
              </>
            )}
            <div className="label-row">
              <label htmlFor="password">{recovering ? 'New password' : 'Password'}</label>
              {!signup && !recovering && (
                <button type="button" className="text-btn" disabled={busy} onClick={forgot}>Forgot password?</button>
              )}
            </div>
            <div className="input-row">
              <input
                id="password"
                type={show ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete={signup || recovering ? 'new-password' : 'current-password'}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="btn soft" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            <button type="submit" className="btn primary" disabled={busy}>
              {recovering ? 'Save new password' : signup ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <div role="status" className="status">{message}</div>
          {!recovering && (
            <p className="switch">
              {signup ? 'Already have an account?' : 'New to LineCheck?'}{' '}
              <button type="button" className="text-btn" onClick={() => { setSignup(!signup); setMessage(''); }}>
                {signup ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          )}
          <p className="agree">
            By continuing you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.
          </p>
          <Link to="/" className="back">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
