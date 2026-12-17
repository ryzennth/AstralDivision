import {
  CHARACTER_MAP,
  STANDARD_S_POOL,
  STARTER_CHARACTER_IDS,
  getCharacterById,
} from '../data/characters.js';
import { SKIN_MAP, getSkinById } from '../data/skins.js';

export const APP_VERSION_LABEL = 'v1.5';
export const BANNER_DURATION_BADGE = 'PERMANENT // PRE-RELEASE';
export const EVENT_TITLE = 'Exorcist x Sorcerer';
export const EVENT_DURATION_DAYS = 40;
export const EVENT_START_ISO = '2026-12-16T00:00:00+07:00';
export const EVENT_END_MS =
  Date.parse(EVENT_START_ISO) + EVENT_DURATION_DAYS * 24 * 60 * 60 * 1000;

export const DUEL_REWARD_AI_SHARDS = 100;
export const DUEL_REWARD_PVP_SHARDS = 135;
export const TICKET_COST_SHARDS = 160;
export const TICKET_COST_PRISMS = 160;
export const F2P_S_RATE = 0.016; // 1.6%
export const PAID_S_RATE = 0.066; // 6.6% (1.6% + 5%)
export const HARD_PITY = 90;
export const DUPLICATE_S_SHARD_BONUS = 320;

export const PRISM_TOPUP_PACKAGES = [
  {
    id: 'prism_60',
    name: 'Astral Spark Pouch',
    prisms: 60,
    priceLabel: 'Rp 15.000',
    tag: 'Starter Pack',
  },
  {
    id: 'prism_300',
    name: 'Outer Rift Supply',
    prisms: 300,
    priceLabel: 'Rp 75.000',
    tag: '2 Paid Pulls',
  },
  {
    id: 'prism_980',
    name: 'Sorcerer Resonance Box',
    prisms: 980,
    priceLabel: 'Rp 149.000',
    tag: 'Popular · 6+ Paid Pulls',
  },
  {
    id: 'prism_1980',
    name: 'Domain Expansion Vault',
    prisms: 1980,
    priceLabel: 'Rp 289.000',
    tag: '12+ Paid Pulls',
  },
  {
    id: 'prism_6480',
    name: 'Sovereign Treasury',
    prisms: 6480,
    priceLabel: 'Rp 899.000',
    tag: 'Best Value · 40+ Paid Pulls',
  },
];

export const TOPUP_PACKAGES = PRISM_TOPUP_PACKAGES;

export const SHARD_TOPUP_PACKAGES = [
  {
    id: 'shard_500',
    name: 'Fragment Cache',
    shards: 500,
    priceLabel: 'Gratis (Dummy)',
    tag: '3+ F2P Pulls',
  },
  {
    id: 'shard_1200',
    name: 'Division Supply',
    shards: 1200,
    priceLabel: 'Gratis (Dummy)',
    tag: '7+ F2P Pulls',
  },
  {
    id: 'shard_3000',
    name: 'Tactical Reserve',
    shards: 3000,
    priceLabel: 'Gratis (Dummy)',
    tag: 'Popular · 18+ F2P Pulls',
  },
  {
    id: 'shard_6500',
    name: 'Astral Conduit Crate',
    shards: 6500,
    priceLabel: 'Gratis (Dummy)',
    tag: '40+ F2P Pulls',
  },
  {
    id: 'shard_15000',
    name: 'Eclipsed Vault',
    shards: 15000,
    priceLabel: 'Gratis (Dummy)',
    tag: 'Best Value · 93+ F2P Pulls',
  },
];

export const TICKET_TOPUP_BUNDLES = [
  { qty: 1, label: '+1 Ticket' },
  { qty: 5, label: '+5 Tickets' },
  { qty: 10, label: '+10 Tickets' },
  { qty: 25, label: '+25 Tickets' },
];

