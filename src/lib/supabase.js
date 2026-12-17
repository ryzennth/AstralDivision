import { createClient } from '@supabase/supabase-js';
import {
  applyMatchRewardsToProgression,
  createDefaultProgression,
  normalizeProgression,
  normalizeSummonHistory,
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
      heartbeatIntervalMs: 15000,
      params: {
        eventsPerSecond: 15,
      },
    },
  }
);

const SESSION_STORAGE_KEY = 'astral_division_player_v1';
const PROGRESSION_KEY_PREFIX = 'astral_division_progression_v1_2_';
const LEGACY_PROGRESSION_KEY_PREFIXES = [
  'astral_division_progression_v1_',
  'astral_division_progression_',
];
const SUMMON_HISTORY_KEY_PREFIX = 'astral_division_summon_history_v1_';

// Menandai ID akun yang sudah terverifikasi dimuat dari Supabase (atau offline non-Supabase)
const verifiedLoadedAccountIds = new Set();

export function markAccountAsLoaded(playerId) {
  if (playerId) verifiedLoadedAccountIds.add(String(playerId));
}

export function clearAccountLoadedFlag(playerId) {
  if (playerId) {
    verifiedLoadedAccountIds.delete(String(playerId));
  } else {
    verifiedLoadedAccountIds.clear();
  }
}

export function isAccountMarkedLoaded(playerId) {
  if (!playerId) return false;
  if (!isSupabaseConfigured) return true;
  return verifiedLoadedAccountIds.has(String(playerId));
}

function hasMeaningfulProgression(prog) {
  if (!prog || typeof prog !== 'object') return false;
  const owned = Array.isArray(prog.ownedCharacters)
    ? prog.ownedCharacters
    : Array.isArray(prog.owned_characters)
      ? prog.owned_characters
      : [];
  const skins = Array.isArray(prog.ownedSkins)
    ? prog.ownedSkins
    : Array.isArray(prog.owned_skins)
      ? prog.owned_skins
      : [];
  const equipped = prog.equippedSkins || prog.equipped_skins || {};
  const summonHist = Array.isArray(prog.summonHistory)
    ? prog.summonHistory
    : Array.isArray(prog.summon_history)
      ? prog.summon_history
      : [];
  const matchHist = Array.isArray(prog.matchHistory)
    ? prog.matchHistory
    : Array.isArray(prog.match_history)
      ? prog.match_history
      : [];
  const shards = Number(prog.astralShards ?? prog.astral_shards ?? 0) || 0;
  const prisms = Number(prog.astralPrisms ?? prog.astral_prisms ?? 0) || 0;
  const f2p = Number(prog.f2pTickets ?? prog.f2p_tickets ?? prog.tickets ?? 0) || 0;
  const paid = Number(prog.paidTickets ?? prog.paid_tickets ?? 0) || 0;
  const pity = Number(prog.pityCounter ?? prog.pity_counter ?? 0) || 0;
  const stdPity = Number(prog.standardPityCounter ?? prog.standard_pity_counter ?? 0) || 0;

  return (
    owned.length > 4 ||
    skins.length > 0 ||
    Object.keys(equipped).length > 0 ||
    summonHist.length > 0 ||
    matchHist.length > 0 ||
    shards > 0 ||
    prisms > 0 ||
    f2p > 0 ||
    paid > 0 ||
    pity > 0 ||
    stdPity > 0
  );
}

const BASE_SELECT_COLUMNS = 'id, username, wins, losses';
const V12_SELECT_COLUMNS =
  'id, username, wins, losses, astral_shards, astral_prisms, f2p_tickets, paid_tickets, owned_characters, pity_counter, standard_pity_counter, is_guaranteed, event_quests';
const V14_SELECT_COLUMNS = `${V12_SELECT_COLUMNS}, owned_skins, equipped_skins, profile_avatar, profile_banner, showcase_characters, team_presets, lineup_5v5, match_history, summon_history`;

function isMissingColumnError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    /column .* does not exist/i.test(msg) ||
    /could not find the .* column/i.test(msg)
  );
}

function getRawLocalProgression(playerId) {
  if (typeof window === 'undefined' || !playerId) return null;
  const candidateKeys = [
    `${PROGRESSION_KEY_PREFIX}${playerId}`,
    ...LEGACY_PROGRESSION_KEY_PREFIXES.map((p) => `${p}${playerId}`),
  ];
  for (const key of candidateKeys) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return normalizeProgression({
            ...createDefaultProgression(),
            ...parsed,
          });
        }
      }
    } catch {
      // Abaikan parse error pada key kandidat dan lanjut ke key berikutnya
    }
  }
  return null;
}

