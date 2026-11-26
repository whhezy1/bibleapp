-- Run this once in the Supabase SQL editor.
create table if not exists public.selah_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.selah_state enable row level security;

create policy "Users read own Selah state"
  on public.selah_state for select
  using (auth.uid() = user_id);

create policy "Users insert own Selah state"
  on public.selah_state for insert
  with check (auth.uid() = user_id);

create policy "Users update own Selah state"
  on public.selah_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
