-- supabase_v1_5_lineup_migration.sql
-- Migrasi Patch v1.5+: Tambah kolom lineup_5v5 (Rush Break 5v5) serta pastikan kolom f2p_tickets & paid_tickets tersedia tanpa menghapus data lama.
-- Jalankan SQL ini di Supabase SQL Editor.

alter table public.players
  add column if not exists lineup_5v5 jsonb not null default '["riku-mugen","hannah","rihan","arthur"]'::jsonb,
  add column if not exists f2p_tickets integer not null default 0,
  add column if not exists paid_tickets integer not null default 0,
  add column if not exists team_presets jsonb not null default '[]'::jsonb;
