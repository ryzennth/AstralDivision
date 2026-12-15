-- 001_init_players.sql
-- Tabel pemain untuk Astral Division: Chaos Card Duel

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null,
  wins integer not null default 0,
  losses integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_players_username on public.players (username);

alter table public.players enable row level security;

drop policy if exists "Allow public read players" on public.players;
create policy "Allow public read players"
  on public.players
  for select
  to public
  using (true);

drop policy if exists "Allow public insert players" on public.players;
create policy "Allow public insert players"
  on public.players
  for insert
  to public
  with check (true);

drop policy if exists "Allow public update players" on public.players;
create policy "Allow public update players"
  on public.players
  for update
  to public
  using (true)
  with check (true);
