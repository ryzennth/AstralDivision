-- supabase_friends_migration.sql
-- Migrasi Sistem Pertemanan (Friend List & Friend Request) untuk Astral Division
-- Jalankan SQL ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_username text not null,
  addressee_username text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  constraint friendships_no_self_request check (lower(requester_username) <> lower(addressee_username)),
  constraint friendships_pair_unique unique (requester_username, addressee_username)
);

-- Cegah duplikat lintas arah maupun perbedaan huruf besar/kecil (A->B dan B->A)
create unique index if not exists friendships_symmetrical_pair_idx
  on public.friendships (
    least(lower(requester_username), lower(addressee_username)),
    greatest(lower(requester_username), lower(addressee_username))
  );

create index if not exists friendships_requester_idx
  on public.friendships (requester_username, status);

create index if not exists friendships_addressee_idx
  on public.friendships (addressee_username, status);

-- Pastikan akses anon/authenticated aktif sesuai konfigurasi client Supabase
grant select, insert, update, delete on table public.friendships to anon, authenticated;
alter table public.friendships disable row level security;

-- Aktifkan Supabase Realtime untuk tabel friendships (aman dijalankan ulang)
do $$
begin
  alter publication supabase_realtime add table public.friendships;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
