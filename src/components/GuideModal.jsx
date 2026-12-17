import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  HeartHandshake,
  Lock,
  Shield,
  Shuffle,
  Skull,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AVAILABLE_CHARACTERS,
  CHARACTER_CLASSES,
  CHARACTER_FACTIONS,
  CLASS_META,
  ELEMENTS,
  getCharacterFaction,
  getCharacterObtainLabel,
  getCharacterPassiveText,
  getCharacterUltimateText,
} from '../data/characters.js';
import { CHAOS_CARDS, EFFECT_CARDS, getCardDescription } from '../data/cards.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import { useInfoMode } from '../utils/infoMode.js';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import InfoModeToggle from './shared/InfoModeToggle.jsx';

const GUIDE_TABS = [
  { id: 'basics', label: 'Dasar & Mekanik', icon: BookOpen },
  { id: 'characters', label: 'List Karakter', icon: Users },
  { id: 'chaos', label: 'Effect & Chaos Cards', icon: Sparkles },
];

const CLASS_GUIDE = [
  {
    id: 'vanguard',
    icon: Shield,
    accent: 'text-[#5B8FB9]',
    fullDesc:
      'Penahan serangan depan dengan HP tinggi dan Shield tim (Arthur, Damian, Han, Mahoraga). Menyerap fokus aggro lawan di Slot 1–2.',
    liteDesc: 'Penahan serangan depan yang melindungi tim lewat HP tinggi dan Shield.',
  },
  {
    id: 'striker',
    icon: Swords,
    accent: 'text-[#C76D6D]',
    fullDesc:
      'Penghasil damage utama dan penghancur Shield (Kaito, Ryan, Gojo, Sukuna, Mio, Tohka). Mengandalkan scaling ATK dan burst damage.',
    liteDesc: 'Penyerang utama untuk memberi burst damage dan menembus Shield lawan.',
  },
  {
    id: 'executor',
    icon: Skull,
    accent: 'text-[#FCA5A5]',
    fullDesc:
      'Finisher mematikan dengan pasif alami Execution Instinct (Riku, Saitama, Cosmic Garou): memberi damage ke musuh ber-HP <35% memiliki 25% peluang langsung memicu EXECUTE! (Instant KO).',
    liteDesc: 'Finisher ber-pasif Execution Instinct (25% EXECUTE! ke musuh HP <35%).',
  },
  {
    id: 'support',
    icon: HeartHandshake,
    accent: 'text-[#6BA384]',
    fullDesc:
      'Pemulih HP, penghapus Debuff, pemberi Shield & energi tim (Laura, Aileen, Karin, Origami). Menjaga tempo sustain tim tetap stabil.',
    liteDesc: 'Menjaga daya tahan tim lewat Heal, Cleanse Debuff, Shield, dan Energi.',
  },
  {
    id: 'tactician',
    icon: Crosshair,
    accent: 'text-[#C8A97E]',
    fullDesc:
      'Pengendali giliran, penyegel aksi, card draw, dan Debuff (Hannah, Rihan, Reina, Kurumi). Mengatur efisiensi AP dan ritme Clash.',
    liteDesc: 'Mengendalikan tempo duel melalui Debuff, segel aksi, dan manipulasi AP.',
  },
];

