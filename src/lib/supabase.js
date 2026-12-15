import { createClient } from '@supabase/supabase-js';

function sanitizeEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim();
}

const rawSupabaseUrl = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_URL);
const supabaseUrl = rawSupabaseUrl
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const supabaseAnonKey = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

const missingSupabaseVars = [];
if (!supabaseUrl) missingSupabaseVars.push('VITE_SUPABASE_URL');
if (!supabaseAnonKey) missingSupabaseVars.push('VITE_SUPABASE_ANON_KEY');

export const isSupabaseConfigured = missingSupabaseVars.length === 0;
export const supabaseConfigError = isSupabaseConfigured
  ? ''
  : `Konfigurasi Supabase kosong pada build ini: ${missingSupabaseVars.join(', ')} belum diatur.`;

if (!isSupabaseConfigured) {
  console.error(`[Supabase] ${supabaseConfigError}`);
}

function formatSupabaseError(err) {
  const msg = err?.message || 'Terjadi kesalahan pada Supabase.';
  if (/invalid api key/i.test(msg)) {
    return 'Invalid API key: periksa nilai VITE_SUPABASE_ANON_KEY (dan kecocokannya dengan VITE_SUPABASE_URL) di .env atau GitHub Secrets saat build.';
  }
  return msg;
}

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://missing-supabase-url.invalid',
  isSupabaseConfigured ? supabaseAnonKey : 'missing-anon-key',
  {
    realtime: {
      params: {
        eventsPerSecond: 15,
      },
    },
  }
);

const SESSION_STORAGE_KEY = 'astral_division_player_v1';

/**
 * Hash password menggunakan SHA-256 via browser crypto.subtle.
 */
export async function hashPasswordSha256(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getStoredPlayerSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.id || !parsed.username) return null;
    return {
      id: parsed.id,
      username: parsed.username,
      wins: Number(parsed.wins || 0),
      losses: Number(parsed.losses || 0),
    };
  } catch {
    return null;
  }
}

export function savePlayerSession(player) {
  if (typeof window === 'undefined' || !player) return null;
  const safePlayer = {
    id: player.id,
    username: player.username,
    wins: Number(player.wins || 0),
    losses: Number(player.losses || 0),
  };
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safePlayer));
  return safePlayer;
}

export function clearPlayerSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

/**
 * Daftar akun pemain baru di tabel public.players.
 */
export async function registerPlayer(username, password) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: supabaseConfigError };
  }
  const cleanUser = username.trim();
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Password minimal 4 karakter.' };
  }

  const passwordHash = await hashPasswordSha256(password);

  const { data: existing, error: checkErr } = await supabase
    .from('players')
    .select('id')
    .eq('username', cleanUser)
    .maybeSingle();

  if (checkErr) {
    return { ok: false, error: formatSupabaseError(checkErr) };
  }
  if (existing) {
    return { ok: false, error: 'Username sudah terdaftar. Gunakan nama lain.' };
  }

  const { data, error } = await supabase
    .from('players')
    .insert({
      username: cleanUser,
      password: passwordHash,
      wins: 0,
      losses: 0,
    })
    .select('id, username, wins, losses')
    .single();

  if (error) {
    return { ok: false, error: formatSupabaseError(error) };
  }

  const saved = savePlayerSession(data);
  return { ok: true, player: saved };
}

/**
 * Login pemain dengan verifikasi SHA-256 pada tabel public.players.
 */
export async function loginPlayer(username, password) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: supabaseConfigError };
  }
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    return { ok: false, error: 'Isi username dan password terlebih dahulu.' };
  }

  const passwordHash = await hashPasswordSha256(password);

  const { data, error } = await supabase
    .from('players')
    .select('id, username, password, wins, losses')
    .eq('username', cleanUser)
    .maybeSingle();

  if (error) {
    return { ok: false, error: formatSupabaseError(error) };
  }
  if (!data || data.password !== passwordHash) {
    return { ok: false, error: 'Username atau password salah.' };
  }

  const saved = savePlayerSession({
    id: data.id,
    username: data.username,
    wins: data.wins,
    losses: data.losses,
  });
  return { ok: true, player: saved };
}

/**
 * Ambil data profil terbaru pemain dari Supabase.
 */
export async function fetchPlayerProfile(playerId) {
  if (!isSupabaseConfigured || !playerId) return null;
  const { data, error } = await supabase
    .from('players')
    .select('id, username, wins, losses')
    .eq('id', playerId)
    .maybeSingle();

  if (error || !data) return null;
  return savePlayerSession(data);
}

/**
 * Update rekor wins / losses di tabel public.players setelah duel selesai.
 */
export async function recordPlayerMatchResult(playerId, didWin) {
  if (!isSupabaseConfigured || !playerId) return null;

  const { data: current, error: readErr } = await supabase
    .from('players')
    .select('id, username, wins, losses')
    .eq('id', playerId)
    .maybeSingle();

  if (readErr || !current) return null;

  const nextWins = Number(current.wins || 0) + (didWin ? 1 : 0);
  const nextLosses = Number(current.losses || 0) + (didWin ? 0 : 1);

  const { data: updated, error: updateErr } = await supabase
    .from('players')
    .update({ wins: nextWins, losses: nextLosses })
    .eq('id', playerId)
    .select('id, username, wins, losses')
    .single();

  if (updateErr || !updated) return null;
  return savePlayerSession(updated);
}
