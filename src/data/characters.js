/**
 * Metadata elemen dalam Astral Division: Chaos Card Duel.
 */
export const ELEMENTS = {
  PUR: {
    code: 'PUR',
    name: 'Purity',
    label: 'Sanctuary / Purity',
    color: '#C8A97E',
    badgeClass: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
  },
  ARC: {
    code: 'ARC',
    name: 'Arcane',
    label: 'Seal / Arcane',
    color: '#9499A6',
    badgeClass: 'text-[#ECEEF2] border-white/[0.15] bg-[#23262E]',
  },
  TEC: {
    code: 'TEC',
    name: 'Tech',
    label: 'SHOE Tactical Tech',
    color: '#5B8FB9',
    badgeClass: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
  },
  ABY: {
    code: 'ABY',
    name: 'Abyss',
    label: 'Ouroboros / Abyss',
    color: '#C76D6D',
    badgeClass: 'text-[#C76D6D] border-[#C76D6D]/40 bg-[#C76D6D]/10',
  },
};

export const STARTER_CHARACTER_IDS = ['riku-mugen', 'hannah', 'rihan', 'arthur'];

export const CHARACTER_CLASSES = [
  { id: 'all', label: 'All' },
  { id: 'vanguard', label: 'Vanguard' },
  { id: 'striker', label: 'Striker' },
  { id: 'executor', label: 'Executor' },
  { id: 'support', label: 'Support' },
  { id: 'tactician', label: 'Tactician' },
];

export const CLASS_META = {
  vanguard: {
    id: 'vanguard',
    label: 'Vanguard',
    roleLabel: 'Tank / Guardian',
    color: '#5B8FB9',
    badgeClass: 'text-[#5B8FB9] border-[#5B8FB9]/45 bg-[#5B8FB9]/12',
  },
  striker: {
    id: 'striker',
    label: 'Striker',
    roleLabel: 'Burst / DPS',
    color: '#C76D6D',
    badgeClass: 'text-[#C76D6D] border-[#C76D6D]/45 bg-[#C76D6D]/12',
  },
  executor: {
    id: 'executor',
    label: 'Executor',
    roleLabel: 'Finisher / Execute',
    color: '#991B1B',
    badgeClass: 'text-[#FCA5A5] border-[#C76D6D]/55 bg-[#991B1B]/20',
  },
  support: {
    id: 'support',
    label: 'Support',
    roleLabel: 'Heal / Sustain',
    color: '#6BA384',
    badgeClass: 'text-[#6BA384] border-[#6BA384]/45 bg-[#6BA384]/12',
  },
  tactician: {
    id: 'tactician',
    label: 'Tactician',
    roleLabel: 'Control / Debuff',
    color: '#C8A97E',
    badgeClass: 'text-[#C8A97E] border-[#C8A97E]/45 bg-[#C8A97E]/12',
  },
};

export function getCharacterClass(char) {
  const key = char?.roleClass;
  return CLASS_META[key] || CLASS_META.striker;
}

/**
 * Database 19 Karakter Utama (12 Astral Division + 3 Outer Rift + 4 Another Dimension).
 * Pemain & Enemy masing-masing membawa 4 unit ke arena.
 */
