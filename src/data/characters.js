/**
 * Metadata elemen dalam Astral Division: Chaos Card Duel.
 */
export const ELEMENTS = {
  PUR: {
    code: 'PUR',
    name: 'Purity',
    label: 'Sanctuary / Purity',
    color: '#FBBF24', // Amber/Gold
    badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
  },
  ARC: {
    code: 'ARC',
    name: 'Arcane',
    label: 'Seal / Arcane',
    color: '#A855F7', // Purple
    badgeClass: 'text-purple-300 border-purple-400/40 bg-purple-500/10',
  },
  TEC: {
    code: 'TEC',
    name: 'Tech',
    label: 'SHOE Tactical Tech',
    color: '#22D3EE', // Cyan
    badgeClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10',
  },
  ABY: {
    code: 'ABY',
    name: 'Abyss',
    label: 'Ouroboros / Abyss',
    color: '#F43F5E', // Crimson Rose
    badgeClass: 'text-rose-300 border-rose-400/40 bg-rose-500/10',
  },
};

/**
 * Database 11 Karakter Utama (8 Astral Division + 3 Another Dimension).
 * Pemain & AI masing-masing membawa 4 unit ke arena.
 */
export const CHARACTERS = [
  {
    id: 'riku-mugen',
    name: 'Riku Mugen',
    title: 'Ouroboros Sovereign',
    portrait: '/portraits/riku.jpg',
    element: 'ABY',
    ambientColor: {
      name: 'Crimson Gold',
      hex: '#ef4444',
      secondaryHex: '#f59e0b',
      glowClass: 'shadow-red-500/60 text-red-400',
    },
    maxHp: 1180,
    baseAtk: 185,
    speed: 112,
    passiveKey: 'chaos_atk_stack',
    passiveDesc: '+20% ATK tiap kali kartu Chaos dimainkan di arena.',
    ultimate: {
      name: 'Eclipse Verdict',
      effectKey: 'single_nuke_burn_card',
      targetType: 'single_enemy',
      desc: 'Damage besar ke 1 target + membakar 1 kartu di tangan lawan.',
    },
  },
  {
    id: 'hannah',
    name: 'Hannah',
    title: 'Astral Architect',
    portrait: '/portraits/hannah.jpg',
    element: 'TEC',
    ambientColor: {
      name: 'Electric Cyan',
      hex: '#06b6d4',
      secondaryHex: '#22d3ee',
      glowClass: 'shadow-cyan-500/60 text-cyan-400',
    },
    maxHp: 1060,
    baseAtk: 170,
    speed: 120,
    passiveKey: 'first_buff_discount',
    passiveDesc: 'Mengurangi biaya AP kartu Buff pertama tiap giliran sebesar 1.',
    ultimate: {
      name: 'Orbital SHOE Barrage',
      effectKey: 'aoe_enemy_damage',
      targetType: 'all_enemies',
      desc: 'Damage AoE ke seluruh kartu karakter lawan.',
    },
  },
  {
    id: 'rihan',
    name: 'Rihan',
    title: 'Keeper of Seals',
    portrait: '/portraits/rihan.jpg',
    element: 'ARC',
    ambientColor: {
      name: 'Arcane Violet',
      hex: '#8b5cf6',
      secondaryHex: '#a855f7',
      glowClass: 'shadow-violet-500/60 text-violet-400',
    },
    maxHp: 1120,
    baseAtk: 165,
    speed: 124,
    passiveKey: 'debuff_reflect_50',
    passiveDesc: 'Saat terkena Debuff, 50% peluang memantulkannya kembali.',
    ultimate: {
      name: 'Spatial Lockdown',
      effectKey: 'seal_two_enemies',
      targetType: 'two_enemies',
      desc: 'Menyegel 2 kartu karakter lawan selama 1 giliran.',
    },
  },
  {
    id: 'arthur',
    name: 'Arthur',
    title: 'Valkyrie Bastion',
    portrait: '/portraits/arthur.jpg',
    element: 'PUR',
    ambientColor: {
      name: 'Sacred Gold',
      hex: '#eab308',
      secondaryHex: '#facc15',
      glowClass: 'shadow-yellow-500/60 text-yellow-400',
    },
    maxHp: 1380,
    baseAtk: 150,
    speed: 96,
    passiveKey: 'redirect_adjacent_30',
    passiveDesc:
      'Mengalihkan 30% damage yang diterima rekan sebelahnya ke dirinya sendiri.',
    ultimate: {
      name: 'Unbreakable Rampart',
      effectKey: 'team_heavy_shield',
      targetType: 'all_allies',
      desc: 'Memberi Shield tebal ke seluruh tim.',
    },
  },
  {
    id: 'laura',
    name: 'Laura',
    title: 'Banner of Sanctuary',
    portrait: '/portraits/laura.jpg',
    element: 'PUR',
    ambientColor: {
      name: 'Sacred Gold',
      hex: '#eab308',
      secondaryHex: '#fde047',
      glowClass: 'shadow-yellow-500/60 text-yellow-300',
    },
    maxHp: 1200,
    baseAtk: 155,
    speed: 116,
    passiveKey: 'heal_lowest_on_buff',
    passiveDesc: 'Memulihkan HP rekan terendah tiap kali kartu Buff digunakan.',
    ultimate: {
      name: 'Sacred Standard',
      effectKey: 'team_heal_cleanse',
      targetType: 'all_allies',
      desc: 'Heal besar seluruh tim + hapus semua Debuff.',
    },
  },
  {
    id: 'kaito',
    name: 'Kaito',
    title: 'First-Gen Exorcist',
    portrait: '/portraits/kaito.jpg',
    element: 'PUR',
    ambientColor: {
      name: 'Scarlet Flame',
      hex: '#f43f5e',
      secondaryHex: '#fb7185',
      glowClass: 'shadow-rose-500/60 text-rose-400',
    },
    maxHp: 1020,
    baseAtk: 210,
    speed: 128,
    passiveKey: 'execute_below_50',
    passiveDesc: '+35% damage ke target dengan HP di bawah 50%.',
    ultimate: {
      name: 'Crimson Horizon',
      effectKey: 'single_execute',
      targetType: 'single_enemy',
      desc: 'Eksekusi target tunggal.',
    },
  },
  {
    id: 'reina',
    name: 'Reina',
    title: 'SHOE Squad Commander',
    portrait: '/portraits/reina.jpg',
    element: 'TEC',
    ambientColor: {
      name: 'Tactical Azure',
      hex: '#3b82f6',
      secondaryHex: '#38bdf8',
      glowClass: 'shadow-blue-500/60 text-blue-400',
    },
    maxHp: 1080,
    baseAtk: 190,
    speed: 132,
    passiveKey: 'draw_on_kill',
    passiveDesc: 'Menarik 1 kartu tambahan jika berhasil mengalahkan kartu lawan.',
    ultimate: {
      name: 'Dual-Mode Suppression',
      effectKey: 'two_enemy_atk_down',
      targetType: 'two_enemies',
      desc: 'Damage ke 2 target + turunkan ATK mereka.',
    },
  },
  {
    id: 'damian',
    name: 'Damian',
    title: 'Ex-Opposition Elder',
    portrait: '/portraits/damian.jpg',
    element: 'ABY',
    ambientColor: {
      name: 'Abyssal Purple',
      hex: '#7e22ce',
      secondaryHex: '#a855f7',
      glowClass: 'shadow-purple-700/60 text-purple-400',
    },
    maxHp: 1240,
    baseAtk: 175,
    speed: 104,
    passiveKey: 'counter_40',
    passiveDesc: 'Membalas 40% damage tiap kali diserang.',
    ultimate: {
      name: 'Fallen Bloodward',
      effectKey: 'aoe_lifesteal',
      targetType: 'all_enemies',
      desc: 'Serap HP dari seluruh kartu lawan.',
    },
  },
  // ==========================================
  // ANOTHER DIMENSION ANOMALIES
  // ==========================================
  {
    id: 'gojo',
    name: 'Gojo Satoru',
    title: 'The Honored Anomaly',
    origin: 'Another Dimension',
    portrait: '/portraits/gojo.jpg',
    element: 'ARC',
    ambientColor: {
      name: 'Hollow Indigo-Cyan',
      hex: '#6366f1',
      secondaryHex: '#38bdf8',
      glowClass: 'shadow-indigo-500/60 text-sky-400',
    },
    maxHp: 2900,
    baseAtk: 310,
    speed: 132,
    passiveKey: 'infinity_barrier',
    passiveDesc:
      'Kebal terhadap Debuff pertama tiap giliran dan mengurangi 35% single-target damage, namun tidak bisa ditarget oleh kartu Buff sekutu.',
    ultimate: {
      name: 'Hollow Purple',
      effectKey: 'hollow_purple',
      targetType: 'single_enemy',
      desc: 'Mengabaikan 100% DEF & Shield pada 1 target utama serta membuang 1 kartu acak di tangan lawan.',
    },
  },
  {
    id: 'sukuna',
    name: 'Ryomen Sukuna',
    title: 'King of Curses',
    origin: 'Another Dimension',
    portrait: '/portraits/sukuna.jpg',
    element: 'ABY',
    ambientColor: {
      name: 'Malevolent Blood Red',
      hex: '#dc2626',
      secondaryHex: '#ef4444',
      glowClass: 'shadow-red-600/60 text-red-500',
    },
    maxHp: 3150,
    baseAtk: 340,
    speed: 126,
    passiveKey: 'malevolent_ego',
    passiveDesc:
      'Setiap kali kartu kategori Chaos dimainkan di meja, Sukuna otomatis melancarkan tebasan tambahan ke 1 target acak. Mendapat +15% ATK untuk setiap unit yang gugur di arena.',
    ultimate: {
      name: 'Malevolent Shrine',
      effectKey: 'malevolent_shrine',
      targetType: 'all_enemies',
      desc: 'Serangan area 3-hit ke seluruh kartu karakter lawan dan menerapkan Spirit Sickness selama 2 giliran.',
    },
  },
  {
    id: 'mahoraga',
    name: 'Mahoraga',
    title: 'The Adaptive Calamity',
    origin: 'Another Dimension',
    portrait: '/portraits/mahoraga.jpg',
    element: 'ABY',
    ambientColor: {
      name: 'Dharmacakra Pale Gold',
      hex: '#fde047',
      secondaryHex: '#facc15',
      glowClass: 'shadow-yellow-300/60 text-yellow-300',
    },
    maxHp: 3800,
    baseAtk: 270,
    speed: 112,
    passiveKey: 'wheel_of_adaptation',
    passiveDesc:
      'Menyimpan array adaptedElements dan adaptedDebuffs. Setiap kali menerima serangan suatu elemen atau terkena debuff, catat ke dalam daftar adaptasi sehingga serangan berikutnya dengan elemen/debuff yang sama berkurang 50% (atau kebal untuk debuff).',
    ultimate: {
      name: 'Sword of Extermination',
      effectKey: 'sword_of_extermination',
      targetType: 'single_enemy',
      desc: 'Damage besar ke 1 target (+60% bonus vs elemen ABY/COR) dan memulihkan 35% Max HP diri sendiri.',
    },
  },
];

export const CHARACTER_MAP = Object.fromEntries(
  CHARACTERS.map((char) => [char.id, char])
);

export function getCharacterById(id) {
  return CHARACTER_MAP[id] ?? null;
}