export const BANNERS = [
  {
    id: 'limited_khufra',
    name: 'Limited Banner — Khufra',
    shortTitle: 'Khufra',
    subtitle: 'Volcanic Overlord • Vanguard S-Limited',
    type: 'limited',
    featuredId: 'khufra',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#ea580c',
    secondaryHex: '#facc15',
    desc: "Rate-Up S-Limited Khufra - Volcanic Overlord (Vanguard Frontline — Tyrant's Revenge & Tyrant's Rage). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.",
  },
  {
    id: 'limited_nolan',
    name: 'Limited Banner — Nolan',
    shortTitle: 'Nolan',
    subtitle: 'Multiverse Sea Navigator • Executor S-Limited',
    type: 'limited',
    featuredId: 'nolan',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#06b6d4',
    secondaryHex: '#818cf8',
    desc: 'Rate-Up S-Limited Nolan - Multiverse Sea Navigator (Class Executor — Dimensional Slash, Expansion Gauge & Fracture: Nexus). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_saitama',
    name: 'Limited Banner — Saitama',
    shortTitle: 'Saitama',
    subtitle: 'One-Punch Anomaly • Executor S-Limited',
    type: 'limited',
    featuredId: 'saitama',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#dc2626',
    secondaryHex: '#facc15',
    desc: 'Rate-Up S-Limited Saitama (Class Executor — Execution Instinct 25% EXECUTE! pada HP <35%). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_garou',
    name: 'Limited Banner — Cosmic Garou',
    shortTitle: 'Cosmic Garou',
    subtitle: 'Awakened Cosmic Fear • Executor S-Limited',
    type: 'limited',
    featuredId: 'cosmic-garou',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#6366f1',
    secondaryHex: '#c084fc',
    desc: 'Rate-Up S-Limited Cosmic Garou (Class Executor — AoE Nuclear Fission & Gamma Ray Burst). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_han',
    name: 'Limited Banner — Han',
    shortTitle: 'Han',
    subtitle: 'Eternal Guardian • Astral Division Limited',
    type: 'limited',
    featuredId: 'han',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#6366f1',
    secondaryHex: '#f59e0b',
    desc: 'Rate-Up S-Limited Han (Eternal Guardian). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_dal',
    name: 'Limited Banner — Date A Live',
    shortTitle: 'Date A Live',
    subtitle: 'Another Dimension • 4 Spirits Limited',
    type: 'limited',
    featuredId: 'kurumi',
    featuredIds: ['kurumi', 'mio', 'origami', 'tohka'],
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#a855f7',
    secondaryHex: '#f43f5e',
    desc: 'Rate-Up S-Limited Spirit (Kurumi, Mio, Origami, atau Tohka). Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_sukuna',
    name: 'Limited Banner — Ryomen Sukuna',
    shortTitle: 'Sukuna',
    subtitle: 'King of Curses • Outer Rift Limited',
    type: 'limited',
    featuredId: 'sukuna',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#dc2626',
    secondaryHex: '#f43f5e',
    desc: 'Rate-Up S-Limited Ryomen Sukuna. Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'limited_gojo',
    name: 'Limited Banner — Gojo Satoru',
    shortTitle: 'Gojo Satoru',
    subtitle: 'The Honored Anomaly • Outer Rift Limited',
    type: 'limited',
    featuredId: 'gojo',
    durationBadge: BANNER_DURATION_BADGE,
    accentHex: '#3b82f6',
    secondaryHex: '#38bdf8',
    desc: 'Rate-Up S-Limited Gojo Satoru. Pity 90 & status Rate Off/On dibagikan ke seluruh Limited Banner.',
  },
  {
    id: 'standard_astral',
    name: 'Standard Banner — Astral Division',
    shortTitle: 'Standard OG',
    subtitle: '11 Karakter S-Standard Astral Division',
    type: 'standard',
    featuredId: null,
    durationBadge: 'PERMANENT STANDARD POOL',
    accentHex: '#eab308',
    secondaryHex: '#38bdf8',
    desc: 'Pool permanen berisi 11 Karakter OG Astral Division (Riku, Hannah, Rihan, Arthur, Laura, Kaito, Reina, Damian, Aileen, Karin, Ryan). Jaminan S-Rank pada Pity 90.',
  },
];

export const EVENT_QUESTS_CONFIG = [
  {
    key: 'duelsPlayed',
    title: 'Pertempuran Lintas Dimensi',
    desc: 'Selesaikan 5 Duel (Solo VS AI atau PvP).',
    target: 5,
  },
  {
    key: 'ogWins',
    title: 'Tekad Divisi Astral',
    desc: 'Menangkan 3 Duel dengan minimal 1 Karakter OG Astral Division di squad.',
    target: 3,
  },
  {
    key: 'ultimatesUsed',
    title: 'Pelepasan Domain',
    desc: 'Aktifkan Ultimate sebanyak 5 kali di dalam duel.',
    target: 5,
  },
  {
    key: 'pvpOrHardWins',
    title: 'Ujian Penyihir Tertinggi',
    desc: 'Menangkan 1 Duel PvP atau Solo VS AI (Hard Mode).',
    target: 1,
  },
];

