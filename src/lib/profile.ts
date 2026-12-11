import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './auth';
import { supabase } from './supabase';

/** The only thing asked about a person: how much they want to play like an engine, 1 to 10. */
export interface Profile {
  engine_love: number | null;
}

/** The signed-in person's answer, and a way to change it. */
export function useProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return setProfile(null);
    const { data, error } = await supabase.from('profiles').select('engine_love').eq('user_id', user.id).maybeSingle();
    // No table yet (accounts.sql not run): the page still works, saving may fail.
    setMissing(!!error);
    setProfile((data as Profile | null) ?? { engine_love: null });
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const save = async (next: Profile): Promise<string | undefined> => {
    if (!user) return 'Sign in first.';
    const { error } = await supabase.from('profiles').upsert({ user_id: user.id, ...next, updated_at: new Date().toISOString() });
    if (error) return error.message;
    setProfile(next);
    return undefined;
  };

  return { profile, save, missing, reload: load };
}