const GLOSSARY_ITEMS = [
  {
    title: 'Formasi Lineup & Rekomendasi',
    tag: 'Menu Lineup',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
    fullDesc:
      'Atur hingga 4 unit lewat seret-dan-lepas (drag & drop) atau ketuk, simpan 3 Preset pribadi, atau pakai Rekomendasi Lineup siap tempur. Slot bebas dikosongkan sementara lewat tombol silang atau Clear All, dan validasi minimal 1 karakter hanya dicek saat masuk duel.',
    liteDesc:
      'Atur 1–4 karakter, gunakan Rekomendasi Lineup instan, atau kosongkan slot kapan saja sebelum duel.',
  },
  {
    title: 'Astral Energy (AP) & Clash SPD',
    tag: '3 AP / Ronde',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
    fullDesc:
      'Setiap tim mendapat 3 AP dasar per ronde untuk kartu Buff, Debuff, Effect, dan Chaos (Hannah mendiskon 1 AP kartu Buff pertama tiap giliran). Saat Execute Clash ditekan, semua unit hidup menyerang dari SPD tertinggi ke terendah.',
    liteDesc:
      'Setiap ronde tersedia 3 AP untuk memainkan kartu, lalu unit menyerang berdasar urutan SPD tertinggi.',
  },
  {
    title: 'Shield Cap & Shield Decay',
    tag: 'Cap 100% · -25%/Ronde',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
    fullDesc:
      'Nilai Shield maksimal tiap unit dibatasi 100% dari Max HP. Setiap pergantian ronde baru, sisa Shield seluruh unit yang hidup berkurang 25% (dikalikan 0.75) agar pertandingan tidak macet tanpa batas.',
    liteDesc:
      'Shield maksimal sebesar 100% Max HP dan berkurang 25% setiap memasuki ronde baru.',
  },
  {
    title: 'Astral Fatigue (Sudden Death)',
    tag: 'Aktif Ronde 12+',
    tone: 'text-[#C76D6D] border-[#C76D6D]/40 bg-[#C76D6D]/10',
    fullDesc:
      'Mulai Ronde 12 ke atas, Astral Fatigue menumpuk 1 stack tiap ronde: Damage serangan semua unit naik +15% per stack, sedangkan efektivitas Heal dan Shield berkurang 12% per stack (batas minimum efektivitas 10%).',
    liteDesc:
      'Mulai Ronde 12+, damage semua unit terus meningkat sementara efektivitas Heal & Shield terus menurun.',
  },
  {
    title: 'Weighted Aggro & Anti-Focus Fire',
    tag: 'AI Targeting',
    tone: 'text-[#6BA384] border-[#6BA384]/40 bg-[#6BA384]/10',
    fullDesc:
      'Jika tidak ada status Taunt, AI memilih target berbobot: unit depan (Slot 1–2) berbobot 35 dan unit belakang (Slot 3–4) berbobot 15. Pada Ronde 1–3, target yang sama maksimal diserang 2 kali per giliran bila masih ada rekan lain yang hidup.',
    liteDesc:
      'AI lebih sering menyerang barisan depan dan membatasi focus-fire di 3 ronde awal.',
  },
  {
    title: 'Rework Mahoraga (Patch v1.5)',
    tag: 'S-Limited',
    tone: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
    fullDesc:
      'Ultimate Sword of Extermination mencuri 100% Shield target untuk Mahoraga dan memberi bonus +35% nilai Shield curian ke setiap rekan hidup. Pasifnya memberi Adaptive Immunity Resonance (membagikan Kebal Debuff 1 ronde ke tim saat terkena debuff imun) serta Last Stand Inheritance (+35% total ATK dasar rekan yang gugur secara permanen, terpicu sekali).',
    liteDesc:
      'Curi 100% Shield musuh plus 35% bonus Shield ke tim, bagikan kebal debuff, dan warisi ATK saat sendiri.',
  },
  {
    title: 'Chaos Card & Aturan Ronde',
    tag: 'R1: 0 · R2: 1 · R3+: 2–3',
    tone: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
    fullDesc:
      'Kartu efek acak berskala arena. Kemunculannya sinkron di Solo dan PvP: Ronde 1 tidak muncul (0 kartu), Ronde 2 muncul tepat 1 kartu, dan Ronde 3+ muncul 2 hingga 3 kartu (batas maksimal 3 kartu aktif).',
    liteDesc:
      'Chaos Card tidak muncul di Ronde 1, muncul 1 kartu di Ronde 2, dan 2–3 kartu sejak Ronde 3+.',
  },
  {
    title: 'Free Ticket vs Paid Ticket & Info Mode',
    tag: '1.6% vs 6.6%',
    tone: 'text-[#0184FF] border-[#0184FF]/40 bg-[#0184FF]/10',
    fullDesc:
      'Free Ticket (ditukar 160 Shard) memiliki peluang dasar S-Rank 1.6%, sedangkan Paid Ticket (ditukar 160 Prism) memiliki peluang 6.6% (+5% boost). Keduanya tercatat terpisah dan berbagi Hard Pity 90 antar Limited Banner. Gunakan toggle Lengkap / Lite di Settings, Detail Karakter, atau header Codex untuk mengatur kedalaman teks.',
    liteDesc:
      'Free Ticket (1.6%) dan Paid Ticket (6.6%) tercatat terpisah dengan Hard Pity 90 bersama; teks dapat diubah antara Lengkap dan Lite.',
  },
  {
    title: 'Rush Break (5v5 Turn-Based · Astral Energy)',
    tag: 'FREE-SELECT & 1 MORE!',
    tone: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
    fullDesc:
      'Mode 5v5 Character-Driven menggunakan Team AE bersama (mulai 3 AE, maks 6 AE). Bebas klik salah satu dari 5 unit yang belum beraksi: kotak DECK otomatis menampilkan 3 kartu khas karakter tersebut — Basic Attack (0 AE, memberi +1 AE), Skill (1–2 AE sesuai pasif/peran karakter), dan Ultimate (0 AE saat gauge 100%). Saat Break Meter musuh mencapai 0 (BREAK!), musuh terkena Stun (+40% DMG) dan unit penyerang mendapat 1 MORE! serta kartu ke-4 Swap Card (0 AE) untuk mengoper aksi ekstra (+20% DMG/Shield) ke rekan lain.',
    liteDesc:
      'Turn-based 5v5 memakai Team AE (3–6 AE). Bebas pilih unit untuk memakai Basic (+1 AE), Skill, dan Ultimate khasnya; BREAK! membuka 1 MORE! & Swap Card (+20%).',
  },
];

