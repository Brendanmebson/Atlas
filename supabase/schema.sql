-- Run this once in the Supabase SQL editor for your project.

-- Tracker entries, one row per user, synced across devices.
create table if not exists public.tracker_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  entries jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.tracker_state enable row level security;

create policy "Users read their own tracker entries"
  on public.tracker_state for select
  using (auth.uid() = user_id);

create policy "Users write their own tracker entries"
  on public.tracker_state for insert
  with check (auth.uid() = user_id);

create policy "Users update their own tracker entries"
  on public.tracker_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Pro access, one row per user. Only the server writes this table (it uses the service role key),
-- so users can read their own row but cannot grant themselves access.
create table if not exists public.pro_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reference text not null unique,
  expires_at timestamptz not null
);

alter table public.pro_access enable row level security;

create policy "Users read their own Pro access"
  on public.pro_access for select
  using (auth.uid() = user_id);