export function getBannerById(bannerId) {
  return BANNERS.find((b) => b.id === bannerId) || BANNERS[0];
}

export function getEventCountdown(nowMs = Date.now()) {
  const maxMs = EVENT_DURATION_DAYS * 24 * 60 * 60 * 1000;
  const rawDiff = EVENT_END_MS - nowMs;
  const remainingMs = Math.max(0, Math.min(maxMs, rawDiff));
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    ended: rawDiff <= 0,
  };
}

export function createDefaultEventQuests() {
  return {
    duelsPlayed: 0,
    ogWins: 0,
    ultimatesUsed: 0,
    pvpOrHardWins: 0,
    mahoragaClaimed: false,
  };
}

export function normalizeOwnedCharacters(rawOwned) {
  const set = new Set(STARTER_CHARACTER_IDS);
  if (Array.isArray(rawOwned)) {
    rawOwned.forEach((id) => {
      if (typeof id === 'string' && CHARACTER_MAP[id]) {
        set.add(id);
      }
    });
  }
  return Array.from(set);
}

export function normalizeEventQuests(rawQuests) {
  const base = createDefaultEventQuests();
  if (!rawQuests || typeof rawQuests !== 'object') return base;
  return {
    duelsPlayed: Math.max(0, Number(rawQuests.duelsPlayed || 0)),
    ogWins: Math.max(0, Number(rawQuests.ogWins || 0)),
    ultimatesUsed: Math.max(0, Number(rawQuests.ultimatesUsed || 0)),
    pvpOrHardWins: Math.max(0, Number(rawQuests.pvpOrHardWins || 0)),
    mahoragaClaimed: Boolean(rawQuests.mahoragaClaimed),
  };
}

export function normalizeOwnedSkins(rawSkins) {
  if (!Array.isArray(rawSkins)) return [];
  const set = new Set();
  rawSkins.forEach((id) => {
    if (typeof id === 'string' && SKIN_MAP[id]) {
      set.add(id);
    }
  });
  return Array.from(set);
}

export function normalizeEquippedSkins(rawEquipped, ownedSkins = []) {
  if (!rawEquipped || typeof rawEquipped !== 'object') return {};
  const ownedSet = new Set(ownedSkins);
  const out = {};
  Object.entries(rawEquipped).forEach(([charId, skinId]) => {
    const skin = getSkinById(skinId);
    if (skin && skin.characterId === charId && ownedSet.has(skinId)) {
      out[charId] = skinId;
    }
  });
  return out;
}

export function normalizeLineup5v5(rawLineup5v5, ownedCharacters = STARTER_CHARACTER_IDS) {
  const ownedSet = new Set(ownedCharacters);
  if (Array.isArray(rawLineup5v5)) {
    const out = [];
    rawLineup5v5.forEach((id) => {
      if (typeof id === 'string' && ownedSet.has(id) && !out.includes(id) && out.length < 5) {
        out.push(id);
      }
    });
    return out;
  }
  return Array.from(ownedSet).slice(0, 5);
}

export function normalizeShowcaseCharacters(rawShowcase, ownedCharacters = STARTER_CHARACTER_IDS) {
  const ownedSet = new Set(ownedCharacters);
  const out = [];
  if (Array.isArray(rawShowcase)) {
    rawShowcase.forEach((id) => {
      if (typeof id === 'string' && ownedSet.has(id) && !out.includes(id) && out.length < 4) {
        out.push(id);
      }
    });
  }
  if (out.length === 0) {
    return STARTER_CHARACTER_IDS.filter((id) => ownedSet.has(id)).slice(0, 4);
  }
  return out;
}

export function normalizeMatchHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory.slice(0, 20);
}

