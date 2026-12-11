import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { savedGames, setSavedGames, type GameRecord } from './games';
import { useSettings, type Settings } from './settings';
import { setTrainingDays, trainingDays } from './streak';
import { addPuzzles, loadPuzzles, type Puzzle } from './puzzles';
import { mergeUsage, usageByDay } from './usage';
import { supabase } from './supabase';

interface Value {
  user: User | null;
  /** Still finding out whether someone is signed in. */
  loading: boolean;
  /** Arrived from a password-reset email and must choose a new password. */
  recovering: boolean;
  /** 'saving', 'saved', or an error message about syncing the account. */
  sync: string;
  signOut: () => Promise<void>;
}

const Context = createContext<Value>({ user: null, loading: false, recovering: false, sync: '', signOut: async () => {} });
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { settings, update } = useSettings();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [sync, setSync] = useState('');
  const ready = useRef(false); // true once this account's data has been pulled
  const timer = useRef(0);
  const current = useRef<User | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      // Updating state inside this callback must not call Supabase again directly.
      setUser((old) => (old?.id === session?.user?.id ? old : session?.user ?? null));
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const read = () => ({
    settings: JSON.parse(localStorage.getItem('linecheck.settings') ?? '{}') as Partial<Settings>,
    saved_games: savedGames(),
    training_days: [...trainingDays()],
  });

  const push = async (who: User) => {
    setSync('saving');
    const base = { user_id: who.id, ...read(), updated_at: new Date().toISOString() };
    let { error } = await supabase.from('user_data').upsert({ ...base, puzzles: loadPuzzles(), usage: usageByDay() });
    // The puzzles and usage columns come from accounts.sql. Until it is run, save everything else.
    if (error && /puzzles|usage/.test(error.message)) ({ error } = await supabase.from('user_data').upsert(base));
    setSync(error ? `Could not save to your account: ${error.message}` : 'saved');
  };

  // Signing in: bring the account's data here and merge it with this device's.
  useEffect(() => {
    current.current = user;
    ready.current = false;
    if (!user) return setSync('');
    let cancelled = false;
    (async () => {
      setSync('saving');
      const { data, error } = await supabase.from('user_data').select('*').eq('user_id', user.id).maybeSingle();
      if (cancelled) return;
      if (error) return setSync(`Could not load your account: ${error.message}`);
      if (data) {
        const remote: GameRecord[] = Array.isArray(data.saved_games) ? data.saved_games : [];
        const mine = savedGames();
        setSavedGames([...mine, ...remote.filter((g) => !mine.some((m) => m.id === g.id))]);
        const days = trainingDays();
        (Array.isArray(data.training_days) ? data.training_days : []).forEach((d: unknown) => typeof d === 'string' && days.add(d));
        setTrainingDays(days);
        if (Array.isArray(data.puzzles)) addPuzzles(data.puzzles as Puzzle[]);
        if (data.usage && typeof data.usage === 'object') mergeUsage(data.usage as Record<string, number>);
        if (data.settings && Object.keys(data.settings).length) update(data.settings as Partial<Settings>);
      }
      ready.current = true;
      await push(user);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Afterwards: save a moment after every change.
  useEffect(() => {
    const changed = () => {
      if (!current.current || !ready.current) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => current.current && push(current.current), 1200);
    };
    window.addEventListener('linecheck:changed', changed);
    return () => {
      window.removeEventListener('linecheck:changed', changed);
      window.clearTimeout(timer.current);
    };
  }, []);

  // Settings changes come through React rather than storage.
  useEffect(() => {
    window.dispatchEvent(new Event('linecheck:changed'));
  }, [settings]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setRecovering(false);
  };

  return <Context.Provider value={{ user, loading, recovering, sync, signOut }}>{children}</Context.Provider>;
}