function getLocalProgression(playerId) {
  return getRawLocalProgression(playerId) || createDefaultProgression();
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

function progressionToV12Payload(progression) {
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

function progressionToDbPayload(progression) {
  const norm = normalizeProgression(progression);
  return {
    ...progressionToV12Payload(norm),
    owned_skins: norm.ownedSkins,
    equipped_skins: norm.equippedSkins,
    profile_avatar: norm.profileAvatar,
    profile_banner: norm.profileBanner,
    showcase_characters: norm.showcaseCharacters,
    team_presets: norm.teamPresets,
    lineup_5v5: norm.lineup5v5,
    match_history: norm.matchHistory,
    summon_history: norm.summonHistory,
  };
}

function safeParseMaybeJson(val) {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (!trimmed || (trimmed[0] !== '[' && trimmed[0] !== '{')) return val;
  try {
    return JSON.parse(trimmed);
  } catch {
    return val;
  }
}

function buildRemoteProgressionPatch(row) {
  if (!row || typeof row !== 'object') return {};
  const patch = {};

  if (row.astral_shards !== undefined && row.astral_shards !== null) {
    patch.astralShards = Number(row.astral_shards);
  }
  if (row.astral_prisms !== undefined && row.astral_prisms !== null) {
    patch.astralPrisms = Number(row.astral_prisms);
  }
  if (row.f2p_tickets !== undefined && row.f2p_tickets !== null) {
    patch.f2pTickets = Number(row.f2p_tickets);
  } else if (row.tickets !== undefined && row.tickets !== null) {
    patch.f2pTickets = Number(row.tickets);
  }
  if (row.paid_tickets !== undefined && row.paid_tickets !== null) {
    patch.paidTickets = Number(row.paid_tickets);
  }

  if (row.owned_characters !== undefined && row.owned_characters !== null) {
    const parsed = safeParseMaybeJson(row.owned_characters);
    if (Array.isArray(parsed) && parsed.length > 0) {
      patch.ownedCharacters = parsed;
    }
  }
  if (row.pity_counter !== undefined && row.pity_counter !== null) {
    patch.pityCounter = Number(row.pity_counter);
  }
  if (row.standard_pity_counter !== undefined && row.standard_pity_counter !== null) {
    patch.standardPityCounter = Number(row.standard_pity_counter);
  }
  if (row.is_guaranteed !== undefined && row.is_guaranteed !== null) {
    patch.isGuaranteed = Boolean(row.is_guaranteed);
  }
  if (row.event_quests !== undefined && row.event_quests !== null) {
    patch.eventQuests = safeParseMaybeJson(row.event_quests);
  }
  if (row.owned_skins !== undefined && row.owned_skins !== null) {
    const parsed = safeParseMaybeJson(row.owned_skins);
    if (Array.isArray(parsed)) patch.ownedSkins = parsed;
  }
  if (row.equipped_skins !== undefined && row.equipped_skins !== null) {
    const parsed = safeParseMaybeJson(row.equipped_skins);
    if (parsed && typeof parsed === 'object') patch.equippedSkins = parsed;
  }
  if (typeof row.profile_avatar === 'string' && row.profile_avatar.trim()) {
    patch.profileAvatar = row.profile_avatar.trim();
  }
  if (typeof row.profile_banner === 'string' && row.profile_banner.trim()) {
    patch.profileBanner = row.profile_banner.trim();
  }
  if (row.showcase_characters !== undefined && row.showcase_characters !== null) {
    const parsed = safeParseMaybeJson(row.showcase_characters);
    if (Array.isArray(parsed)) patch.showcaseCharacters = parsed;
  }
  if (row.team_presets !== undefined && row.team_presets !== null) {
    const parsed = safeParseMaybeJson(row.team_presets);
    if (Array.isArray(parsed)) patch.teamPresets = parsed;
  }
  if (row.lineup_5v5 !== undefined && row.lineup_5v5 !== null) {
    const parsed = safeParseMaybeJson(row.lineup_5v5);
    if (Array.isArray(parsed)) patch.lineup5v5 = parsed;
  }
  if (row.match_history !== undefined && row.match_history !== null) {
    const parsed = safeParseMaybeJson(row.match_history);
    if (Array.isArray(parsed)) patch.matchHistory = parsed;
  }
  if (row.summon_history !== undefined && row.summon_history !== null) {
    const parsed = safeParseMaybeJson(row.summon_history);
    if (Array.isArray(parsed) && parsed.length > 0) {
      patch.summonHistory = parsed;
    }
  }

  return patch;
}

function buildPlayerObject(row, fallbackProgression = null) {
  if (!row || !row.id) {
    console.error('[Supabase] buildPlayerObject dipanggil tanpa data row/id yang valid:', row);
    return null;
  }
  const defaultState = createDefaultProgression();
  const localProg = getRawLocalProgression(row.id) || {};
  const sessionPlayer = getStoredPlayerSession();
  const sessionFallback =
    sessionPlayer?.id === row.id ? normalizeProgression(sessionPlayer) : null;

  // Safe merge per field: Default -> LocalStorage (jika ada) -> Session -> Remote DB fields yang valid (non-null)
  const mergedBase = {
    ...defaultState,
    ...localProg,
    ...(sessionFallback || {}),
    ...(fallbackProgression ? normalizeProgression(fallbackProgression) : {}),
  };
  const remotePatch = buildRemoteProgressionPatch(row);
  const progression = normalizeProgression({
    ...mergedBase,
    ...remotePatch,
  });

  saveLocalProgression(row.id, progression);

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
  clearAccountLoadedFlag();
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
    .select(V14_SELECT_COLUMNS)
    .single();

  if (error && isMissingColumnError(error)) {
    const v12Res = await supabase
      .from('players')
      .insert({
        username: cleanUser,
        password: passwordHash,
        wins: 0,
        losses: 0,
        ...progressionToV12Payload(defaultProg),
      })
      .select(V12_SELECT_COLUMNS)
      .single();
    data = v12Res.data;
    error = v12Res.error;
  }

  if (error && isMissingColumnError(error)) {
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
  markAccountAsLoaded(built?.id);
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
    .select('*')
    .eq('username', cleanUser)
    .maybeSingle();

  if (error) {
    console.error('[Supabase] loginPlayer error:', error);
    return { ok: false, error: formatSupabaseError(error) };
  }
  if (!data || data.password !== passwordHash) {
    return { ok: false, error: 'Username atau password salah.' };
  }

  const built = buildPlayerObject(data);
  markAccountAsLoaded(built?.id);
  const saved = savePlayerSession(built);
  return { ok: true, player: saved };
}

/**
 * Ambil data profil & progres terbaru pemain dari Supabase (dengan fallback localStorage).
 */
export async function fetchPlayerProfile(playerId) {
  if (!isSupabaseConfigured || !playerId) {
    console.error('[Supabase] fetchPlayerProfile dibatalkan: konfigurasi/playerId kosong.', {
      isSupabaseConfigured,
      playerId,
    });
    return null;
  }

  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('id', playerId)
    .maybeSingle();

  if (error) {
    console.error('[Supabase] fetchPlayerProfile error (data lokal dipertahankan, tidak di-reset):', error);
    return null;
  }
  if (!data) {
    console.error('[Supabase] fetchPlayerProfile: row pemain tidak ditemukan untuk id:', playerId);
    return null;
  }
  const built = buildPlayerObject(data);
  if (!built) return null;
  markAccountAsLoaded(built.id);
  return savePlayerSession(built);
}

/**
 * Ambil data profil publik terbaru pemain lain langsung dari Supabase berdasarkan username.
 * Selalu mengambil kolom lengkap (*) termasuk showcase_characters, equipped_skins, profile_avatar, profile_banner.
 */
export async function fetchPublicPlayerProfile(username) {
  if (!isSupabaseConfigured || !username) {
    return { ok: false, error: supabaseConfigError || 'Username tidak valid.' };
  }

  const cleanUsername = String(username).trim();
  let { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('username', cleanUsername)
    .maybeSingle();

  if (!error && !data) {
    const ciRes = await supabase
      .from('players')
      .select('*')
      .ilike('username', cleanUsername)
      .limit(1)
      .maybeSingle();
    data = ciRes.data;
    error = ciRes.error;
  }

  if (error) {
    console.error('[Supabase] fetchPublicPlayerProfile error:', error);
    return { ok: false, error: formatSupabaseError(error) };
  }
  if (!data) {
    return { ok: false, error: 'Profil pemain tidak ditemukan.' };
  }

  const { password: _omittedPassword, ...publicRow } = data;
  const rawEquipped =
    publicRow.equipped_skins && typeof publicRow.equipped_skins === 'object'
      ? publicRow.equipped_skins
      : {};
  const rawOwnedChars = Array.isArray(publicRow.owned_characters)
    ? publicRow.owned_characters
    : [];
  const rawShowcaseChars = Array.isArray(publicRow.showcase_characters)
    ? publicRow.showcase_characters
    : [];
  const normalized = normalizeProgression({
    ...publicRow,
    owned_characters: Array.from(new Set([...rawOwnedChars, ...rawShowcaseChars])),
    // Jika row memiliki equipped_skins tapi owned_skins null/kosong, pastikan skin terpasang tetap terbaca
    owned_skins:
      Array.isArray(publicRow.owned_skins) && publicRow.owned_skins.length > 0
        ? publicRow.owned_skins
        : Object.values(rawEquipped),
  });

  return {
    ok: true,
    profile: {
      id: publicRow.id,
      username: publicRow.username,
      wins: Number(publicRow.wins || 0),
      losses: Number(publicRow.losses || 0),
      ...normalized,
    },
  };
}

/**
 * Simpan langsung showcase_characters, profile_avatar, profile_banner, dan equipped_skins ke tabel players berdasarkan username.
 */
export async function updatePlayerCosmeticsByUsername(username, progression) {
  const cleanUsername = String(username || '').trim();
  const normProg = normalizeProgression(progression);
  if (!isSupabaseConfigured || !cleanUsername) {
    return { ok: false, error: supabaseConfigError || 'Username tidak valid.' };
  }

  const coreCosmeticPayload = {
    showcase_characters: normProg.showcaseCharacters,
    profile_avatar: normProg.profileAvatar,
    profile_banner: normProg.profileBanner,
    equipped_skins: normProg.equippedSkins,
  };

  let { data, error } = await supabase
    .from('players')
    .update({
      ...coreCosmeticPayload,
      owned_skins: normProg.ownedSkins,
    })
    .eq('username', cleanUsername)
    .select('*')
    .maybeSingle();

  if (error && isMissingColumnError(error)) {
    console.error('[Supabase] Gagal update kosmetik penuh (coba 4 kolom inti):', error);
    const retryRes = await supabase
      .from('players')
      .update(coreCosmeticPayload)
      .eq('username', cleanUsername)
      .select('*')
      .maybeSingle();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    console.error('[Supabase] Gagal update profil/showcase/skin:', error);
    return { ok: false, error: formatSupabaseError(error) };
  }

  return { ok: true, row: data };
}

/**
 * Simpan progres ekonomi, koleksi karakter, skin, profil, pity, dan quest ke Supabase + localStorage.
 */
export async function savePlayerProgression(playerOrId, nextProgression) {
  const playerId = typeof playerOrId === 'string' ? playerOrId : playerOrId?.id;
  if (!playerId) {
    console.error('[Supabase] savePlayerProgression dibatalkan: playerId tidak valid.', playerOrId);
    return null;
  }

  const currentSession = getStoredPlayerSession();
  const rawStoredLocal = getRawLocalProgression(playerId);
  const storedLocal = rawStoredLocal || {};
  const basePlayer =
    typeof playerOrId === 'object' && playerOrId
      ? playerOrId
      : currentSession?.id === playerId
        ? currentSession
        : null;

  if (!basePlayer) {
    console.error('[Supabase] savePlayerProgression dibatalkan: basePlayer belum dimuat (mencegah overwrite data Supabase dengan default kosong).');
    return null;
  }

  if (isSupabaseConfigured && !isAccountMarkedLoaded(playerId)) {
    console.error('[Supabase] Guard savePlayerProgression: akun belum selesai di-load/verifikasi dari Supabase — membatalkan penimpaan data.', {
      playerId,
    });
    return null;
  }

  // CRITICAL: Gabungkan state existing (Default -> Local -> BasePlayer -> Patch baru) agar update parsial tidak menimpa saldo/karakter/skin menjadi 0!
  const normProg = normalizeProgression({
    ...createDefaultProgression(),
    ...storedLocal,
    ...basePlayer,
    ...(nextProgression && typeof nextProgression === 'object' ? nextProgression : {}),
  });

  // Guard anti-reset: tolak menimpa progres yang sudah ada dengan state default kosong
  const hadPriorProgress =
    hasMeaningfulProgression(rawStoredLocal) ||
    hasMeaningfulProgression(currentSession) ||
    hasMeaningfulProgression(basePlayer);
  if (hadPriorProgress && !hasMeaningfulProgression(normProg)) {
    console.error('[Supabase] Guard savePlayerProgression: terdeteksi state kosong default saat akun sebelumnya sudah memiliki progres — penimpaan dibatalkan.', {
      playerId,
      normProg,
    });
    return null;
  }

  saveLocalProgression(playerId, normProg);

  const localUpdated = savePlayerSession({
    ...basePlayer,
    ...normProg,
  });

  if (!Array.isArray(normProg.ownedCharacters) || normProg.ownedCharacters.length === 0) {
    console.error('[Supabase] Guard savePlayerProgression: ownedCharacters kosong, membatalkan write ke Supabase.');
    return localUpdated;
  }

  if (!isSupabaseConfigured) {
    return localUpdated;
  }

  const fullPayload = progressionToDbPayload(normProg);
  let { data, error } = await supabase
    .from('players')
    .update(fullPayload)
    .eq('id', playerId)
    .select('*')
    .single();

  if (error && isMissingColumnError(error)) {
    console.error('[Supabase] Gagal sync kolom V14 penuh (fallback tanpa kolom baru):', error);
    const {
      team_presets: _omitPresets,
      lineup_5v5: _omitLineup5v5,
      ...v14WithoutPresets
    } = fullPayload;
    const v14BaseRes = await supabase
      .from('players')
      .update(v14WithoutPresets)
      .eq('id', playerId)
      .select('*')
      .single();
    data = v14BaseRes.data;
    error = v14BaseRes.error;
  }

  if (error && isMissingColumnError(error)) {
    console.error('[Supabase] Gagal sync kolom V14 (fallback ke V12 + kosmetik):', error);
    const v12Res = await supabase
      .from('players')
      .update(progressionToV12Payload(normProg))
      .eq('id', playerId)
      .select('*')
      .single();
    data = v12Res.data;
    error = v12Res.error;
    if (basePlayer.username) {
      await updatePlayerCosmeticsByUsername(basePlayer.username, normProg);
    }
  }

  if (error && isMissingColumnError(error)) {
    console.error('[Supabase] Kolom tiket terpisah belum ada di DB (fallback tickets legacy):', error);
    const v12Payload = progressionToV12Payload(normProg);
    const { f2p_tickets: _omitF2p, paid_tickets: _omitPaid, ...withoutSplitTickets } = v12Payload;
    let legacyRes = await supabase
      .from('players')
      .update({
        ...withoutSplitTickets,
        tickets: normProg.f2pTickets + normProg.paidTickets,
      })
      .eq('id', playerId)
      .select('*')
      .single();

    if (legacyRes.error && isMissingColumnError(legacyRes.error)) {
      legacyRes = await supabase
        .from('players')
        .update(withoutSplitTickets)
        .eq('id', playerId)
        .select('*')
        .single();
    }
    data = legacyRes.data;
    error = legacyRes.error;
  }

  if (error) {
    console.error('[Supabase] Gagal sync progres:', error);
    return {
      ...localUpdated,
      _syncError: formatSupabaseError(error),
    };
  }

  if (!data) return localUpdated;
  return savePlayerSession(buildPlayerObject(data, normProg));
}

/**
 * Update rekor wins / losses, reward Astral Shard, progres Event Quest, & Match History setelah duel selesai.
 */
export async function recordPlayerMatchResult(playerId, matchMeta) {
  if (!playerId) return null;

  const normalizedMeta =
    typeof matchMeta === 'boolean'
      ? {
          didWin: matchMeta,
          isDraw: false,
          mode: 'solo',
          aiDifficulty: 'normal',
          usedOgChar: false,
          ultimatesUsed: 0,
          opponentName: 'Enemy AI',
          rounds: 1,
          playerTeamIds: [],
        }
      : {
          didWin: Boolean(matchMeta?.didWin),
          isDraw: Boolean(matchMeta?.isDraw),
          mode: matchMeta?.mode || 'solo',
          aiDifficulty: matchMeta?.aiDifficulty || 'normal',
          usedOgChar: Boolean(matchMeta?.usedOgChar),
          ultimatesUsed: Number(matchMeta?.ultimatesUsed || 0),
          opponentName: matchMeta?.opponentName || 'Enemy AI',
          rounds: Number(matchMeta?.rounds || 1),
          playerTeamIds: Array.isArray(matchMeta?.playerTeamIds)
            ? matchMeta.playerTeamIds
            : [],
        };

  const session = getStoredPlayerSession();
  let currentRow = null;
  let schemaTier = 'base'; // 'v14' | 'v12' | 'base'

  if (isSupabaseConfigured) {
    let { data, error } = await supabase
      .from('players')
      .select(V14_SELECT_COLUMNS)
      .eq('id', playerId)
      .maybeSingle();

    if (!error && data) {
      currentRow = data;
      schemaTier = 'v14';
    } else if (error && isMissingColumnError(error)) {
      const v12Res = await supabase
        .from('players')
        .select(V12_SELECT_COLUMNS)
        .eq('id', playerId)
        .maybeSingle();
      if (!v12Res.error && v12Res.data) {
        currentRow = v12Res.data;
        schemaTier = 'v12';
      } else if (v12Res.error && isMissingColumnError(v12Res.error)) {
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
  }

  if (isSupabaseConfigured && !currentRow && !isAccountMarkedLoaded(playerId)) {
    console.error('[Supabase] recordPlayerMatchResult: gagal membaca row pemain dari Supabase dan akun belum terhidrasi — write dibatalkan demi keamanan progres.');
    return null;
  }

  const basePlayer = currentRow
    ? buildPlayerObject(currentRow)
    : session?.id === playerId
      ? session
      : null;

  if (!basePlayer) {
    console.error('[Supabase] recordPlayerMatchResult dibatalkan: profil pemain belum tersedia.');
    return null;
  }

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
    const updateBody =
      schemaTier === 'v14'
        ? {
            wins: nextWins,
            losses: nextLosses,
            ...progressionToDbPayload(nextProgression),
          }
        : schemaTier === 'v12'
          ? {
              wins: nextWins,
              losses: nextLosses,
              ...progressionToV12Payload(nextProgression),
            }
          : {
              wins: nextWins,
              losses: nextLosses,
            };

    const selectCols =
      schemaTier === 'v14'
        ? V14_SELECT_COLUMNS
        : schemaTier === 'v12'
          ? V12_SELECT_COLUMNS
          : BASE_SELECT_COLUMNS;

    const { data: updated, error: updateErr } = await supabase
      .from('players')
      .update(updateBody)
      .eq('id', playerId)
      .select(selectCols)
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

// ==========================================
// SISTEM PERTEMANAN (FRIEND LIST & REQUESTS)
// ==========================================

function formatFriendError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    /relation .*friendships.* does not exist/i.test(msg) ||
    /could not find the table .*friendships/i.test(msg)
  ) {
    return 'Tabel friendships belum tersedia di Supabase. Jalankan file supabase_friends_migration.sql di Supabase SQL Editor.';
  }
  if (code === '23505') {
    return 'Permintaan pertemanan sudah ada.';
  }
  return formatSupabaseError(err);
}

function quoteFilterValue(val) {
  return `"${String(val || '').replace(/"/g, '\\"')}"`;
}

function extractSafeUsername(input) {
  if (typeof input === 'string') return input.trim();
  if (input && typeof input === 'object') {
    const raw = input.username ?? input.name ?? input.display_name ?? '';
    return String(raw || '').trim();
  }
  return '';
}

/**
 * Cari pemain berdasarkan username (mengecualikan diri sendiri).
 */
export async function searchPlayersByUsername(query, currentUsername) {
  if (!isSupabaseConfigured) {
    return { ok: false, players: [], error: supabaseConfigError };
  }
  const cleanQuery = String(query || '').trim();
  const cleanSelf = extractSafeUsername(currentUsername);
  if (!cleanQuery) {
    return { ok: true, players: [] };
  }

  let q = supabase
    .from('players')
    .select('id, username, wins, losses')
    .ilike('username', `%${cleanQuery}%`)
    .order('username', { ascending: true })
    .limit(15);

  if (cleanSelf) {
    q = q.neq('username', cleanSelf);
  }

  const { data, error } = await q;
  if (error) {
    console.error('[Friends] searchPlayersByUsername error:', error);
    return { ok: false, players: [], error: formatFriendError(error) };
  }

  const filtered = (data || [])
    .map((row) => ({
      ...row,
      username: extractSafeUsername(row),
    }))
    .filter(
      (row) =>
        Boolean(row.username) &&
        row.username.toLowerCase() !== cleanSelf.toLowerCase()
    );
  return { ok: true, players: filtered };
}

/**
 * Kirim permintaan pertemanan (sendFriendRequest) dengan validasi duplikat 2 arah.
 */
export async function sendFriendRequest(requesterUsername, addresseeUsername) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: supabaseConfigError };
  }
  const reqUser = extractSafeUsername(requesterUsername);
  const addUser = extractSafeUsername(addresseeUsername);
  if (!reqUser || !addUser) {
    console.warn('[Friends] sendFriendRequest validasi username gagal:', {
      missingRequester: !reqUser,
      missingAddressee: !addUser,
      requesterInput: requesterUsername,
      addresseeInput: addresseeUsername,
    });
    if (!reqUser && !addUser) {
      return { ok: false, error: 'Username pengirim dan penerima tidak valid atau kosong.' };
    }
    if (!reqUser) {
      return { ok: false, error: 'Username pengirim (akunmu) kosong atau belum dimuat.' };
    }
    return { ok: false, error: 'Username penerima tidak valid atau kosong.' };
  }
  if (reqUser.toLowerCase() === addUser.toLowerCase()) {
    return { ok: false, error: 'Tidak dapat menambahkan diri sendiri.' };
  }

  const qReq = quoteFilterValue(reqUser);
  const qAdd = quoteFilterValue(addUser);
  const { data: existingList, error: checkErr } = await supabase
    .from('friendships')
    .select('id, requester_username, addressee_username, status')
    .or(
      `and(requester_username.eq.${qReq},addressee_username.eq.${qAdd}),and(requester_username.eq.${qAdd},addressee_username.eq.${qReq})`
    );

  if (checkErr) {
    return { ok: false, error: formatFriendError(checkErr) };
  }

  const existing = existingList?.[0];
  if (existing) {
    if (existing.status === 'accepted') {
      return { ok: false, error: `${addUser} sudah menjadi temanmu.` };
    }
    if (existing.requester_username.toLowerCase() === addUser.toLowerCase()) {
      return {
        ok: false,
        error: `${addUser} sudah mengirim permintaan pertemanan kepadamu. Cek tab Requests!`,
      };
    }
    return { ok: false, error: `Permintaan ke ${addUser} masih berstatus Pending.` };
  }

  const { data, error } = await supabase
    .from('friendships')
    .insert({
      requester_username: reqUser,
      addressee_username: addUser,
      status: 'pending',
    })
    .select('id, requester_username, addressee_username, status, created_at')
    .single();

  if (error) {
    return { ok: false, error: formatFriendError(error) };
  }

  return { ok: true, friendship: data };
}

/**
 * Ambil daftar teman aktif (status = 'accepted') beserta rekor W/L dari public.players.
 */
export async function getFriends(username) {
  if (!isSupabaseConfigured || !username) {
    return { ok: true, friends: [] };
  }
  const qUser = quoteFilterValue(username);
  const { data, error } = await supabase
    .from('friendships')
    .select('id, requester_username, addressee_username, status, created_at')
    .eq('status', 'accepted')
    .or(`requester_username.eq.${qUser},addressee_username.eq.${qUser}`)
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, friends: [], error: formatFriendError(error) };
  }

  const rows = data || [];
  const friendNames = Array.from(
    new Set(
      rows.map((r) =>
        r.requester_username.toLowerCase() === username.toLowerCase()
          ? r.addressee_username
          : r.requester_username
      )
    )
  );

  let statsMap = {};
  if (friendNames.length > 0) {
    const { data: playersData } = await supabase
      .from('players')
      .select('id, username, wins, losses')
      .in('username', friendNames);
    if (Array.isArray(playersData)) {
      statsMap = Object.fromEntries(playersData.map((p) => [p.username.toLowerCase(), p]));
    }
  }

  const friends = rows.map((row) => {
    const friendUsername =
      row.requester_username.toLowerCase() === username.toLowerCase()
        ? row.addressee_username
        : row.requester_username;
    const stats = statsMap[friendUsername.toLowerCase()];
    return {
      friendshipId: row.id,
      playerId: stats?.id || null,
      username: friendUsername,
      wins: Number(stats?.wins || 0),
      losses: Number(stats?.losses || 0),
      createdAt: row.created_at,
    };
  });

  return { ok: true, friends };
}

