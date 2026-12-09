import { createClient } from '@supabase/supabase-js';

// Both values are public by design: the database rules (see supabase/setup.sql)
// decide what each person can read. Never put the secret key in the website.
export const supabase = createClient(
  'https://iahuvsqldshiaizeopww.supabase.co',
  'sb_publishable_FonvU3QB-bz3mn2ztl98ZQ_N3Zp88Mj',
);