export function normalizeSummonHistoryEntry(raw = {}, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const createdAt =
    raw.createdAt ||
    raw.created_at ||
    raw.pulledAt ||
    raw.pulled_at ||
    new Date(0).toISOString();
  const rarity = ['S', 'A', 'B'].includes(raw.rarity) ? raw.rarity : 'B';
  const charId =
    raw.characterId ||
    raw.character_id ||
    raw.charId ||
    (rarity === 'A' ? 'astral-resonance-core' : rarity === 'B' ? 'cursed-seal-fragment' : null);
  const charName =
    raw.characterName ||
    raw.character_name ||
    raw.name ||
    (rarity === 'A' ? 'Astral Resonance Core' : 'Cursed Seal Fragment');
  const bannerName = raw.bannerName || raw.banner_name || 'Standard Banner';
  const pityCount = Math.max(0, Number(raw.pityCount ?? raw.pity_count ?? 0));
  const id =
    raw.id ||
    `pull-${createdAt}-${charId || charName}-${pityCount}-${idx}`;

  return {
    id,
    username: raw.username || '',
    bannerName,
    banner_name: bannerName,
    characterId: charId,
    character_id: charId,
    characterName: charName,
    character_name: charName,
    name: charName,
    rarity,
    pityCount,
    pity_count: pityCount,
    ticketType: raw.ticketType || raw.ticket_type || 'f2p',
    isNew: Boolean(raw.isNew ?? raw.is_new),
    isDuplicate: Boolean(raw.isDuplicate ?? raw.is_duplicate),
    createdAt,
    created_at: createdAt,
    pulledAt: createdAt,
  };
}

export function normalizeSummonHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const normalized = rawHistory
    .map((item, idx) => normalizeSummonHistoryEntry(item, idx))
    .filter(Boolean);
  normalized.sort((a, b) => {
    const ta = Date.parse(a.createdAt || 0) || 0;
    const tb = Date.parse(b.createdAt || 0) || 0;
    return tb - ta;
  });
  return normalized.slice(0, 100);
}

export function createDefaultTeamPresets(ownedCharacters = STARTER_CHARACTER_IDS) {
  const ownedSet = new Set(ownedCharacters);
  const starterIds = STARTER_CHARACTER_IDS.filter((id) => ownedSet.has(id)).slice(0, 4);
  return [
    { id: 'preset_1', name: 'Preset 1', ids: starterIds },
    { id: 'preset_2', name: 'Preset 2', ids: [] },
    { id: 'preset_3', name: 'Preset 3', ids: [] },
  ];
}

export function normalizeTeamPresets(rawPresets, ownedCharacters = STARTER_CHARACTER_IDS) {
  const defaults = createDefaultTeamPresets(ownedCharacters);
  if (!Array.isArray(rawPresets) || rawPresets.length === 0) return defaults;
  const ownedSet = new Set(ownedCharacters);

  return defaults.map((def, idx) => {
    const incoming = rawPresets[idx];
    if (!incoming || typeof incoming !== 'object') return def;
    const rawName = String(incoming.name || def.name).trim().slice(0, 18);
    const ids = Array.isArray(incoming.ids)
      ? Array.from(
          new Set(
            incoming.ids.filter(
              (id) => typeof id === 'string' && ownedSet.has(id) && CHARACTER_MAP[id]
            )
          )
        ).slice(0, 4)
      : def.ids;
    return {
      id: def.id,
      name: rawName || def.name,
      ids,
    };
  });
}

export function createDefaultProgression() {
  return {
    astralShards: 0,
    astralPrisms: 0,
    f2pTickets: 0,
    paidTickets: 0,
    ownedCharacters: [...STARTER_CHARACTER_IDS],
    pityCounter: 0,
    standardPityCounter: 0,
    isGuaranteed: false,
    eventQuests: createDefaultEventQuests(),
    ownedSkins: [],
    equippedSkins: {},
    profileAvatar: STARTER_CHARACTER_IDS[0],
    profileBanner: STARTER_CHARACTER_IDS[0],
    showcaseCharacters: [...STARTER_CHARACTER_IDS],
    teamPresets: createDefaultTeamPresets([...STARTER_CHARACTER_IDS]),
    lineup5v5: [...STARTER_CHARACTER_IDS].slice(0, 5),
    matchHistory: [],
    summonHistory: [],
  };
}

