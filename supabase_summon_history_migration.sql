-- supabase_summon_history_migration.sql
-- Migrasi Tabel Riwayat Gacha / Summon (1x & 10x Pull) untuk Astral Division
-- Jalankan SQL ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.summon_history (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  banner_name text not null,
  character_id text,
  character_name text not null,
  rarity text not null,
  pity_count integer not null default 0,
  ticket_type text not null default 'f2p',
  is_new boolean not null default false,
  is_duplicate boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists summon_history_user_time_idx
  on public.summon_history (username, created_at desc);

-- Aktifkan RLS dengan Policy terbuka untuk role anon & authenticated
alter table public.summon_history enable row level security;

drop policy if exists "summon_history_open_policy" on public.summon_history;
create policy "summon_history_open_policy"
  on public.summon_history
  for all
  to anon, authenticated
  using (true)
  with check (true);

grant select, insert, update, delete on table public.summon_history to anon, authenticated;
