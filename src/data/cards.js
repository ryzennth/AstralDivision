/**
 * Kategori kartu dalam Shared Action & Chaos Deck.
 */
export const CARD_CATEGORIES = {
  BUFF: {
    id: 'BUFF',
    name: 'Buff',
    theme: 'Biru / Emas',
    targetSide: 'ally',
    accentClass:
      'border-sky-400/50 bg-gradient-to-br from-sky-950/90 via-slate-900 to-amber-950/40 text-sky-200',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  },
  DEBUFF: {
    id: 'DEBUFF',
    name: 'Debuff',
    theme: 'Merah / Ungu',
    targetSide: 'enemy',
    accentClass:
      'border-rose-500/50 bg-gradient-to-br from-rose-950/90 via-slate-900 to-purple-950/50 text-rose-200',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
  CHAOS: {
    id: 'CHAOS',
    name: 'Absurd Chaotic Effect',
    theme: 'Pelangi / Glitch',
    targetSide: 'board',
    accentClass:
      'border-fuchsia-400/60 bg-gradient-to-br from-fuchsia-950/80 via-slate-950 to-cyan-950/70 text-fuchsia-100',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/40',
  },
};

export const MAX_AP_PER_TURN = 3;

/**
 * Database 18 Jenis Kartu Acak untuk Shared Action & Chaos Deck.
 */
export const CARDS = [
  // ==========================================
  // BUFF (Biru/Emas — target sekutu)
  // ==========================================
  {
    id: 'shoe-overclock',
    number: 1,
    name: 'SHOE Overclock',
    category: 'BUFF',
    apCost: 1,
    targetType: 'single_ally',
    effectKey: 'overclock_atk_60_recoil_10',
    desc: '+60% ATK di giliran ini, tapi HP berkurang 10% setelah menyerang.',
  },
  {
    id: 'aegis-seal',
    number: 2,
    name: 'Aegis Seal',
    category: 'BUFF',
    apCost: 1,
    targetType: 'single_ally',
    effectKey: 'shield_25_max_hp',
    desc: 'Beri Shield sebesar 25% Max HP.',
  },
  {
    id: 'purifying-flame',
    number: 3,
    name: 'Purifying Flame',
    category: 'BUFF',
    apCost: 1,
    targetType: 'single_ally',
    effectKey: 'cleanse_and_heal_20',
    desc: 'Hapus semua Debuff & pulihkan 20% HP.',
  },
  {
    id: 'astral-acceleration',
    number: 4,
    name: 'Astral Acceleration',
    category: 'BUFF',
    apCost: 2,
    targetType: 'single_ally',
    effectKey: 'double_strike_clash',
    desc: 'Karakter ini menyerang 2x di fase Clash.',
  },
  {
    id: 'mirror-ward',
    number: 5,
    name: 'Mirror Ward',
    category: 'BUFF',
    apCost: 2,
    targetType: 'single_ally',
    effectKey: 'reflect_next_debuff',
    desc: 'Pantulkan kartu Debuff berikutnya kembali ke lawan.',
  },
  {
    id: 'emergency-energy',
    number: 6,
    name: 'Emergency Energy',
    category: 'BUFF',
    apCost: 1,
    targetType: 'single_ally',
    effectKey: 'add_ultimate_50',
    desc: 'Isi +50% Ultimate Gauge karakter ini.',
  },

  // ==========================================
  // DEBUFF (Merah/Ungu — target lawan)
  // ==========================================
  {
    id: 'mugen-binding',
    number: 7,
    name: 'Mugen Binding',
    category: 'DEBUFF',
    apCost: 1,
    targetType: 'single_enemy',
    effectKey: 'skip_clash_attack',
    desc: 'Target tidak bisa menyerang pada Clash giliran ini.',
  },
  {
    id: 'armor-fracture',
    number: 8,
    name: 'Armor Fracture',
    category: 'DEBUFF',
    apCost: 1,
    targetType: 'single_enemy',
    effectKey: 'vulnerable_plus_40',
    desc: 'Target menerima +40% damage tambahan.',
  },
  {
    id: 'spirit-sickness',
    number: 9,
    name: 'Spirit Sickness',
    category: 'DEBUFF',
    apCost: 1,
    targetType: 'single_enemy',
    effectKey: 'poison_15_max_hp_2_turns',
    desc: 'Racun yang mengurangi 15% Max HP tiap akhir giliran selama 2 ronde.',
  },
  {
    id: 'parasite-tether',
    number: 10,
    name: 'Parasite Tether',
    category: 'DEBUFF',
    apCost: 2,
    targetType: 'single_enemy',
    effectKey: 'steal_incoming_heal',
    desc: 'Semua Heal yang diterima target ini dialihkan ke karaktermu dengan HP terendah.',
  },
  {
    id: 'contract-nullifier',
    number: 11,
    name: 'Contract Nullifier',
    category: 'DEBUFF',
    apCost: 2,
    targetType: 'single_enemy',
    effectKey: 'strip_buffs_shield_ult_30',
    desc: 'Hapus semua Buff & Shield pada target, serta kurangi Ultimate Gauge-nya 30%.',
  },
  {
    id: 'taunt-beacon',
    number: 12,
    name: 'Taunt Beacon',
    category: 'DEBUFF',
    apCost: 1,
    targetType: 'single_enemy',
    effectKey: 'force_ally_focus_target',
    desc: 'Paksa seluruh serangan timmu fokus menghantam target ini.',
  },

  // ==========================================
  // ABSURD CHAOTIC EFFECT (Pelangi/Glitch)
  // ==========================================
  {
    id: 'soul-swap',
    number: 13,
    name: 'Soul Swap / Identity Theft',
    category: 'CHAOS',
    apCost: 2,
    targetType: 'ally_and_enemy',
    effectKey: 'swap_hp_percent',
    desc: 'Tukar persentase HP saat ini antara 1 karaktermu dengan 1 karakter lawan!',
  },
  {
    id: 'purgatory-roulette',
    number: 14,
    name: 'Purgatory Roulette',
    category: 'CHAOS',
    apCost: 1,
    targetType: 'global',
    effectKey: 'random_unit_45_true_dmg',
    desc: 'Lempar kutukan acak—1 dari 8 kartu karakter di arena (bisa timmu atau lawan) langsung terkena 45% Max HP True Damage!',
  },
  {
    id: 'uno-reverse-hand-swap',
    number: 15,
    name: 'Uno Reverse: Hand Swap',
    category: 'CHAOS',
    apCost: 2,
    targetType: 'global',
    effectKey: 'swap_hands',
    desc: 'Tukar seluruh kartu di tanganmu dengan kartu di tangan lawan sekarang juga!',
  },
  {
    id: 'tax-fraud',
    number: 16,
    name: 'Tax Fraud',
    category: 'CHAOS',
    apCost: 1,
    targetType: 'global',
    effectKey: 'steal_2_ap_reroll_hand',
    desc: 'Curi 2 AP milik lawan untuk giliranmu berikutnya, tapi acak ulang semua kartu di tanganmu.',
  },
  {
    id: 'limbo-shuffle',
    number: 17,
    name: 'Limbo Shuffle',
    category: 'CHAOS',
    apCost: 2,
    targetType: 'global',
    effectKey: 'shuffle_positions_and_hp_pool',
    desc: 'Acak ulang posisi & distribusi total HP seluruh karakter di kedua sisi papan!',
  },
  {
    id: 'double-or-nothing',
    number: 18,
    name: 'Double or Nothing',
    category: 'CHAOS',
    apCost: 1,
    targetType: 'all_allies',
    effectKey: 'coinflip_double_or_wipe_buffs',
    desc: '50% peluang menggandakan seluruh Buff di timmu, 50% peluang malah menghapusnya.',
  },
];

export const CARD_MAP = Object.fromEntries(
  CARDS.map((card) => [card.id, card])
);

export function getCardById(id) {
  return CARD_MAP[id] ?? null;
}

export const ACTION_CARDS = CARDS.filter((card) => card.category !== 'CHAOS');
export const CHAOS_CARDS = CARDS.filter((card) => card.category === 'CHAOS');

/**
 * Membuat salinan dek kartu Action (BUFF & DEBUFF) tanpa Chaos Card.
 * Chaos Card di-spawn terpisah berdasarkan aturan ronde.
 */
export function buildActionDeck(copiesPerCard = 2) {
  const deck = [];
  for (let copy = 0; copy < copiesPerCard; copy += 1) {
    for (const card of ACTION_CARDS) {
      deck.push({
        ...card,
        instanceId: `${card.id}#${copy + 1}`,
      });
    }
  }
  return deck;
}

/**
 * Membuat salinan dek bersama (Shared Chaos Deck) yang siap dikocok.
 * Setiap jenis kartu muncul sesuai jumlah salinan (default 2 salinan = 36 kartu).
 */
export function buildSharedDeck(copiesPerCard = 2) {
  const deck = [];
  for (let copy = 0; copy < copiesPerCard; copy += 1) {
    for (const card of CARDS) {
      deck.push({
        ...card,
        instanceId: `${card.id}#${copy + 1}`,
      });
    }
  }
  return deck;
}