export function normalizeProgression(raw = {}) {
  const ownedCharacters = normalizeOwnedCharacters(
    raw.ownedCharacters ?? raw.owned_characters
  );
  const ownedSkins = normalizeOwnedSkins(raw.ownedSkins ?? raw.owned_skins);
  const equippedSkins = normalizeEquippedSkins(
    raw.equippedSkins ?? raw.equipped_skins,
    ownedSkins
  );
  const rawAvatar = raw.profileAvatar ?? raw.profile_avatar;
  const rawBanner = raw.profileBanner ?? raw.profile_banner;

  return {
    astralShards: Math.max(0, Number(raw.astralShards ?? raw.astral_shards ?? 0) || 0),
    astralPrisms: Math.max(0, Number(raw.astralPrisms ?? raw.astral_prisms ?? 0) || 0),
    f2pTickets: Math.max(
      0,
      Number(raw.f2pTickets ?? raw.f2p_tickets ?? raw.tickets ?? 0) || 0
    ),
    paidTickets: Math.max(0, Number(raw.paidTickets ?? raw.paid_tickets ?? 0) || 0),
    ownedCharacters,
    pityCounter: Math.max(
      0,
      Math.min(HARD_PITY - 1, Number(raw.pityCounter ?? raw.pity_counter ?? 0))
    ),
    standardPityCounter: Math.max(
      0,
      Math.min(
        HARD_PITY - 1,
        Number(raw.standardPityCounter ?? raw.standard_pity_counter ?? 0)
      )
    ),
    isGuaranteed: Boolean(raw.isGuaranteed ?? raw.is_guaranteed ?? false),
    eventQuests: normalizeEventQuests(raw.eventQuests ?? raw.event_quests),
    ownedSkins,
    equippedSkins,
    profileAvatar:
      typeof rawAvatar === 'string' && rawAvatar.trim()
        ? rawAvatar.trim()
        : STARTER_CHARACTER_IDS[0],
    profileBanner:
      typeof rawBanner === 'string' && rawBanner.trim()
        ? rawBanner.trim()
        : STARTER_CHARACTER_IDS[0],
    showcaseCharacters: normalizeShowcaseCharacters(
      raw.showcaseCharacters ?? raw.showcase_characters,
      ownedCharacters
    ),
    teamPresets: normalizeTeamPresets(
      raw.teamPresets ?? raw.team_presets,
      ownedCharacters
    ),
    lineup5v5: normalizeLineup5v5(
      raw.lineup5v5 ?? raw.lineup_5v5,
      ownedCharacters
    ),
    matchHistory: normalizeMatchHistory(raw.matchHistory ?? raw.match_history),
    summonHistory: normalizeSummonHistory(raw.summonHistory ?? raw.summon_history),
  };
}

/**
 * Tukar Astral Shard -> F2P Ticket atau Astral Prism -> Paid Ticket (160 per tiket).
 */
export function exchangeTickets(progression, ticketType, quantity = 1) {
  const cleanQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const next = normalizeProgression(progression);

  if (ticketType === 'f2p') {
    const cost = TICKET_COST_SHARDS * cleanQty;
    if (next.astralShards < cost) {
      return {
        ok: false,
        error: `Astral Shard tidak cukup (butuh ${cost}, tersedia ${next.astralShards}).`,
      };
    }
    next.astralShards -= cost;
    next.f2pTickets += cleanQty;
    return { ok: true, nextProgression: next, spent: cost, gained: cleanQty };
  }

  if (ticketType === 'paid') {
    const cost = TICKET_COST_PRISMS * cleanQty;
    if (next.astralPrisms < cost) {
      return {
        ok: false,
        error: `Astral Prism tidak cukup (butuh ${cost}, tersedia ${next.astralPrisms}).`,
      };
    }
    next.astralPrisms -= cost;
    next.paidTickets += cleanQty;
    return { ok: true, nextProgression: next, spent: cost, gained: cleanQty };
  }

  return { ok: false, error: 'Jenis tiket tidak valid.' };
}

/**
 * Dummy Top-Up instan untuk Astral Prism.
 */
export function grantDummyTopUp(progression, packageId) {
  const pkg = PRISM_TOPUP_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    return { ok: false, error: 'Paket Top-Up tidak ditemukan.' };
  }
  const next = normalizeProgression(progression);
  next.astralPrisms = Math.max(0, next.astralPrisms + pkg.prisms);
  return { ok: true, nextProgression: next, package: pkg };
}

/**
 * Dummy Top-Up instan untuk Astral Shard.
 */
export function grantShardTopUp(progression, packageId) {
  const pkg = SHARD_TOPUP_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    return { ok: false, error: 'Paket Astral Shard tidak ditemukan.' };
  }
  const next = normalizeProgression(progression);
  next.astralShards = Math.max(0, next.astralShards + pkg.shards);
  return { ok: true, nextProgression: next, package: pkg };
}

function pickFeaturedFromBanner(banner) {
  if (Array.isArray(banner.featuredIds) && banner.featuredIds.length > 0) {
    const id =
      banner.featuredIds[Math.floor(Math.random() * banner.featuredIds.length)];
    return getCharacterById(id);
  }
  return getCharacterById(banner.featuredId);
}

/**
 * Eksekusi gacha pull (1x atau 10x) dengan F2P Ticket (1.6%) atau Paid Ticket (6.6%),
 * Hard Pity 90, 50/50 Rate Off -> Rate On, serta konversi duplikat +320 Astral Shard.
 */