export const CHARACTERS = [
  {
    id: 'riku-mugen',
    name: 'Riku Mugen',
    title: 'Ouroboros Sovereign',
    roleClass: 'executor',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'starter',
    isAvailable: true,
    portrait: '/portraits/riku.jpg',
    ultimateArt: '/ultimates/riku_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Crimson Gold',
      hex: '#ef4444',
      secondaryHex: '#f59e0b',
      glowClass: 'shadow-red-500/60 text-red-400',
    },
    maxHp: 1880,
    baseAtk: 185,
    speed: 112,
    passiveKey: 'chaos_atk_stack',
    passiveDesc: '+20% ATK tiap kali kartu Chaos dimainkan di arena.',
    passiveLite: 'ATK naik tiap ada Chaos Card yang dimainkan.',
    ultimate: {
      name: 'Eclipse Verdict',
      effectKey: 'single_nuke_burn_card',
      targetType: 'single_enemy',
      desc: 'Damage besar ke 1 target + membakar 1 kartu di tangan lawan.',
      liteDesc: 'Serangan tunggal masif sambil membakar 1 kartu lawan.',
    },
  },
  {
    id: 'hannah',
    name: 'Hannah',
    title: 'Astral Architect',
    roleClass: 'tactician',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'starter',
    isAvailable: true,
    portrait: '/portraits/hannah.jpg',
    ultimateArt: '/ultimates/hannah_ult.webp',
    element: 'TEC',
    ambientColor: {
      name: 'Electric Cyan',
      hex: '#06b6d4',
      secondaryHex: '#22d3ee',
      glowClass: 'shadow-cyan-500/60 text-cyan-400',
    },
    maxHp: 1760,
    baseAtk: 170,
    speed: 120,
    passiveKey: 'first_buff_discount',
    passiveDesc: 'Mengurangi biaya AP kartu Buff pertama tiap giliran sebesar 1.',
    passiveLite: 'Kartu Buff pertama tiap giliran lebih hemat 1 AP.',
    ultimate: {
      name: 'Orbital SHOE Barrage',
      effectKey: 'aoe_enemy_damage',
      targetType: 'all_enemies',
      desc: 'Damage AoE ke seluruh kartu karakter lawan.',
      liteDesc: 'Menyerang seluruh musuh sekaligus (AoE).',
    },
  },
  {
    id: 'rihan',
    name: 'Rihan',
    title: 'Keeper of Seals',
    roleClass: 'tactician',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'starter',
    isAvailable: true,
    portrait: '/portraits/rihan.jpg',
    ultimateArt: '/ultimates/rihan_ult.webp',
    element: 'ARC',
    ambientColor: {
      name: 'Arcane Violet',
      hex: '#8b5cf6',
      secondaryHex: '#a855f7',
      glowClass: 'shadow-violet-500/60 text-violet-400',
    },
    maxHp: 1820,
    baseAtk: 165,
    speed: 124,
    passiveKey: 'debuff_reflect_50',
    passiveDesc: 'Saat terkena Debuff, 50% peluang memantulkannya kembali.',
    passiveLite: 'Berpeluang memantulkan Debuff kembali ke lawan.',
    ultimate: {
      name: 'Spatial Lockdown',
      effectKey: 'seal_two_enemies',
      targetType: 'two_enemies',
      desc: 'Menyegel 2 kartu karakter lawan selama 1 giliran.',
      liteDesc: 'Menyegel 2 musuh agar tidak bisa bertindak sejenak.',
    },
  },
  {
    id: 'arthur',
    name: 'Arthur',
    title: 'Valkyrie Bastion',
    roleClass: 'vanguard',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'starter',
    isAvailable: true,
    portrait: '/portraits/arthur.jpg',
    ultimateArt: '/ultimates/arthur_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Sacred Gold',
      hex: '#eab308',
      secondaryHex: '#facc15',
      glowClass: 'shadow-yellow-500/60 text-yellow-400',
    },
    maxHp: 2080,
    baseAtk: 150,
    speed: 96,
    passiveKey: 'redirect_adjacent_30',
    passiveDesc:
      'Mengalihkan 30% damage yang diterima rekan sebelahnya ke dirinya sendiri.',
    passiveLite: 'Menyerap sebagian damage yang mengarah ke rekan sebelahnya.',
    ultimate: {
      name: 'Unbreakable Rampart',
      effectKey: 'team_heavy_shield',
      targetType: 'all_allies',
      desc: 'Memberi Shield tebal ke seluruh tim.',
      liteDesc: 'Memberikan Shield tebal ke seluruh rekan tim.',
    },
  },
  {
    id: 'laura',
    name: 'Laura',
    title: 'Banner of Sanctuary',
    roleClass: 'support',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/laura.jpg',
    ultimateArt: '/ultimates/laura_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Sacred Gold',
      hex: '#eab308',
      secondaryHex: '#fde047',
      glowClass: 'shadow-yellow-500/60 text-yellow-300',
    },
    maxHp: 1900,
    baseAtk: 155,
    speed: 116,
    passiveKey: 'heal_lowest_on_buff',
    passiveDesc: 'Memulihkan HP rekan terendah tiap kali kartu Buff digunakan.',
    passiveLite: 'Memulihkan rekan sekarat tiap kartu Buff dipakai.',
    ultimate: {
      name: 'Sacred Standard',
      effectKey: 'team_heal_cleanse',
      targetType: 'all_allies',
      desc: 'Heal besar seluruh tim + hapus semua Debuff.',
      liteDesc: 'Pulihkan HP seluruh tim dan hapus semua Debuff.',
    },
  },
  {
    id: 'kaito',
    name: 'Kaito',
    title: 'First-Gen Exorcist',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/kaito.jpg',
    ultimateArt: '/ultimates/kaito_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Scarlet Flame',
      hex: '#f43f5e',
      secondaryHex: '#fb7185',
      glowClass: 'shadow-rose-500/60 text-rose-400',
    },
    maxHp: 1720,
    baseAtk: 210,
    speed: 128,
    passiveKey: 'execute_below_50',
    passiveDesc: '+35% damage ke target dengan HP di bawah 50%.',
    passiveLite: 'Serangan jauh lebih sakit ke musuh ber-HP setengah.',
    ultimate: {
      name: 'Crimson Horizon',
      effectKey: 'single_execute',
      targetType: 'single_enemy',
      desc: 'Eksekusi target tunggal.',
      liteDesc: 'Tebasan eksekusi ber-damage tinggi ke 1 musuh.',
    },
  },
  {
    id: 'reina',
    name: 'Reina',
    title: 'SHOE Squad Commander',
    roleClass: 'tactician',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/reina.jpg',
    ultimateArt: '/ultimates/reina_ult.webp',
    element: 'TEC',
    ambientColor: {
      name: 'Tactical Azure',
      hex: '#3b82f6',
      secondaryHex: '#38bdf8',
      glowClass: 'shadow-blue-500/60 text-blue-400',
    },
    maxHp: 1780,
    baseAtk: 190,
    speed: 132,
    passiveKey: 'draw_on_kill',
    passiveDesc: 'Menarik 1 kartu tambahan jika berhasil mengalahkan kartu lawan.',
    passiveLite: 'Tarik 1 kartu bonus saat berhasil menumbangkan musuh.',
    ultimate: {
      name: 'Dual-Mode Suppression',
      effectKey: 'two_enemy_atk_down',
      targetType: 'two_enemies',
      desc: 'Damage ke 2 target + turunkan ATK mereka.',
      liteDesc: 'Menyerang 2 musuh sekaligus sambil melemahkan ATK mereka.',
    },
  },
  {
    id: 'damian',
    name: 'Damian',
    title: 'Ex-Opposition Elder',
    roleClass: 'vanguard',
    rarity: 'S',
    pool: 'standard',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/damian.jpg',
    ultimateArt: '/ultimates/damian_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Abyssal Purple',
      hex: '#7e22ce',
      secondaryHex: '#a855f7',
      glowClass: 'shadow-purple-700/60 text-purple-400',
    },
    maxHp: 1940,
    baseAtk: 175,
    speed: 104,
    passiveKey: 'counter_40',
    passiveDesc: 'Membalas 40% damage tiap kali diserang.',
    passiveLite: 'Membalas sebagian damage setiap kali menerima serangan.',
    ultimate: {
      name: 'Fallen Bloodward',
      effectKey: 'aoe_lifesteal',
      targetType: 'all_enemies',
      desc: 'Serap HP dari seluruh kartu lawan.',
      liteDesc: 'Menyerang seluruh musuh dan menyerap HP untuk memulihkan diri.',
    },
  },
  // ==========================================
  // NEW ASTRAL DIVISION ROSTER (PATCH v1.3)
  // Portrait & Ultimate karakter baru (v1.3+) menggunakan format .webp
  // ==========================================
  {
    id: 'han',
    name: 'Han',
    title: 'Eternal Guardian',
    roleClass: 'vanguard',
    rarity: 'S',
    pool: 'limited',
    origin: 'Astral Division',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/han.webp',
    ultimateArt: '/ultimates/han_ult.webp',
    element: 'ARC',
    ambientColor: {
      name: 'Skybreaker Violet',
      hex: '#6366f1',
      secondaryHex: '#f59e0b',
      glowClass: 'shadow-indigo-500/60 text-indigo-300',
    },
    maxHp: 2200,
    baseAtk: 300,
    speed: 100,
    passiveKey: 'swordbearer_sunder_sky',
    passiveDesc:
      'The Swordbearer Who Sunders the Sky: Ketika lawan mengaktifkan Chaos Card berefek negatif, Han memiliki 50% peluang untuk membalikkan efek negatif tersebut agar mengenai tim lawan sebagai gantinya.',
    passiveLite: 'Berpeluang membalikkan Chaos Card negatif lawan ke tim musuh.',
    ultimate: {
      name: 'Terminalia',
      effectKey: 'terminalia',
      targetType: 'single_enemy',
      desc: 'Mengabaikan seluruh efek/pasif/imunitas pada 1 musuh yang ditargetkan dan memberi status Terminalia (1 Ronde): target tidak dapat menyerang, tidak dapat menggunakan Ultimate, dan tidak dapat menerima kartu jenis apapun (serangan, debuff, buff, heal, maupun shield).',
      liteDesc: 'Mengisolasi 1 musuh selama 1 ronde hingga tidak bisa bertindak atau menerima kartu.',
    },
  },
  {
    id: 'aileen',
    name: 'Aileen',
    title: 'Astral Sanctuary',
    roleClass: 'support',
    rarity: 'S',
    pool: 'standard',
    origin: 'Astral Division',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/aileen.webp',
    ultimateArt: '/ultimates/aileen_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Dawn Sanctuary',
      hex: '#f59e0b',
      secondaryHex: '#fde047',
      glowClass: 'shadow-amber-400/60 text-amber-300',
    },
    maxHp: 2850,
    baseAtk: 190,
    speed: 115,
    passiveKey: 'benediction_of_dawn',
    passiveDesc:
      'Benediction of Dawn: Di setiap akhir ronde, memulihkan HP rekan satu tim dengan persentase HP terendah sebesar 12% dari Max HP Aileen.',
    passiveLite: 'Otomatis memulihkan rekan yang paling sekarat di akhir ronde.',
    ultimate: {
      name: 'Covenant of Purity',
      effectKey: 'covenant_of_purity',
      targetType: 'all_allies',
      desc: 'Menghapus seluruh debuff pada semua rekan tim, memulihkan 650 HP ke seluruh rekan tim, dan memberikan Shield 300 selama 2 ronde.',
      liteDesc: 'Hapus debuff, pulihkan HP, dan beri Shield ke seluruh tim.',
    },
  },
  {
    id: 'karin',
    name: 'Karin',
    title: 'Chrono Weaver',
    roleClass: 'support',
    rarity: 'S',
    pool: 'standard',
    origin: 'Astral Division',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/karin.webp',
    ultimateArt: '/ultimates/karin_ult.webp',
    element: 'TEC',
    ambientColor: {
      name: 'Chrono Cyan',
      hex: '#22d3ee',
      secondaryHex: '#818cf8',
      glowClass: 'shadow-cyan-400/60 text-cyan-300',
    },
    maxHp: 2350,
    baseAtk: 245,
    speed: 140,
    passiveKey: 'astral_resonance',
    passiveDesc:
      'Astral Resonance: Setiap kali kartu aksi digunakan saat Karin bertarung, memberikan +1 Astral Energy (+20% Ultimate Gauge) ke 1 rekan tim acak yang energinya belum penuh.',
    passiveLite: 'Mengisi energi Ultimate rekan tim tiap kali kartu aksi dimainkan.',
    ultimate: {
      name: 'Overdrive Relay',
      effectKey: 'overdrive_relay',
      targetType: 'all_allies',
      desc: 'Meningkatkan SPD seluruh tim +25% selama 2 ronde, menambah +2 Astral Energy (+40% Ultimate Gauge) ke seluruh rekan tim, dan memberikan buff +20% ATK pada aksi berikutnya.',
      liteDesc: 'Tingkatkan SPD, ATK, dan isi energi Ultimate seluruh rekan tim.',
    },
  },
  {
    id: 'ryan',
    name: 'Ryan',
    title: 'Rift Breaker',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'standard',
    origin: 'Astral Division',
    obtainMethod: 'standard_banner',
    isAvailable: true,
    portrait: '/portraits/ryan.webp',
    ultimateArt: '/ultimates/ryan_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Rift Breaker Crimson',
      hex: '#e11d48',
      secondaryHex: '#f59e0b',
      glowClass: 'shadow-rose-500/60 text-rose-400',
    },
    maxHp: 2700,
    baseAtk: 295,
    speed: 112,
    passiveKey: 'vanguards_resolve',
    passiveDesc:
      "Vanguard's Resolve: Kartu serangan Ryan memberikan +25% bonus damage jika target memiliki Shield atau memiliki Max HP lebih tinggi dari Ryan.",
    passiveLite: 'Memberi bonus damage ke musuh ber-Shield atau ber-Max HP lebih tinggi.',
    ultimate: {
      name: 'Cataclysmic Cleave',
      effectKey: 'cataclysmic_cleave',
      targetType: 'single_enemy',
      desc: 'Menyerang 1 target utama sebesar 185% ATK (mengabaikan 50% Shield target) serta memberikan 85% ATK splash damage ke musuh yang bersebelahan.',
      liteDesc: 'Tebasan keras menembus sebagian Shield beserta damage percikan ke samping.',
    },
  },
  // ==========================================
  // OUTER RIFT ANOMALIES (EXORCIST x SORCERER)
  // ==========================================
  {
    id: 'gojo',
    name: 'Gojo Satoru',
    title: 'The Honored Anomaly',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'limited',
    origin: 'Outer Rift',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/gojo.jpg',
    ultimateArt: '/ultimates/gojo_ult.webp',
    element: 'ARC',
    ambientColor: {
      name: 'Hollow Indigo-Cyan',
      hex: '#6366f1',
      secondaryHex: '#38bdf8',
      glowClass: 'shadow-indigo-500/60 text-sky-400',
    },
    maxHp: 1900,
    baseAtk: 310,
    speed: 132,
    passiveKey: 'infinity_barrier',
    passiveDesc:
      'Peluang kebal Debuff dinamis berdasarkan ronde (30% Ronde 1, 35% Ronde 2, 45% Ronde 3+) dan mengurangi 35% single-target damage, namun tidak bisa ditarget oleh kartu Buff sekutu.',
    passiveLite: 'Kebal debuff bertahap & tahan serangan tunggal, tetapi tidak bisa di-Buff tim.',
    ultimate: {
      name: 'Hollow Purple',
      effectKey: 'hollow_purple',
      targetType: 'single_enemy',
      desc: 'Mengabaikan 100% DEF & Shield pada 1 target utama serta membuang 1 kartu acak di tangan lawan.',
      liteDesc: 'Menembus 100% Shield & DEF 1 musuh serta membuang 1 kartu lawan.',
    },
  },
  {
    id: 'sukuna',
    name: 'Ryomen Sukuna',
    title: 'King of Curses',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'limited',
    origin: 'Outer Rift',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/sukuna.jpg',
    ultimateArt: '/ultimates/sukuna_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Malevolent Blood Red',
      hex: '#dc2626',
      secondaryHex: '#ef4444',
      glowClass: 'shadow-red-600/60 text-red-500',
    },
    maxHp: 2650,
    baseAtk: 340,
    speed: 126,
    passiveKey: 'malevolent_ego',
    passiveDesc:
      'Setiap kali kartu kategori Chaos dimainkan di meja, Sukuna otomatis melancarkan tebasan tambahan ke 1 target acak. Mendapat +15% ATK untuk setiap unit yang gugur di arena.',
    passiveLite: 'Otomatis menebas musuh saat Chaos Card aktif dan makin kuat tiap ada unit gugur.',
    ultimate: {
      name: 'Malevolent Shrine',
      effectKey: 'malevolent_shrine',
      targetType: 'all_enemies',
      desc: 'Serangan area 3-hit ke seluruh kartu karakter lawan dan menerapkan Spirit Sickness selama 2 giliran.',
      liteDesc: 'Tebasan area bertubi-tubi ke seluruh musuh dan meninggalkan racun.',
    },
  },
  {
    id: 'mahoraga',
    name: 'Mahoraga',
    title: 'The Adaptive Calamity',
    roleClass: 'vanguard',
    rarity: 'S',
    pool: 'limited',
    origin: 'Outer Rift',
    obtainMethod: 'event',
    isAvailable: true,
    portrait: '/portraits/mahoraga.jpg',
    ultimateArt: '/ultimates/mahoraga_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Dharmacakra Pale Gold',
      hex: '#fde047',
      secondaryHex: '#facc15',
      glowClass: 'shadow-yellow-300/60 text-yellow-300',
    },
    maxHp: 4500,
    baseAtk: 125,
    speed: 112,
    passiveKey: 'wheel_of_adaptation',
    passiveDesc:
      'Mengurangi efek Debuff pertama sebesar 50% dan menjadi kebal (immune) pada penerapan ke-2+; saat dikenai Debuff saat sudah imun, Mahoraga membagikan Kebal Debuff (1 ronde) ke seluruh rekan hidup. Serangan elemen berulang berkurang 50%. Last Stand Inheritance: saat seluruh rekan gugur, mewarisi +35% total ATK dasar mereka ke ATK Mahoraga secara permanen.',
    passiveLite: 'Beradaptasi hingga kebal terhadap debuff berulang, bagikan kebal ke tim, dan mewarisi ATK saat sendiri.',
    ultimate: {
      name: 'Sword of Extermination',
      effectKey: 'sword_of_extermination',
      targetType: 'single_enemy',
      desc: 'Menghapus seluruh Buff & Debuff target; sebelum damage masuk, curi 100% Shield target ke Mahoraga dan beri bonus +35% Shield curian ke tiap rekan hidup (atau +15% sisa HP jika target tanpa Shield), lalu serang target sebesar 180% ATK.',
      liteDesc: 'Curi 100% Shield musuh, beri 35% bonus Shield ke tim, lalu serang target.',
    },
  },
  {
    id: 'kurumi',
    name: 'Kurumi Tokisaki',
    title: 'Time Nightmare',
    roleClass: 'tactician',
    rarity: 'S',
    pool: 'limited',
    origin: 'Another Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/kurumi.jpeg',
    ultimateArt: '/ultimates/kurumi_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Crimson Clockwork',
      hex: '#dc2626',
      secondaryHex: '#f43f5e',
      glowClass: 'shadow-red-600/60 text-red-400',
    },
    maxHp: 1700,
    baseAtk: 315,
    speed: 145,
    passiveKey: 'time_nightmare_tempo',
    passiveDesc:
      'Spirit pengendali waktu dengan kecepatan tertinggi (145 SPD) yang memanipulasi Ultimate Gauge dan tempo AP tim.',
    passiveLite: 'Penyerang tercepat (145 SPD) untuk mendahului Clash dan mengatur tempo tim.',
    ultimate: {
      name: 'Zaphkiel: Twelfth Bullet (Yud Bet)',
      effectKey: 'zaphkiel_yud_bet',
      targetType: 'single_enemy',
      desc: 'Damage besar ke 1 target musuh, mencuri 25% Ultimate Gauge target tersebut, serta memberi bonus +1 AP tim pada giliran berikutnya.',
      liteDesc: 'Tembak 1 musuh, curi energi Ultimate-nya, dan tambah +1 AP tim.',
    },
  },
  {
    id: 'mio',
    name: 'Mio Takamiya',
    title: 'Origin Spirit',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'limited',
    origin: 'Another Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/mio.jpeg',
    ultimateArt: '/ultimates/mio_ult.webp',
    element: 'ARC',
    ambientColor: {
      name: 'Celestial Azure',
      hex: '#38bdf8',
      secondaryHex: '#60a5fa',
      glowClass: 'shadow-sky-400/60 text-sky-300',
    },
    maxHp: 2800,
    baseAtk: 290,
    speed: 118,
    passiveKey: 'origin_spirit_aura',
    passiveDesc:
      'Origin Spirit berketahanan tinggi (2800 HP) yang menopang daya serang AoE dan pemulihan tim.',
    passiveLite: 'Petarung ber-HP besar yang menggabungkan serangan area dengan pemulihan tim.',
    ultimate: {
      name: 'Ain Soph Aur',
      effectKey: 'ain_soph_aur',
      targetType: 'all_enemies',
      desc: 'Gelombang cahaya pemusnah ke seluruh musuh (AoE) yang menembus 50% Shield, sekaligus memulihkan 20% Max HP seluruh rekan satu tim.',
      liteDesc: 'Serangan area menembus setengah Shield musuh sekaligus memulihkan seluruh tim.',
    },
  },
  {
    id: 'origami',
    name: 'Origami Tobiichi',
    title: 'Angel Metatron',
    roleClass: 'support',
    rarity: 'S',
    pool: 'limited',
    origin: 'Another Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/origami.jpeg',
    ultimateArt: '/ultimates/origami_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Radiant Gold',
      hex: '#facc15',
      secondaryHex: '#fef08a',
      glowClass: 'shadow-yellow-400/60 text-yellow-300',
    },
    maxHp: 1850,
    baseAtk: 245,
    speed: 134,
    passiveKey: 'angel_metatron_wings',
    passiveDesc:
      'Inisiator berkecepatan tertinggi (134 SPD) yang mengungguli tempo Clash untuk melindungi dan mempercepat tim.',
    passiveLite: 'Unit pendukung berkecepatan tinggi untuk memicu Shield dan kecepatan tim lebih dulu.',
    ultimate: {
      name: 'Metatron: Artelif',
      effectKey: 'metatron_artelif',
      targetType: 'lowest_enemy',
      desc: 'Rentetan laser cahaya ke target musuh dengan HP terendah, memberi 350 Shield ke seluruh tim, dan meningkatkan SPD seluruh tim selama 2 ronde.',
      liteDesc: 'Tembak musuh paling lemah sambil memberi Shield dan SPD untuk seluruh tim.',
    },
  },
  {
    id: 'tohka',
    name: 'Tohka Yatogami',
    title: 'Sandalphon Sovereign',
    roleClass: 'striker',
    rarity: 'S',
    pool: 'limited',
    origin: 'Another Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    portrait: '/portraits/tohka.jpeg',
    ultimateArt: '/ultimates/tohka_ult.webp',
    element: 'ARC',
    ambientColor: {
      name: 'Astral Violet',
      hex: '#a855f7',
      secondaryHex: '#c084fc',
      glowClass: 'shadow-purple-500/60 text-purple-300',
    },
    maxHp: 2300,
    baseAtk: 265,
    speed: 122,
    passiveKey: 'sandalphon_blade',
    passiveDesc:
      'Pendekar Sandalphon dengan daya hancur tinggi yang mampu meruntuhkan pertahanan Shield lawan.',
    passiveLite: 'Penghancur pertahanan yang dirancang untuk merobohkan Shield lawan.',
    ultimate: {
      name: 'Halvanhelev: Last Sword',
      effectKey: 'halvanhelev_last_sword',
      targetType: 'single_enemy',
      desc: 'Menghancurkan seluruh Shield musuh terlebih dahulu sebelum memberi Burst Damage masif ke 1 target utama dan damage percikan (40%) ke musuh di sebelahnya.',
      liteDesc: 'Hancurkan seluruh Shield target lalu tebas keras beserta percikan ke samping.',
    },
  },
  {
    id: 'saitama',
    name: 'Saitama',
    title: 'One-Punch Anomaly',
    roleClass: 'executor',
    rarity: 'S',
    pool: 'limited',
    origin: 'Hero Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    attackType: 'melee',
    portrait: '/portraits/saitama.webp',
    ultimateArt: '/ultimates/saitama_ult.webp',
    element: 'PUR',
    ambientColor: {
      name: 'Crimson Cape',
      hex: '#dc2626',
      secondaryHex: '#facc15',
      glowClass: 'shadow-red-500/60 text-red-400',
    },
    maxHp: 2650,
    baseAtk: 315,
    speed: 120,
    passiveKey: 'execution_instinct',
    passiveDesc:
      'Execution Instinct (Executor): Memberikan damage ke musuh dengan HP <35% memiliki 25% peluang langsung memicu EXECUTE! (Instant KO).',
    passiveLite: '25% peluang Instant KO (EXECUTE!) saat menyerang musuh ber-HP <35%.',
    ultimate: {
      name: 'Serious Punch',
      effectKey: 'serious_punch',
      targetType: 'single_enemy',
      desc: 'Serious Punch ke 1 target musuh (260% ATK, menembus 50% Shield) serta menyebarkan 40% damage ke unit di sebelahnya.',
      liteDesc: 'Burst tunggal masif yang menembus 50% Shield + splash ke samping.',
    },
  },
  {
    id: 'cosmic-garou',
    name: 'Cosmic Garou',
    title: 'Awakened Cosmic Fear',
    roleClass: 'executor',
    rarity: 'S',
    pool: 'limited',
    origin: 'Hero Dimension',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    attackType: 'ranged',
    portrait: '/portraits/cosmic_garou.webp',
    ultimateArt: '/ultimates/cosmic_garou_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Cosmic Void',
      hex: '#6366f1',
      secondaryHex: '#c084fc',
      glowClass: 'shadow-indigo-500/60 text-indigo-300',
    },
    maxHp: 2300,
    baseAtk: 295,
    speed: 132,
    passiveKey: 'execution_instinct',
    passiveDesc:
      'Execution Instinct (Executor): Memberikan damage ke musuh dengan HP <35% memiliki 25% peluang langsung memicu EXECUTE! (Instant KO).',
    passiveLite: '25% peluang Instant KO (EXECUTE!) saat menyerang musuh ber-HP <35%.',
    ultimate: {
      name: 'Gamma Ray Burst',
      effectKey: 'gamma_ray_burst',
      targetType: 'all_enemies',
      desc: 'Ledakan radiasi kosmik ke seluruh musuh (160% ATK AoE) dan menerapkan DEF Down (-30%) selama 2 ronde.',
      liteDesc: 'Serangan area kosmik masif ke seluruh musuh + DEF Down 2 ronde.',
    },
  },
  {
    id: 'khufra',
    name: 'Khufra',
    title: 'Volcanic Overlord',
    roleClass: 'vanguard',
    rarity: 'S',
    pool: 'limited',
    origin: 'Land of Dawn',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    attackType: 'melee',
    portrait: '/portraits/khufra_volcanic_overlord.webp',
    ultimateArt: '/ultimates/khufra_volcanic_overlord_ult.webp',
    element: 'ABY',
    ambientColor: {
      name: 'Volcanic Magma',
      hex: '#ea580c',
      secondaryHex: '#facc15',
      glowClass: 'shadow-orange-500/60 text-orange-400',
    },
    maxHp: 3150,
    baseAtk: 215,
    speed: 108,
    passiveKey: 'tyrant_bulwark',
    passiveDesc:
      'Volcanic Bulwark: Selama Khufra memiliki Shield, seluruh damage yang masuk kepadanya berkurang 15%.',
    passiveLite: 'Mengurangi 15% damage yang masuk selama Khufra masih memiliki Shield.',
    ultimate: {
      name: "Tyrant's Rage",
      effectKey: 'tyrants_rage',
      targetType: 'all_enemies',
      desc: 'Hantaman vulkanik ke seluruh musuh (145% ATK AoE, ekstra +35% damage ke barisan depan) sekaligus memasang Shield 20% Max HP untuk Khufra.',
      liteDesc: 'Serangan area vulkanik (lebih sakit ke Frontline) + Shield diri 20% Max HP.',
    },
  },
  {
    id: 'nolan',
    name: 'Nolan',
    title: 'Multiverse Sea Navigator',
    roleClass: 'executor',
    rarity: 'S',
    pool: 'limited',
    origin: 'Land of Dawn',
    obtainMethod: 'limited_banner',
    isAvailable: true,
    attackType: 'melee',
    portrait: '/portraits/nolan_multiverse_sea_navigator.webp',
    ultimateArt: '/ultimates/nolan_multiverse_sea_navigator_ult.webp',
    element: 'TEC',
    ambientColor: {
      name: 'Multiverse Cyan',
      hex: '#06b6d4',
      secondaryHex: '#818cf8',
      glowClass: 'shadow-cyan-400/60 text-cyan-300',
    },
    maxHp: 2250,
    baseAtk: 295,
    speed: 136,
    passiveKey: 'execution_instinct',
    passiveDesc:
      'Execution Instinct (Executor): Memberikan damage ke musuh dengan HP <35% memiliki 25% peluang langsung memicu EXECUTE! (Instant KO).',
    passiveLite: '25% peluang Instant KO (EXECUTE!) saat menyerang musuh ber-HP <35%.',
    ultimate: {
      name: 'Fracture: Nexus',
      effectKey: 'fracture_nexus',
      targetType: 'single_enemy',
      desc: 'Tebasan dimensional ke 1 target musuh (235% ATK, menembus 60% Shield) disertai pasif Executor untuk memicu EXECUTE! pada HP <35%.',
      liteDesc: 'Burst tunggal penembus 60% Shield dengan peluang EXECUTE! pada HP <35%.',
    },
  },
];