/**
 * Ambil daftar permintaan pertemanan masuk (addressee_username = username & pending).
 */
export async function getIncomingRequests(username) {
  if (!isSupabaseConfigured || !username) {
    return { ok: true, requests: [] };
  }
  const { data, error } = await supabase
    .from('friendships')
    .select('id, requester_username, addressee_username, status, created_at')
    .eq('addressee_username', username)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, requests: [], error: formatFriendError(error) };
  }

  return { ok: true, requests: data || [] };
}

/**
 * Ambil daftar permintaan pertemanan keluar (requester_username = username & pending).
 */
export async function getOutgoingRequests(username) {
  if (!isSupabaseConfigured || !username) {
    return { ok: true, requests: [] };
  }
  const { data, error } = await supabase
    .from('friendships')
    .select('id, requester_username, addressee_username, status, created_at')
    .eq('requester_username', username)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, requests: [], error: formatFriendError(error) };
  }

  return { ok: true, requests: data || [] };
}

/**
 * Terima permintaan pertemanan masuk.
 */
export async function acceptFriendRequest(friendshipId, currentUsername = '') {
  if (!isSupabaseConfigured || !friendshipId) {
    return { ok: false, error: supabaseConfigError || 'ID tidak valid.' };
  }
  let q = supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('id', friendshipId);
  if (currentUsername) {
    q = q.eq('addressee_username', currentUsername);
  }
  const { data, error } = await q
    .select('id, requester_username, addressee_username, status, created_at')
    .single();

  if (error) {
    return { ok: false, error: formatFriendError(error) };
  }
  return { ok: true, friendship: data };
}