export function performBannerSummon(
  progression,
  bannerId,
  ticketType = 'f2p',
  count = 1,
  username = ''
) {
  const banner = getBannerById(bannerId);
  const pullCount = count === 10 ? 10 : 1;
  const next = normalizeProgression(progression);

  if (ticketType === 'f2p') {
    if (next.f2pTickets < pullCount) {
      return {
        ok: false,
        error: `F2P Ticket tidak cukup (butuh ${pullCount}, tersedia ${next.f2pTickets}).`,
      };
    }
    next.f2pTickets -= pullCount;
  } else if (ticketType === 'paid') {
    if (next.paidTickets < pullCount) {
      return {
        ok: false,
        error: `Paid Ticket tidak cukup (butuh ${pullCount}, tersedia ${next.paidTickets}).`,
      };
    }
    next.paidTickets -= pullCount;
  } else {
    return { ok: false, error: 'Jenis tiket tidak valid.' };
  }

  const sRate = ticketType === 'paid' ? PAID_S_RATE : F2P_S_RATE;
  const ownedSet = new Set(next.ownedCharacters);
  const results = [];
  let totalDuplicateShards = 0;

  let currentPity =
    banner.type === 'limited' ? next.pityCounter : next.standardPityCounter;
  let guaranteed = next.isGuaranteed;

  for (let i = 0; i < pullCount; i += 1) {
    const attemptPity = currentPity + 1;
    const hitPity = attemptPity >= HARD_PITY;
    const isSRank = hitPity || Math.random() < sRate;

    if (isSRank) {
      currentPity = 0;
      let pulledChar = null;
      let isRateOff = false;
      let wasGuaranteed = false;

      if (banner.type === 'limited') {
        if (guaranteed) {
          pulledChar = pickFeaturedFromBanner(banner);
          wasGuaranteed = true;
          isRateOff = false;
          guaranteed = false;
        } else {
          const won5050 = Math.random() < 0.5;
          if (won5050) {
            pulledChar = pickFeaturedFromBanner(banner);
            isRateOff = false;
          } else {
            pulledChar =
              STANDARD_S_POOL[Math.floor(Math.random() * STANDARD_S_POOL.length)];
            isRateOff = true;
            guaranteed = true; // Rate On aktif untuk S-Rank Limited berikutnya
          }
        }
      } else {
        pulledChar =
          STANDARD_S_POOL[Math.floor(Math.random() * STANDARD_S_POOL.length)];
      }

      const isDuplicate = ownedSet.has(pulledChar.id);
      if (isDuplicate) {
        next.astralShards += DUPLICATE_S_SHARD_BONUS;
        totalDuplicateShards += DUPLICATE_S_SHARD_BONUS;
      } else {
        ownedSet.add(pulledChar.id);
      }

      results.push({
        id: `pull-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        rarity: 'S',
        character: pulledChar,
        isNew: !isDuplicate,
        isDuplicate,
        shardBonus: isDuplicate ? DUPLICATE_S_SHARD_BONUS : 0,
        isRateOff,
        wasGuaranteed,
        pityTriggered: hitPity,
        pityCount: attemptPity,
        pullNumberInBatch: i + 1,
      });
    } else {
      currentPity = attemptPity;
      const isARank = Math.random() < 0.22;
      results.push({
        id: `pull-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        rarity: isARank ? 'A' : 'B',
        itemName: isARank ? 'Astral Resonance Core' : 'Cursed Seal Fragment',
        character: null,
        isNew: false,
        isDuplicate: false,
        shardBonus: 0,
        isRateOff: false,
        wasGuaranteed: false,
        pityTriggered: false,
        pityCount: attemptPity,
        pullNumberInBatch: i + 1,
      });
    }
  }

  next.ownedCharacters = Array.from(ownedSet);
  if (banner.type === 'limited') {
    next.pityCounter = currentPity;
    next.isGuaranteed = guaranteed;
  } else {
    next.standardPityCounter = currentPity;
  }

  const baseMs = Date.now();
  const cleanUsername = String(username || progression?.username || '').trim();
  const resolvedBannerName = banner.name || banner.shortTitle || 'Standard Banner';
  const newSummonEntries = results.map((r, idx) => {
    const createdAt = new Date(baseMs + idx).toISOString();
    const characterId =
      r.character?.id ||
      (r.rarity === 'A' ? 'astral-resonance-core' : 'cursed-seal-fragment');
    const characterName = r.character?.name || r.itemName;
    return normalizeSummonHistoryEntry(
      {
        id: r.id,
        username: cleanUsername,
        bannerName: resolvedBannerName,
        characterId,
        characterName,
        rarity: r.rarity,
        pityCount: r.pityCount,
        ticketType,
        isNew: r.isNew,
        isDuplicate: r.isDuplicate,
        createdAt,
      },
      idx
    );
  });
  next.summonHistory = normalizeSummonHistory([
    ...newSummonEntries.slice().reverse(),
    ...(next.summonHistory || []),
  ]);

  return {
    ok: true,
    nextProgression: next,
    results,
    summonEntries: newSummonEntries.slice().reverse(),
    totalDuplicateShards,
    banner,
    ticketType,
  };
}

