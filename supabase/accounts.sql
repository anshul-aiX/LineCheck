-- LineCheck accounts: the one question asked at signup ("how much do you want to play like an engine?, 1 to 10")
-- and synced puzzles. Run this AFTER setup.sql: paste it into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run more than once, and also if you ran an earlier version of this file.

create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  engine_love smallint check (engine_love between 1 and 10),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- If an earlier version made this table, those extra columns are no longer used.
alter table public.profiles add column if not exists engine_love smallint check (engine_love between 1 and 10);
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;
drop policy if exists "read own profile"   on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read own profile"   on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.profiles to authenticated;

-- Save the answer automatically when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into public.profiles (user_id, engine_love)
    values (new.id, nullif(new.raw_user_meta_data ->> 'engine_love', '')::smallint)
    on conflict (user_id) do nothing;
  exception when others then
    -- Never block a sign up because of this answer.
    null;
  end;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Older versions of this file made these. Nothing uses them now.
drop function if exists public.email_for_username(text);
drop function if exists public.username_available(text);

-- Puzzles and time on the site follow the person to other devices.
alter table public.user_data add column if not exists puzzles jsonb not null default '[]'::jsonb;
alter table public.user_data add column if not exists usage jsonb not null default '{}'::jsonb;
