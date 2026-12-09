-- LineCheck: one row per person holding their settings, saved games and training days.
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.

create table if not exists public.user_data (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  settings      jsonb       not null default '{}'::jsonb,
  saved_games   jsonb       not null default '[]'::jsonb,
  training_days jsonb       not null default '[]'::jsonb,
  updated_at    timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- Each signed-in person can only see and change their own row.
drop policy if exists "read own data"   on public.user_data;
drop policy if exists "insert own data" on public.user_data;
drop policy if exists "update own data" on public.user_data;
drop policy if exists "delete own data" on public.user_data;

create policy "read own data"   on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own data" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own data" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own data" on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_data to authenticated;