/**
 * Beli Alt Skin kosmetik dengan Astral Prism (tidak mewajibkan karakter dasar sudah dimiliki).
 */
export function buySkinWithPrisms(progression, skinId) {
  const skin = getSkinById(skinId);
  if (!skin) {
    return { ok: false, error: 'Skin tidak ditemukan.' };
  }
  const next = normalizeProgression(progression);
  if (next.ownedSkins.includes(skin.id)) {
    return { ok: false, error: 'Skin ini sudah kamu miliki.' };
  }
  if (next.astralPrisms < skin.pricePrisms) {
    return {
      ok: false,
      error: `Astral Prism tidak cukup (butuh ${skin.pricePrisms}, tersedia ${next.astralPrisms}).`,
    };
  }
  next.astralPrisms -= skin.pricePrisms;
  next.ownedSkins = [...next.ownedSkins, skin.id];
  // Pasang otomatis jika belum ada skin lain yang terpasang di karakter tersebut
  if (!next.equippedSkins[skin.characterId]) {
    next.equippedSkins = { ...next.equippedSkins, [skin.characterId]: skin.id };
  }
  return { ok: true, nextProgression: next, skin };
}

/**
 * Equip atau Unequip skin yang sudah dimiliki.
 */
export function toggleEquipSkin(progression, skinId) {
  const skin = getSkinById(skinId);
  if (!skin) {
    return { ok: false, error: 'Skin tidak ditemukan.' };
  }
  const next = normalizeProgression(progression);
  if (!next.ownedSkins.includes(skin.id)) {
    return { ok: false, error: 'Kamu belum memiliki skin ini.' };
  }
  const isCurrentlyEquipped = next.equippedSkins[skin.characterId] === skin.id;
  const updatedEquipped = { ...next.equippedSkins };
  if (isCurrentlyEquipped) {
    delete updatedEquipped[skin.characterId];
  } else {
    updatedEquipped[skin.characterId] = skin.id;
  }
  next.equippedSkins = updatedEquipped;
  return { ok: true, nextProgression: next, equipped: !isCurrentlyEquipped, skin };
}

/**
 * Pasang skin spesifik atau kembalikan ke tampilan Default (skinId = null) untuk 1 karakter.
 */
export function selectCharacterSkin(progression, characterId, skinId = null) {
  const next = normalizeProgression(progression);
  const updatedEquipped = { ...next.equippedSkins };

  if (!skinId) {
    delete updatedEquipped[characterId];
    next.equippedSkins = updatedEquipped;
    return { ok: true, nextProgression: next, equippedSkinId: null };
  }

  const skin = getSkinById(skinId);
  if (!skin || skin.characterId !== characterId) {
    return { ok: false, error: 'Skin tidak cocok dengan karakter.' };
  }
  if (!next.ownedSkins.includes(skin.id)) {
    return { ok: false, error: 'Kamu belum memiliki skin ini.' };
  }
  updatedEquipped[characterId] = skin.id;
  next.equippedSkins = updatedEquipped;
  return { ok: true, nextProgression: next, equippedSkinId: skin.id, skin };
}

/**
 * Simpan atau ubah nama Team Preset (3 slot).
 */
