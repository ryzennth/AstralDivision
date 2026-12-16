-- supabase_v1_2_migration.sql
-- Migrasi Patch v1.2: Event Kolaborasi "Exorcist x Sorcerer"
-- Jalankan SQL ini di Supabase SQL Editor untuk menambahkan kolom ekonomi, gacha, dan event quest pada public.players.

alter table public.players
  add column if not exists astral_shards integer not null default 0,
  add column if not exists astral_prisms integer not null default 0,
  add column if not exists f2p_tickets integer not null default 0,
  add column if not exists paid_tickets integer not null default 0,
  add column if not exists owned_characters jsonb not null default '["riku-mugen","hannah","rihan","arthur"]'::jsonb,
  add column if not exists pity_counter integer not null default 0,
  add column if not exists standard_pity_counter integer not null default 0,
  add column if not exists is_guaranteed boolean not null default false,
  add column if not exists event_quests jsonb not null default '{"duelsPlayed":0,"ogWins":0,"ultimatesUsed":0,"pvpOrHardWins":0,"mahoragaClaimed":false}'::jsonb;

-- Pastikan akun lama yang sudah ada tetap memiliki minimal 4 karakter starter OG Astral Division
update public.players
set owned_characters = '["riku-mugen","hannah","rihan","arthur"]'::jsonb
where owned_characters is null
   or jsonb_typeof(owned_characters) <> 'array'
   or jsonb_array_length(owned_characters) = 0;
