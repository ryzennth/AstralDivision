-- supabase_chat_migration.sql
-- Migrasi Sistem Friend Direct Chat (1-on-1) untuk Astral Division
-- Jalankan SQL ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.friend_messages (
  id uuid primary key default gen_random_uuid(),
  sender_username text not null,
  receiver_username text not null,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists friend_messages_pair_time_idx
  on public.friend_messages (sender_username, receiver_username, created_at);

create index if not exists friend_messages_unread_idx
  on public.friend_messages (receiver_username, is_read);

-- Aktifkan RLS dengan Policy terbuka untuk role anon & authenticated
alter table public.friend_messages enable row level security;

drop policy if exists "friend_messages_open_policy" on public.friend_messages;
create policy "friend_messages_open_policy"
  on public.friend_messages
  for all
  to anon, authenticated
  using (true)
  with check (true);

grant select, insert, update, delete on table public.friend_messages to anon, authenticated;

-- Aktifkan publikasi Supabase Realtime untuk tabel friend_messages
do $$
begin
  alter publication supabase_realtime add table public.friend_messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
