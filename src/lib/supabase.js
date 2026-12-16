import { createClient } from '@supabase/supabase-js';
import {
  applyMatchRewardsToProgression,
  createDefaultProgression,
  normalizeProgression,
} from '../engine/gachaEngine.js';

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
const PROGRESSION_KEY_PREFIX = 'astral_division_progression_v1_2_';

const BASE_SELECT_COLUMNS = 'id, username, wins, losses';
const V12_SELECT_COLUMNS =
  'id, username, wins, losses, astral_shards, astral_prisms, f2p_tickets, paid_tickets, owned_characters, pity_counter, standard_pity_counter, is_guaranteed, event_quests';

function isMissingV12ColumnError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    /column .* does not exist/i.test(msg) ||
    /could not find the .* column/i.test(msg)
  );
}

function getLocalProgression(playerId) {
  if (typeof window === 'undefined' || !playerId) {
    return createDefaultProgression();
  }
  try {
    const raw = window.localStorage.getItem(`${PROGRESSION_KEY_PREFIX}${playerId}`);
    if (!raw) return createDefaultProgression();
    return normalizeProgression(JSON.parse(raw));
  } catch {
    return createDefaultProgression();
  }
}

function saveLocalProgression(playerId, progression) {
  if (typeof window === 'undefined' || !playerId) return;
  try {
    const normalized = normalizeProgression(progression);
    window.localStorage.setItem(
      `${PROGRESSION_KEY_PREFIX}${playerId}`,
      JSON.stringify(normalized)
    );
  } catch {
    // Abaikan quota storage error
  }
}

function progressionToDbPayload(progression) {
  const norm = normalizeProgression(progression);
  return {
    astral_shards: norm.astralShards,
    astral_prisms: norm.astralPrisms,
    f2p_tickets: norm.f2pTickets,
    paid_tickets: norm.paidTickets,
    owned_characters: norm.ownedCharacters,
    pity_counter: norm.pityCounter,
    standard_pity_counter: norm.standardPityCounter,
    is_guaranteed: norm.isGuaranteed,
    event_quests: norm.eventQuests,
  };
}

function buildPlayerObject(row, fallbackProgression = null) {
  const localProg = row?.id ? getLocalProgression(row.id) : createDefaultProgression();
  const hasRemoteProg =
    row &&
    (row.astral_shards !== undefined ||
      row.owned_characters !== undefined ||
      row.pity_counter !== undefined);

  const progression = hasRemoteProg
    ? normalizeProgression(row)
    : fallbackProgression
      ? normalizeProgression(fallbackProgression)
      : localProg;

  if (row?.id) {
    saveLocalProgression(row.id, progression);
  }

  return {
    id: row.id,
    username: row.username,
    wins: Number(row.wins || 0),
    losses: Number(row.losses || 0),
    ...progression,
  };
}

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
    const localProg = getLocalProgression(parsed.id);
    const mergedProg = normalizeProgression({
      ...localProg,
      ...parsed,
    });
    return {
      id: parsed.id,
      username: parsed.username,
      wins: Number(parsed.wins || 0),
      losses: Number(parsed.losses || 0),
      ...mergedProg,
    };
  } catch {
    return null;
  }
}

export function savePlayerSession(player) {
  if (typeof window === 'undefined' || !player) return null;
  const progression = normalizeProgression(player);
  saveLocalProgression(player.id, progression);
  const safePlayer = {
    id: player.id,
    username: player.username,
    wins: Number(player.wins || 0),
    losses: Number(player.losses || 0),
    ...progression,
  };
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safePlayer));
  return safePlayer;
}

export function clearPlayerSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

/**
 * Daftar akun pemain baru di tabel public.players (dengan 4 starter OG Astral Division).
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

  const defaultProg = createDefaultProgression();
  let { data, error } = await supabase
    .from('players')
    .insert({
      username: cleanUser,
      password: passwordHash,
      wins: 0,
      losses: 0,
      ...progressionToDbPayload(defaultProg),
    })
    .select(V12_SELECT_COLUMNS)
    .single();

  if (error && isMissingV12ColumnError(error)) {
    const fallbackRes = await supabase
      .from('players')
      .insert({
        username: cleanUser,
        password: passwordHash,
        wins: 0,
        losses: 0,
      })
      .select(BASE_SELECT_COLUMNS)
      .single();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    return { ok: false, error: formatSupabaseError(error) };
  }

  const built = buildPlayerObject(data, defaultProg);
  const saved = savePlayerSession(built);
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

  let { data, error } = await supabase
    .from('players')
    .select(`password, ${V12_SELECT_COLUMNS}`)
    .eq('username', cleanUser)
    .maybeSingle();

  if (error && isMissingV12ColumnError(error)) {
    const fallbackRes = await supabase
      .from('players')
      .select(`password, ${BASE_SELECT_COLUMNS}`)
      .eq('username', cleanUser)
      .maybeSingle();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    return { ok: false, error: formatSupabaseError(error) };
  }
  if (!data || data.password !== passwordHash) {
    return { ok: false, error: 'Username atau password salah.' };
  }

  const built = buildPlayerObject(data);
  const saved = savePlayerSession(built);
  return { ok: true, player: saved };
}

/**
 * Ambil data profil & progres terbaru pemain dari Supabase (dengan fallback localStorage).
 */