const RANGED_CHARACTER_IDS = new Set([
  'hannah',
  'rihan',
  'laura',
  'reina',
  'aileen',
  'karin',
  'gojo',
  'sukuna',
  'kurumi',
  'mio',
  'origami',
]);

for (const char of CHARACTERS) {
  if (!char.attackType) {
    char.attackType =
      RANGED_CHARACTER_IDS.has(char.id) ||
      char.roleClass === 'support' ||
      char.roleClass === 'tactician'
        ? 'ranged'
        : 'melee';
  }
}

export const CHARACTER_MAP = Object.fromEntries(
  CHARACTERS.map((char) => [char.id, char])
);

export function getCharacterAttackType(charOrId) {
  const char =
    typeof charOrId === 'string' ? CHARACTER_MAP[charOrId] : charOrId;
  if (!char) return 'melee';
  return (
    char.attackType ||
    (RANGED_CHARACTER_IDS.has(char.id) ||
    char.roleClass === 'support' ||
    char.roleClass === 'tactician'
      ? 'ranged'
      : 'melee')
  );
}

export const AVAILABLE_CHARACTERS = CHARACTERS.filter(
  (char) => char.isAvailable !== false
);

export const STANDARD_S_POOL = AVAILABLE_CHARACTERS.filter(
  (char) => char.pool === 'standard'
);

