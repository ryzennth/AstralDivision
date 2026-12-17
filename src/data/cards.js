/**
 * Kategori kartu dalam Shared Action & Chaos Deck.
 */
export const CARD_CATEGORIES = {
  BUFF: {
    id: 'BUFF',
    name: 'Buff',
    theme: 'Sage / Steel',
    targetSide: 'ally',
    accentClass:
      'border-[#6BA384]/45 bg-[#1A1C21] text-[#6BA384]',
    badgeClass: 'bg-[#6BA384]/15 text-[#6BA384] border-[#6BA384]/40',
  },
  DEBUFF: {
    id: 'DEBUFF',
    name: 'Debuff',
    theme: 'Dusty Coral',
    targetSide: 'enemy',
    accentClass:
      'border-[#C76D6D]/45 bg-[#1A1C21] text-[#C76D6D]',
    badgeClass: 'bg-[#C76D6D]/15 text-[#C76D6D] border-[#C76D6D]/40',
  },
  EFFECT: {
    id: 'EFFECT',
    name: 'Command',
    theme: 'Astral Cobalt / Tactical Matte',
    targetSide: 'board',
    accentClass:
      'border-[#0184FF]/55 bg-[#1A1C21] text-[#5B8FB9]',
    badgeClass: 'bg-[#0184FF]/15 text-[#62B0FF] border-[#0184FF]/45',
  },
  CHAOS: {
    id: 'CHAOS',
    name: 'Chaos',
    theme: 'Champagne Anomaly',
    targetSide: 'board',
    accentClass:
      'border-[#C8A97E]/55 bg-[#1A1C21] text-[#C8A97E]',
    badgeClass: 'bg-[#C8A97E]/15 text-[#C8A97E] border-[#C8A97E]/40',
  },
};

export const MAX_AP_PER_TURN = 3;

/**
 * Database 22 Jenis Kartu untuk Shared Action, Effect Command & Chaos Deck.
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
    liteDesc: 'Naikkan ATK sangat besar di giliran ini dengan sedikit pengorbanan HP.',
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
    liteDesc: 'Memberikan Shield pelindung ke 1 sekutu.',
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
    liteDesc: 'Hapus semua Debuff dan pulihkan HP 1 sekutu.',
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
    liteDesc: 'Membuat 1 sekutu menyerang 2 kali saat Clash.',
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
    liteDesc: 'Memantulkan kartu Debuff berikutnya ke tim lawan.',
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
    liteDesc: 'Mengisi setengah bar Ultimate 1 sekutu.',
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
    liteDesc: 'Menghentikan serangan 1 musuh pada giliran ini.',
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
    liteDesc: 'Membuat 1 musuh lebih rentan terkena damage.',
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
    liteDesc: 'Memberi racun yang menggerogoti HP musuh tiap akhir giliran.',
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
    liteDesc: 'Mencuri seluruh efek Heal yang masuk ke target musuh.',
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
    liteDesc: 'Hapus semua Buff & Shield musuh serta kurangi energi Ultimate-nya.',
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
    liteDesc: 'Memaksa seluruh serangan tim mengincar 1 musuh ini.',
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
    liteDesc: 'Menukar persentase HP antara 1 sekutu dengan 1 musuh.',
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
    liteDesc: 'Menghantam 1 unit acak di arena dengan True Damage besar.',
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
    liteDesc: 'Menukar seluruh kartu tanganmu dengan kartu tangan lawan.',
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
    liteDesc: 'Mencuri 2 AP lawan sekaligus mengacak ulang kartu tanganmu.',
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
    liteDesc: 'Mengacak ulang posisi serta pemerataan HP semua unit di arena.',
  },
  {
    id: 'double-or-nothing',
    number: 18,
    name: 'Double or Nothing',
    category: 'CHAOS',
    apCost: 1,
    targetType: 'all_allies',
    effectKey: 'coinflip_double_or_wipe_buffs',
    desc: '50% peluang menggandakan seluruh Buff & menambah +50% Shield saat ini (maks 100% Max HP), 50% peluang malah menghapus semuanya.',
    liteDesc: 'Lempar koin: gandakan Buff/Shield tim atau hilangkan semuanya.',
  },

  // ==========================================
  // EFFECT / COMMAND CARDS (Tactical Matte)
  // ==========================================
  {
    id: 'astral-overclock',
    number: 19,
    name: 'Astral Overclock',
    category: 'EFFECT',
    apCost: 1,
    targetType: 'self_board',
    effectKey: 'astral_overclock',
    sfxType: 'energy_surge',
    desc: 'Memulihkan +2 Astral Energy seketika dan menarik +1 kartu tambahan ke tangan pemain.',
    liteDesc: 'Tambah +2 AP seketika dan tarik 1 kartu baru.',
  },
  {
    id: 'ouroboros-ward',
    number: 20,
    name: 'Ouroboros Ward',
    category: 'EFFECT',
    apCost: 1,
    targetType: 'all_allies',
    effectKey: 'ouroboros_ward',
    sfxType: 'ward_deploy',
    desc: 'Memberikan Shield (18% Max HP) ke seluruh anggota tim dan menghapus 1 Debuff dari sekutu dengan HP terendah.',
    liteDesc: 'Beri Shield seluruh tim dan bersihkan 1 Debuff rekan terlemah.',
  },
  {
    id: 'sunder-protocol',
    number: 21,
    name: 'Sunder Protocol',
    category: 'EFFECT',
    apCost: 2,
    targetType: 'single_enemy',
    effectKey: 'sunder_protocol',
    sfxType: 'armor_shatter',
    desc: 'Mengurangi 50% Shield target musuh, memberikan 320 damage langsung, dan menurunkan DEF target (-35% DEF) selama 2 giliran.',
    liteDesc: 'Kurangi Shield musuh, beri damage langsung, dan turunkan DEF target.',
  },
  {
    id: 'soul-resonance',
    number: 22,
    name: 'Soul Resonance',
    category: 'EFFECT',
    apCost: 2,
    targetType: 'all_allies',
    effectKey: 'soul_resonance',
    sfxType: 'soul_chime',
    desc: 'Memulihkan 18% Max HP seluruh rekan tim dan menambah +25% Ultimate Gauge sekutu dengan energi tertinggi.',
    liteDesc: 'Pulihkan HP seluruh tim dan isi energi Ultimate rekan teratas.',
  },
];

export const CARD_MAP = Object.fromEntries(
  CARDS.map((card) => [card.id, card])
);

export function getCardById(id) {
  return CARD_MAP[id] ?? null;
}

export function getCardDescription(card, infoMode = 'full') {
  if (!card) return '';
  if (infoMode === 'lite' && card.liteDesc) return card.liteDesc;
  return card.desc || '';
}

export const ACTION_CARDS = CARDS.filter((card) => card.category !== 'CHAOS');
export const EFFECT_CARDS = CARDS.filter((card) => card.category === 'EFFECT');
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