/**
 * Tolak permintaan masuk atau batalkan permintaan keluar.
 */
export async function rejectFriendRequest(friendshipId) {
  if (!isSupabaseConfigured || !friendshipId) {
    return { ok: false, error: supabaseConfigError || 'ID tidak valid.' };
  }
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId);

  if (error) {
    return { ok: false, error: formatFriendError(error) };
  }
  return { ok: true };
}

/**
 * Hapus teman aktif dari daftar pertemanan.
 */
export async function removeFriend(friendshipId) {
  return rejectFriendRequest(friendshipId);
}

/**
 * Berlangganan pembaruan tabel public.friendships secara Realtime untuk user terkait.
 */
export function subscribeToFriendships(username, onChange) {
  if (!isSupabaseConfigured || !username) {
    return () => {};
  }
  const lowerUser = username.toLowerCase();
  const channel = supabase
    .channel(`friendships-sync-${lowerUser}-${Math.random().toString(36).slice(2, 6)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'friendships',
      },
      (payload) => {
        const rec = payload.new || payload.old || {};
        const req = String(rec.requester_username || '').toLowerCase();
        const add = String(rec.addressee_username || '').toLowerCase();
        if (!req && !add) {
          onChange?.(payload);
          return;
        }
        if (req === lowerUser || add === lowerUser) {
          onChange?.(payload);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Berlangganan undangan Tantang PvP masuk untuk username saat berada di Menu Utama.
 */
export function subscribeToDuelInvites(username, onInvite) {
  if (!isSupabaseConfigured || !username) {
    return () => {};
  }
  const channelName = `duel-invite:${username.trim().toLowerCase()}`;
  const channel = supabase
    .channel(channelName, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'duel_challenge' }, ({ payload }) => {
      if (payload?.roomCode && payload?.fromUsername) {
        onInvite?.(payload);
      }
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Kirim undangan Tantang PvP langsung ke channel Realtime teman.
 */
export async function sendDuelInvite(
  fromUsername,
  toUsername,
  roomCode,
  mode = 'card_duel'
) {
  if (!isSupabaseConfigured || !fromUsername || !toUsername || !roomCode) {
    return { ok: false };
  }
  const channelName = `duel-invite:${toUsername.trim().toLowerCase()}`;
  const channel = supabase.channel(channelName);

  try {
    await new Promise((resolve) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve();
        }
      }, 1500);
      channel.subscribe((status) => {
        if (!settled && (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT')) {
          settled = true;
          clearTimeout(timeout);
          resolve();
        }
      });
    });

    await channel.send({
      type: 'broadcast',
      event: 'duel_challenge',
      payload: {
        fromUsername,
        toUsername,
        roomCode,
        mode,
        sentAt: Date.now(),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false };
  } finally {
    setTimeout(() => {
      supabase.removeChannel(channel);
    }, 600);
  }
}

// ==========================================
// SISTEM FRIEND DIRECT CHAT (1-ON-1)
// ==========================================

function formatChatError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    /relation .*friend_messages.* does not exist/i.test(msg) ||
    /could not find the table .*friend_messages/i.test(msg)
  ) {
    return 'Tabel friend_messages belum tersedia di Supabase. Jalankan file supabase_chat_migration.sql di Supabase SQL Editor.';
  }
  return formatSupabaseError(err);
}

/**
 * Kirim pesan langsung ke teman.
 */
export async function sendFriendMessage(senderUsername, receiverUsername, content) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: supabaseConfigError };
  }
  const sender = String(senderUsername || '').trim();
  const receiver = String(receiverUsername || '').trim();
  const cleanContent = String(content || '').trim();

  if (!sender || !receiver) {
    return { ok: false, error: 'Pengirim atau penerima tidak valid.' };
  }
  if (!cleanContent) {
    return { ok: false, error: 'Pesan tidak boleh kosong.' };
  }

  const { data, error } = await supabase
    .from('friend_messages')
    .insert({
      sender_username: sender,
      receiver_username: receiver,
      content: cleanContent,
      is_read: false,
    })
    .select('id, sender_username, receiver_username, content, is_read, created_at')
    .single();

  if (error) {
    return { ok: false, error: formatChatError(error) };
  }
  return { ok: true, message: data };
}

/**
 * Ambil riwayat percakapan 1-on-1 antara dua username.
 */
export async function getFriendConversation(usernameA, usernameB, limit = 80) {
  if (!isSupabaseConfigured || !usernameA || !usernameB) {
    return { ok: true, messages: [] };
  }
  const qA = quoteFilterValue(usernameA);
  const qB = quoteFilterValue(usernameB);

  const { data, error } = await supabase
    .from('friend_messages')
    .select('id, sender_username, receiver_username, content, is_read, created_at')
    .or(
      `and(sender_username.eq.${qA},receiver_username.eq.${qB}),and(sender_username.eq.${qB},receiver_username.eq.${qA})`
    )
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    return { ok: false, messages: [], error: formatChatError(error) };
  }

  return { ok: true, messages: data || [] };
}

/**
 * Tandai semua pesan masuk dari friendUsername ke currentUsername sebagai terbaca.
 */
export async function markMessagesAsRead(currentUsername, friendUsername) {
  if (!isSupabaseConfigured || !currentUsername || !friendUsername) {
    return { ok: true };
  }

  const { error } = await supabase
    .from('friend_messages')
    .update({ is_read: true })
    .eq('sender_username', friendUsername)
    .eq('receiver_username', currentUsername)
    .eq('is_read', false);

  if (error) {
    return { ok: false, error: formatChatError(error) };
  }
  return { ok: true };
}

/**
 * Hitung total pesan belum dibaca beserta rincian jumlah per pengirim.
 */
export async function getUnreadCount(username) {
  if (!isSupabaseConfigured || !username) {
    return { ok: true, totalUnread: 0, unreadBySender: {} };
  }

  const { data, error } = await supabase
    .from('friend_messages')
    .select('id, sender_username')
    .eq('receiver_username', username)
    .eq('is_read', false);

  if (error) {
    return {
      ok: false,
      totalUnread: 0,
      unreadBySender: {},
      error: formatChatError(error),
    };
  }

  const rows = data || [];
  const unreadBySender = {};
  rows.forEach((row) => {
    const key = String(row.sender_username || '').toLowerCase();
    if (!key) return;
    unreadBySender[key] = (unreadBySender[key] || 0) + 1;
  });

  return {
    ok: true,
    totalUnread: rows.length,
    unreadBySender,
  };
}

/**
 * Berlangganan pembaruan pesan langsung (friend_messages) secara Realtime.
 */
export function subscribeToFriendMessages(username, onMessageEvent) {
  if (!isSupabaseConfigured || !username) {
    return () => {};
  }
  const lowerUser = username.toLowerCase();
  const channel = supabase
    .channel(`friend-messages-sync-${lowerUser}-${Math.random().toString(36).slice(2, 6)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'friend_messages',
      },
      (payload) => {
        const rec = payload.new || payload.old || {};
        const sender = String(rec.sender_username || '').toLowerCase();
        const receiver = String(rec.receiver_username || '').toLowerCase();
        if (!sender && !receiver) {
          onMessageEvent?.(payload);
          return;
        }
        if (sender === lowerUser || receiver === lowerUser) {
          onMessageEvent?.(payload);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ==========================================
// RIWAYAT SUMMON (SUMMON HISTORY TABLE)
// ==========================================

function getLocalSummonHistory(username) {
  if (typeof window === 'undefined' || !username) return [];
  try {
    const key = `${SUMMON_HISTORY_KEY_PREFIX}${String(username).trim().toLowerCase()}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    return normalizeSummonHistory(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveLocalSummonHistory(username, entries) {
  if (typeof window === 'undefined' || !username) return [];
  const normalized = normalizeSummonHistory(entries);
  try {
    const key = `${SUMMON_HISTORY_KEY_PREFIX}${String(username).trim().toLowerCase()}`;
    window.localStorage.setItem(key, JSON.stringify(normalized));
  } catch {
    // Abaikan quota storage error
  }
  return normalized;
}

export function appendLocalSummonHistory(username, newEntries = []) {
  const existing = getLocalSummonHistory(username);
  return saveLocalSummonHistory(username, [...(newEntries || []), ...existing]);
}

/**
 * Mencatat hasil 1x / 10x Summon ke localStorage + tabel public.summon_history di Supabase.
 */
export async function insertSummonHistoryRecords(username, entries = []) {
  const cleanUsername = String(username || '').trim();
  const normalizedEntries = normalizeSummonHistory(entries);
  if (!cleanUsername || normalizedEntries.length === 0) {
    return { ok: false, error: 'Data summon tidak lengkap.' };
  }

  appendLocalSummonHistory(cleanUsername, normalizedEntries);

  if (!isSupabaseConfigured) {
    return { ok: false, error: supabaseConfigError, localOnly: true };
  }

  const fullRows = normalizedEntries.map((entry) => ({
    username: cleanUsername,
    banner_name: entry.bannerName || entry.banner_name || 'Standard Banner',
    character_id: entry.characterId || entry.character_id || null,
    character_name: entry.characterName || entry.character_name || entry.name || 'Unknown',
    rarity: entry.rarity || 'B',
    pity_count: Number(entry.pityCount ?? entry.pity_count ?? 0),
    ticket_type: entry.ticketType || entry.ticket_type || 'f2p',
    is_new: Boolean(entry.isNew ?? entry.is_new),
    is_duplicate: Boolean(entry.isDuplicate ?? entry.is_duplicate),
    created_at: entry.createdAt || entry.created_at || new Date().toISOString(),
  }));

  let { data, error } = await supabase
    .from('summon_history')
    .insert(fullRows)
    .select('*');

  if (error && isMissingColumnError(error)) {
    const coreRows = fullRows.map((r) => ({
      username: r.username,
      banner_name: r.banner_name,
      character_id: r.character_id,
      character_name: r.character_name,
      rarity: r.rarity,
      pity_count: r.pity_count,
      created_at: r.created_at,
    }));
    const retryRes = await supabase
      .from('summon_history')
      .insert(coreRows)
      .select('*');
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    console.error('[Supabase] Gagal menyimpan summon_history:', error);
    return { ok: false, error: formatSupabaseError(error) };
  }

  return { ok: true, rows: normalizeSummonHistory(data || []) };
}

/**
 * Mengambil riwayat Summon pemain dari tabel summon_history Supabase (fallback localStorage), urut dari terbaru.
 */
export async function fetchSummonHistory(username, fallbackHistory = []) {
  const cleanUsername = String(username || '').trim();
  const localMerged = normalizeSummonHistory([
    ...getLocalSummonHistory(cleanUsername),
    ...(Array.isArray(fallbackHistory) ? fallbackHistory : []),
  ]);

  if (!isSupabaseConfigured || !cleanUsername) {
    return { ok: true, history: localMerged, source: 'local' };
  }

  let { data, error } = await supabase
    .from('summon_history')
    .select('*')
    .eq('username', cleanUsername)
    .order('created_at', { ascending: false })
    .limit(100);

  if (!error && (!data || data.length === 0)) {
    const ciRes = await supabase
      .from('summon_history')
      .select('*')
      .ilike('username', cleanUsername)
      .order('created_at', { ascending: false })
      .limit(100);
    data = ciRes.data;
    error = ciRes.error;
  }

  if (error) {
    console.error('[Supabase] Gagal memuat summon_history (gunakan fallback lokal):', error);
    return { ok: false, history: localMerged, source: 'local', error: formatSupabaseError(error) };
  }

  const remoteRows = normalizeSummonHistory(data || []);
  if (remoteRows.length > 0) {
    saveLocalSummonHistory(cleanUsername, remoteRows);
    return { ok: true, history: remoteRows, source: 'supabase' };
  }

  return { ok: true, history: localMerged, source: 'local' };
}