export const LIMITED_S_POOL = AVAILABLE_CHARACTERS.filter(
  (char) => char.pool === 'limited'
);

export function getCharacterById(id) {
  return CHARACTER_MAP[id] ?? null;
}

export function getCharacterObtainLabel(char) {
  if (!char) return 'Standard Banner';
  if (char.obtainMethod === 'event') return 'Event Exorcist x Sorcerer';
  if (char.pool === 'limited') return 'Limited Banner';
  return 'Standard Banner';
}

export const CHARACTER_FACTIONS = [
  { id: 'all', label: 'All' },
  { id: 'astral', label: 'Astral Origins' },
  { id: 'jjk', label: 'Jujutsu Kaisen' },
  { id: 'dal', label: 'Date A Live' },
  { id: 'opm', label: 'OPM' },
  { id: 'dawn', label: 'Land of Dawn' },
];

export function getCharacterFaction(char) {
  if (!char) return 'astral';
  if (char.origin === 'Outer Rift') return 'jjk';
  if (char.origin === 'Another Dimension') return 'dal';
  if (char.origin === 'Hero Dimension') return 'opm';
  if (char.origin === 'Land of Dawn') return 'dawn';
  return 'astral';
}

export function getCharacterPassiveText(char, infoMode = 'full') {
  if (!char) return '';
  if (infoMode === 'lite' && char.passiveLite) return char.passiveLite;
  return char.passiveDesc || '';
}

export function getCharacterUltimateText(char, infoMode = 'full') {
  if (!char?.ultimate) return '';
  if (infoMode === 'lite' && char.ultimate.liteDesc) return char.ultimate.liteDesc;
  return char.ultimate.desc || '';
}