export default function GuideModal({
  isOpen,
  ownedCharacters = [],
  equippedSkins = {},
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('basics');
  const [factionFilter, setFactionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [selectedCharId, setSelectedCharId] = useState(
    () => AVAILABLE_CHARACTERS[0]?.id || null
  );
  const [infoMode] = useInfoMode();
  useBodyScrollLock(isOpen);

  if (!isOpen || typeof document === 'undefined') return null;

  const filteredCharacters = AVAILABLE_CHARACTERS.filter((char) => {
    if (factionFilter !== 'all' && getCharacterFaction(char) !== factionFilter) {
      return false;
    }
    if (classFilter !== 'all' && char.roleClass !== classFilter) {
      return false;
    }
    return true;
  });

  const activeDetailChar =
    filteredCharacters.find((c) => c.id === selectedCharId) ||
    filteredCharacters[0] ||
    null;

  return createPortal(
    <div
      className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-0 backdrop-blur-xs lg:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter fixed inset-0 flex h-[100dvh] max-h-none w-screen max-w-none flex-col overflow-hidden rounded-none border-0 bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl lg:static lg:inset-auto lg:h-[min(88dvh,780px)] lg:max-h-[88dvh] lg:w-full lg:max-w-4xl lg:rounded-2xl lg:border lg:border-[var(--border-subtle)]"
      >
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 sm:py-3 lg:px-5 lg:py-3.5">
          <div>
            <p className="text-[12.5px] font-medium text-[var(--accent-astral)]">
              Codex &amp; Guide · Patch v1.5
            </p>
            <h2 className="font-display text-[18px] font-bold text-[var(--text-primary)] sm:text-[20px]">
              Panduan Duel &amp; Database Arena
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <InfoModeToggle compact />
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onClose();
              }}
              className="cursor-pointer rounded-[2px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
              aria-label="Tutup Panduan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 sm:px-4 lg:p-2 lg:px-5">
          {GUIDE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('tab_switch');
                  setActiveTab(tab.id);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] px-2 py-1.5 font-display text-[12.5px] font-semibold transition active:scale-[0.97] lg:py-2 lg:text-[13px] ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-[var(--accent-astral)]' : ''
                  }`}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          key={activeTab}
          className={`animate-tactical-enter flex min-h-0 flex-1 flex-col bg-[var(--bg-canvas)] ${
            activeTab === 'characters'
              ? 'overflow-y-auto p-3 sm:overflow-hidden sm:p-4 lg:p-5'
              : 'overflow-y-auto p-3.5 sm:p-4 lg:p-5'
          }`}
        >
          {activeTab === 'basics' && (
            <div className="space-y-4">
              {/* 1. Urutan Giliran */}
              <section className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-[var(--accent-astral)]" />
                  <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                    Urutan Giliran Duel (Per Ronde)
                  </h3>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-[2px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-astral)]">
                      1 · Fase Aksi
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Mainkan Kartu &amp; Ultimate
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {infoMode === 'lite'
                        ? 'Pakai 3 AP untuk Buff, Debuff, Effect, atau Chaos Card, lalu picu Ultimate jika Gauge 100%.'
                        : 'Belanjakan 3 AP untuk Buff sekutu, Debuff lawan, Kartu Efek, atau Chaos Card. Unit dengan Ultimate Gauge 100% mengaktifkan Ultimate tanpa biaya AP.'}
                    </p>
                  </div>
                  <div className="rounded-[2px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-gold)]">
                      2 · Fase Clash
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Serangan Berbasis SPD
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {infoMode === 'lite'
                        ? 'Tekan Execute Clash untuk menjalankan serangan seluruh unit dari SPD tertinggi.'
                        : 'Setelah menekan Execute Clash, seluruh unit hidup menyerang otomatis dari SPD tertinggi ke terendah (seri didahulukan sisi Pemain/Host).'}
                    </p>
                  </div>
                  <div className="rounded-[2px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-sage)]">
                      3 · Akhir Ronde
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Shield Decay, Fatigue &amp; Refill
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {infoMode === 'lite'
                        ? 'Status diproses, Shield berkurang 25%, tangan terisi lagi, dan Astral Fatigue aktif mulai Ronde 12+.'
                        : 'Efek racun diproses, Shield tersisa berkurang 25%, durasi status turun 1 ronde, tangan diisi hingga 5 kartu, Chaos Card baru muncul, dan Astral Fatigue bertambah sejak Ronde 12.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* 2. Pembagian Class / Role Lineup */}
              <section className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[var(--accent-gold)]" />
                    <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                      Sistem Class &amp; Peran Lineup
                    </h3>
                  </div>
                  <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                    4 Peran Utama Tim
                  </span>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {CLASS_GUIDE.map((cls) => {
                    const meta = CLASS_META[cls.id];
                    const ClsIcon = cls.icon;
                    return (
                      <div
                        key={cls.id}
                        className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1.5 font-display text-[14px] font-bold ${cls.accent}`}>
                            <ClsIcon className="h-4 w-4" />
                            {meta.label}
                          </span>
                          <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                            {meta.roleLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {infoMode === 'lite' ? cls.liteDesc : cls.fullDesc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3. Glossary Mekanik Tempur & Gacha */}
              <section className="grid gap-2.5 sm:grid-cols-2">
                {GLOSSARY_ITEMS.map((item, idx) => (
                  <div
                    key={item.title}
                    style={{ '--stagger-i': idx }}
                    className="animate-stagger-item rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                        {item.title}
                      </h4>
                      <span
                        className={`shrink-0 rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${item.tone}`}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {infoMode === 'lite' ? item.liteDesc : item.fullDesc}
                    </p>
                  </div>
                ))}
              </section>
            </div>
          )}

          {activeTab === 'characters' && (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-1 rounded-[2px] bg-[var(--bg-surface)] p-0.5">
                    {CHARACTER_CLASSES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          playCardSelect();
                          setClassFilter(c.id);
                        }}
                        className={`cursor-pointer rounded-[2px] px-2.5 py-1 text-[11.5px] font-semibold transition active:scale-[0.97] ${
                          classFilter === c.id
                            ? 'bg-[#0184FF] text-white'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_FACTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playCardSelect();
                          setFactionFilter(f.id);
                        }}
                        className={`cursor-pointer rounded-[2px] px-2.5 py-1 text-[11.5px] font-semibold transition active:scale-[0.97] ${
                          factionFilter === f.id
                            ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <span className="text-[12.5px] tabular-nums text-[var(--text-secondary)]">
                  {filteredCharacters.length} Karakter
                </span>
              </div>

              <div className="grid min-h-0 flex-1 gap-3 sm:grid-cols-[1.1fr_1fr] lg:gap-4">
                <div className="min-h-0 overflow-y-auto pr-1">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {filteredCharacters.map((char, idx) => {
                      const isOwned = ownedCharacters.includes(char.id);
                      const isSelected = activeDetailChar?.id === char.id;
                      const el = ELEMENTS[char.element];
                      const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
                      return (
                        <button
                          key={char.id}
                          type="button"
                          style={{ '--stagger-i': idx }}
                          onMouseEnter={playMenuHover}
                          onClick={() => {
                            playCardSelect();
                            setSelectedCharId(char.id);
                          }}
                          className={`animate-stagger-item cursor-pointer overflow-hidden rounded-[2px] border p-2 text-left transition active:scale-[0.97] ${
                            isSelected
                              ? 'border-[#0184FF] bg-[var(--bg-elevated)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[2px] bg-[#111317]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                              className={`h-full w-full object-cover object-top ${
                                !isOwned ? 'opacity-80 grayscale-[35%]' : ''
                              }`}
                            />
                            <span
                              className={`absolute left-1 top-1 rounded-[2px] px-1 text-[9px] font-bold ${el.badgeClass}`}
                            >
                              {char.element}
                            </span>
                            <span
                              className={`absolute right-1 top-1 rounded-[2px] px-1 text-[9px] font-bold ${
                                char.pool === 'limited'
                                  ? 'bg-[#C8A97E] text-[#111317]'
                                  : 'bg-[#111317]/85 text-[#ECEEF2]'
                              }`}
                            >
                              {char.pool === 'limited' ? 'S-Ltd' : 'S-Std'}
                            </span>
                            <span
                              className={`absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold ${
                                isOwned
                                  ? 'bg-[#6BA384] text-[#111317]'
                                  : 'bg-[#111317]/85 text-[#8E96A4]'
                              }`}
                            >
                              {isOwned ? (
                                <>
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Dimiliki
                                </>
                              ) : (
                                <>
                                  <Lock className="h-2.5 w-2.5" /> Terkunci
                                </>
                              )}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-1">
                            <p className="truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                              {char.name}
                            </p>
                            <ClassBadge character={char} size="xs" />
                          </div>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {getCharacterObtainLabel(char)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeDetailChar && (() => {
                  const detailVisuals = resolveCharacterVisuals(
                    activeDetailChar,
                    ownedCharacters.includes(activeDetailChar.id) ? equippedSkins : {}
                  );
                  return (
                    <div className="min-h-0 overflow-y-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                      <div className="flex items-start gap-3">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[2px] bg-[#111317]">
                          <CharacterArt
                            src={detailVisuals.portrait}
                            fallbackSrc={detailVisuals.fallbackPortrait}
                            alt={activeDetailChar.name}
                            name={activeDetailChar.name}
                            ambientColor={activeDetailChar.ambientColor}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <ClassBadge character={activeDetailChar} showRoleSubtitle />
                            <span
                              className={`rounded-[2px] px-2 py-0.5 text-[11px] font-semibold ${
                                activeDetailChar.pool === 'limited'
                                  ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                                  : 'bg-[var(--accent-astral)]/12 text-[var(--accent-astral)]'
                              }`}
                            >
                              {activeDetailChar.pool === 'limited'
                                ? `S-Limited · ${activeDetailChar.origin || 'Exclusive'}`
                                : 'S-Standard · OG'}
                            </span>
                            <span
                              className={`rounded-[2px] px-2 py-0.5 text-[11px] font-semibold ${
                                ELEMENTS[activeDetailChar.element].badgeClass
                              }`}
                            >
                              {ELEMENTS[activeDetailChar.element].label}
                            </span>
                          </div>
                          <h3 className="mt-1 font-display text-[18px] font-bold text-[var(--text-primary)]">
                            {activeDetailChar.name}
                          </h3>
                          <p className="text-[13px] text-[var(--text-secondary)]">
                            {activeDetailChar.title}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-[2px] bg-[var(--bg-canvas)] p-2.5 text-center text-[13px] tabular-nums">
                        <div>
                          <span className="block text-[11px] text-[var(--text-secondary)]">HP</span>
                          <span className="font-bold text-[var(--accent-sage)]">
                            {activeDetailChar.maxHp}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[var(--text-secondary)]">ATK</span>
                          <span className="font-bold text-[var(--accent-gold)]">
                            {activeDetailChar.baseAtk}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[var(--text-secondary)]">SPD</span>
                          <span className="font-bold text-[var(--accent-astral)]">
                            {activeDetailChar.speed}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2.5 text-[13px]">
                        <div className="rounded-[2px] bg-[var(--bg-canvas)] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-[var(--accent-astral)]">
                              Pasif
                            </p>
                            <span className="text-[10.5px] font-semibold text-[var(--text-secondary)]">
                              {infoMode === 'lite' ? 'Lite' : 'Lengkap'}
                            </span>
                          </div>
                          <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                            {getCharacterPassiveText(activeDetailChar, infoMode)}
                          </p>
                        </div>

                        <div className="rounded-[2px] bg-[var(--bg-canvas)] p-3">
                          <p className="font-semibold text-[var(--accent-gold)]">
                            Ultimate · {activeDetailChar.ultimate.name}
                          </p>
                          <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                            {getCharacterUltimateText(activeDetailChar, infoMode)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between rounded-[2px] bg-[var(--bg-canvas)] px-3 py-2.5 text-[13px]">
                          <span className="text-[var(--text-secondary)]">Sumber Perolehan</span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {getCharacterObtainLabel(activeDetailChar)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {activeTab === 'chaos' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-[13px] text-[var(--text-primary)]">
                  <span>
                    <strong className="text-[var(--accent-astral)]">4 Kartu Efek Taktis (Command Cards):</strong>{' '}
                    {infoMode === 'lite'
                      ? 'Kartu aksi instan untuk energi, Shield tim, pengurangan DEF, dan pemulihan HP.'
                      : 'Masuk dalam Action Deck Pemain maupun Enemy AI dengan dukungan SFX prosedural terdedikasi.'}
                  </span>
                  <span className="rounded-[2px] bg-[var(--accent-astral)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-astral)]">
                    v1.5 Tactical Pool
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {EFFECT_CARDS.map((card, idx) => (
                    <div
                      key={card.id}
                      style={{ '--stagger-i': idx }}
                      className="animate-stagger-item flex flex-col justify-between gap-2 rounded-[2px] border border-[#5B8FB9]/35 bg-[var(--bg-surface)] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#0184FF]/15 text-[#0184FF]">
                            <Zap className="h-4 w-4" />
                          </span>
                          <div>
                            <span className="text-[12px] font-medium tabular-nums text-[#5B8FB9]">
                              Effect #{card.number} · {card.targetType === 'single_enemy' ? 'Target Enemy' : 'Instant Command'}
                            </span>
                            <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                              {card.name}
                            </h4>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[var(--accent-astral)]/12 px-2 py-0.5 text-[12px] font-bold tabular-nums text-[var(--accent-astral)]">
                          <Zap className="h-3 w-3" />
                          {card.apCost} AP
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {getCardDescription(card, infoMode)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-[13px] tabular-nums text-[var(--text-primary)]">
                  <strong className="text-[var(--accent-gold)]">Aturan Kemunculan Chaos Card:</strong>{' '}
                  Ronde 1 = <strong>0 kartu</strong> · Ronde 2 = <strong>1 kartu</strong> · Ronde 3+ = <strong>2–3 kartu</strong> (maksimal 3 aktif).
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CHAOS_CARDS.map((card, idx) => (
                    <div
                      key={card.id}
                      style={{ '--stagger-i': idx }}
                      className="animate-stagger-item flex flex-col justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
                            {card.effectKey === 'swap_hp_percent' ||
                            card.effectKey === 'shuffle_positions_and_hp_pool' ? (
                              <Shuffle className="h-4 w-4" />
                            ) : card.effectKey === 'coinflip_double_or_wipe_buffs' ? (
                              <Shield className="h-4 w-4" />
                            ) : card.effectKey === 'random_unit_45_true_dmg' ? (
                              <Flame className="h-4 w-4" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <span className="text-[12px] font-medium tabular-nums text-[var(--accent-gold)]">
                              Chaos #{card.number}
                            </span>
                            <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                              {card.name}
                            </h4>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[var(--accent-astral)]/12 px-2 py-0.5 text-[12px] font-bold tabular-nums text-[var(--accent-astral)]">
                          <Zap className="h-3 w-3" />
                          {card.apCost} AP
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {getCardDescription(card, infoMode)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
