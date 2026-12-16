-- supabase_v1_4_migration.sql
-- Migrasi Patch v1.4: Cosmetic Shop (Date A Live Christmas Skins) & Player Profile Showcase + History
-- Jalankan SQL ini di Supabase SQL Editor untuk menambahkan kolom kosmetik, pajangan, dan riwayat pada public.players.

alter table public.players
  add column if not exists owned_skins jsonb not null default '[]'::jsonb,
  add column if not exists equipped_skins jsonb not null default '{}'::jsonb,
  add column if not exists profile_avatar text not null default 'riku-mugen',
  add column if not exists profile_banner text not null default 'riku-mugen',
  add column if not exists showcase_characters jsonb not null default '["riku-mugen","hannah","rihan","arthur"]'::jsonb,
  add column if not exists team_presets jsonb not null default '[]'::jsonb,
  add column if not exists match_history jsonb not null default '[]'::jsonb,
  add column if not exists summon_history jsonb not null default '[]'::jsonb;