export function saveTeamPresetSlot(progression, presetIndex, { name, ids } = {}) {
  const next = normalizeProgression(progression);
  const idx = Math.max(0, Math.min(2, Number(presetIndex) || 0));
  const ownedSet = new Set(next.ownedCharacters);
  const current = next.teamPresets[idx] || {
    id: `preset_${idx + 1}`,
    name: `Preset ${idx + 1}`,
    ids: [],
  };
  const cleanName =
    typeof name === 'string' && name.trim()
      ? name.trim().slice(0, 18)
      : current.name;
  const cleanIds = Array.isArray(ids)
    ? Array.from(new Set(ids.filter((id) => ownedSet.has(id) && CHARACTER_MAP[id]))).slice(0, 4)
    : current.ids;

  const updatedPresets = next.teamPresets.map((preset, i) =>
    i === idx ? { ...preset, name: cleanName, ids: cleanIds } : preset
  );
  next.teamPresets = updatedPresets;
  return { ok: true, nextProgression: next, preset: updatedPresets[idx] };
}

/**
 * Perbarui kustomisasi Profil (Avatar 1:1, Banner 16:9, & 4-Slot Showcase).
 */
export function updatePlayerProfileCustomization(
  progression,
  { profileAvatar, profileBanner, showcaseCharacters }
) {
  const next = normalizeProgression(progression);
  if (typeof profileAvatar === 'string' && profileAvatar.trim()) {
    next.profileAvatar = profileAvatar.trim();
  }
  if (typeof profileBanner === 'string' && profileBanner.trim()) {
    next.profileBanner = profileBanner.trim();
  }
  if (Array.isArray(showcaseCharacters)) {
    next.showcaseCharacters = normalizeShowcaseCharacters(
      showcaseCharacters,
      next.ownedCharacters
    );
  }
  return { ok: true, nextProgression: next };
}

export function areAllEventQuestsComplete(eventQuests) {
  const q = normalizeEventQuests(eventQuests);
  return EVENT_QUESTS_CONFIG.every((item) => q[item.key] >= item.target);
}

/**
 * Klaim Mahoraga (S-Limited) gratis setelah seluruh misi Event Quest selesai.
 */
export function claimMahoragaReward(progression) {
  const next = normalizeProgression(progression);
  if (next.eventQuests.mahoragaClaimed) {
    return { ok: false, error: 'Mahoraga sudah pernah diklaim.' };
  }
  if (!areAllEventQuestsComplete(next.eventQuests)) {
    return { ok: false, error: 'Selesaikan semua misi Event Quest terlebih dahulu.' };
  }

  const alreadyOwned = next.ownedCharacters.includes('mahoraga');
  let shardBonus = 0;
  if (alreadyOwned) {
    next.astralShards += DUPLICATE_S_SHARD_BONUS;
    shardBonus = DUPLICATE_S_SHARD_BONUS;
  } else {
    next.ownedCharacters = [...next.ownedCharacters, 'mahoraga'];
  }
  next.eventQuests.mahoragaClaimed = true;

  return {
    ok: true,
    nextProgression: next,
    alreadyOwned,
    shardBonus,
  };
}

/**
 * Hitung reward Astral Shard & progres Event Quest setelah duel selesai.
 */
export function applyMatchRewardsToProgression(
  progression,
  {
    mode = 'solo',
    didWin = false,
    isDraw = false,
    aiDifficulty = 'normal',
    usedOgChar = false,
    ultimatesUsed = 0,
    opponentName = 'Enemy AI',
    rounds = 1,
    playerTeamIds = [],
  }
) {
  const next = normalizeProgression(progression);
  const shardsEarned =
    didWin && !isDraw
      ? mode === 'pvp'
        ? DUEL_REWARD_PVP_SHARDS
        : DUEL_REWARD_AI_SHARDS
      : 0;

  next.astralShards += shardsEarned;
  next.eventQuests.duelsPlayed += 1;
  next.eventQuests.ultimatesUsed += Math.max(0, Number(ultimatesUsed || 0));

  if (didWin && !isDraw) {
    if (usedOgChar) {
      next.eventQuests.ogWins += 1;
    }
    if (mode === 'pvp' || aiDifficulty === 'hard') {
      next.eventQuests.pvpOrHardWins += 1;
    }
  }

  const matchEntry = {
    id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mode,
    aiDifficulty,
    opponentName: opponentName || (mode === 'pvp' ? 'Lawan PvP' : 'Enemy AI'),
    result: isDraw ? 'DRAW' : didWin ? 'WIN' : 'LOSE',
    rounds: Math.max(1, Number(rounds || 1)),
    playerTeamIds: Array.isArray(playerTeamIds) ? playerTeamIds.slice(0, 4) : [],
    shardsEarned,
    playedAt: new Date().toISOString(),
  };
  next.matchHistory = [matchEntry, ...(next.matchHistory || [])].slice(0, 20);

  return {
    nextProgression: next,
    shardsEarned,
    matchEntry,
  };
}