export async function fetchPlayerProfile(playerId) {
  if (!isSupabaseConfigured || !playerId) return null;

  let { data, error } = await supabase
    .from('players')
    .select(V12_SELECT_COLUMNS)
    .eq('id', playerId)
    .maybeSingle();

  if (error && isMissingV12ColumnError(error)) {
    const fallbackRes = await supabase
      .from('players')
      .select(BASE_SELECT_COLUMNS)
      .eq('id', playerId)
      .maybeSingle();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error || !data) return null;
  const built = buildPlayerObject(data);
  return savePlayerSession(built);
}

/**
 * Simpan progres ekonomi, koleksi karakter, pity, dan quest ke Supabase + localStorage.
 */
export async function savePlayerProgression(playerOrId, nextProgression) {
  const playerId = typeof playerOrId === 'string' ? playerOrId : playerOrId?.id;
  if (!playerId) return null;

  const normProg = normalizeProgression(nextProgression);
  saveLocalProgression(playerId, normProg);

  const currentSession = getStoredPlayerSession();
  const basePlayer =
    typeof playerOrId === 'object' && playerOrId
      ? playerOrId
      : currentSession?.id === playerId
        ? currentSession
        : { id: playerId, username: 'Operative', wins: 0, losses: 0 };

  const localUpdated = savePlayerSession({
    ...basePlayer,
    ...normProg,
  });

  if (!isSupabaseConfigured) {
    return localUpdated;
  }

  const { data, error } = await supabase
    .from('players')
    .update(progressionToDbPayload(normProg))
    .eq('id', playerId)
    .select(V12_SELECT_COLUMNS)
    .single();

  if (error) {
    if (isMissingV12ColumnError(error)) {
      return localUpdated;
    }
    console.warn('[Supabase] Gagal sync progres:', error.message);
    return localUpdated;
  }

  if (!data) return localUpdated;
  return savePlayerSession(buildPlayerObject(data, normProg));
}

/**
 * Update rekor wins / losses, reward Astral Shard, & progres Event Quest setelah duel selesai.
 */
export async function recordPlayerMatchResult(playerId, matchMeta) {
  if (!playerId) return null;

  const normalizedMeta =
    typeof matchMeta === 'boolean'
      ? { didWin: matchMeta, isDraw: false, mode: 'solo', aiDifficulty: 'normal', usedOgChar: false, ultimatesUsed: 0 }
      : {
          didWin: Boolean(matchMeta?.didWin),
          isDraw: Boolean(matchMeta?.isDraw),
          mode: matchMeta?.mode || 'solo',
          aiDifficulty: matchMeta?.aiDifficulty || 'normal',
          usedOgChar: Boolean(matchMeta?.usedOgChar),
          ultimatesUsed: Number(matchMeta?.ultimatesUsed || 0),
        };

  const session = getStoredPlayerSession();
  let currentRow = null;
  let supportsV12Columns = false;

  if (isSupabaseConfigured) {
    let { data, error } = await supabase
      .from('players')
      .select(V12_SELECT_COLUMNS)
      .eq('id', playerId)
      .maybeSingle();

    if (!error && data) {
      currentRow = data;
      supportsV12Columns = true;
    } else if (error && isMissingV12ColumnError(error)) {
      const fallbackRes = await supabase
        .from('players')
        .select(BASE_SELECT_COLUMNS)
        .eq('id', playerId)
        .maybeSingle();
      if (!fallbackRes.error && fallbackRes.data) {
        currentRow = fallbackRes.data;
      }
    }
  }

  const basePlayer = currentRow
    ? buildPlayerObject(currentRow)
    : session?.id === playerId
      ? session
      : { id: playerId, username: 'Operative', wins: 0, losses: 0, ...getLocalProgression(playerId) };

  const nextWins =
    Number(basePlayer.wins || 0) + (!normalizedMeta.isDraw && normalizedMeta.didWin ? 1 : 0);
  const nextLosses =
    Number(basePlayer.losses || 0) + (!normalizedMeta.isDraw && !normalizedMeta.didWin ? 1 : 0);

  const { nextProgression, shardsEarned } = applyMatchRewardsToProgression(
    basePlayer,
    normalizedMeta
  );
  saveLocalProgression(playerId, nextProgression);

  let updatedPlayer = savePlayerSession({
    ...basePlayer,
    wins: nextWins,
    losses: nextLosses,
    ...nextProgression,
  });

  if (isSupabaseConfigured) {
    const updateBody = supportsV12Columns
      ? {
          wins: nextWins,
          losses: nextLosses,
          ...progressionToDbPayload(nextProgression),
        }
      : {
          wins: nextWins,
          losses: nextLosses,
        };

    const { data: updated, error: updateErr } = await supabase
      .from('players')
      .update(updateBody)
      .eq('id', playerId)
      .select(supportsV12Columns ? V12_SELECT_COLUMNS : BASE_SELECT_COLUMNS)
      .single();

    if (!updateErr && updated) {
      updatedPlayer = savePlayerSession(buildPlayerObject(updated, nextProgression));
    }
  }

  return {
    player: updatedPlayer,
    shardsEarned,
  };
}
