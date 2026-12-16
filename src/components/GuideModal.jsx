import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AVAILABLE_CHARACTERS,
  CHARACTER_FACTIONS,
  ELEMENTS,
  getCharacterFaction,
  getCharacterObtainLabel,
} from '../data/characters.js';
import { CHAOS_CARDS } from '../data/cards.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

const GUIDE_TABS = [
  { id: 'basics', label: 'Dasar & Istilah', icon: BookOpen },
  { id: 'characters', label: 'List Karakter', icon: Users },
  { id: 'chaos', label: 'List Chaos Card', icon: Sparkles },
];

const GLOSSARY_ITEMS = [
  {
    title: 'Astral Energy (AP)',
    tag: '3 AP / Ronde',
    tone: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
    desc: 'Sumber daya taktis untuk memainkan kartu Buff, Debuff, maupun Chaos di fase Aksi. Setiap tim mendapat 3 AP dasar per ronde (Hannah mendiskon 1 AP kartu Buff pertama tiap ronde).',
  },
  {
    title: 'Shield',
    tag: 'Pertahanan',
    tone: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    desc: 'Lapisan pelindung yang menyerap damage sebelum HP berkurang. Beberapa efek seperti Hollow Purple menembus Shield 100%, Ain Soph Aur menembus 50%, sedangkan Halvanhelev & Sword of Extermination dapat menghancurkan atau mencuri Shield.',
  },
  {
    title: 'SPD (Speed)',
    tag: 'Urutan Clash',
    tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    desc: 'Menentukan urutan giliran menyerang saat fase Clash berlangsung. Unit dengan SPD tertinggi menyerang lebih dulu (jika seri, kubu Pemain/Host didahulukan).',
  },
  {
    title: 'Buff & Debuff',
    tag: 'Status Taktis',
    tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    desc: 'Buff memperkuat sekutu (Overclock +60% ATK, Double Strike 2x Clash, Mirror Ward pantul debuff, Overdrive Relay +25% SPD). Debuff melemahkan lawan (Mugen Binding skip Clash, Armor Fracture +40% damage, Spirit Sickness racun 15% Max HP, Parasite Tether curi heal, Spatial Lockdown segel aksi & Ultimate, Terminalia isolasi penuh 1 ronde).',
  },
  {
    title: 'Chaos Card & Aturan Ronde',
    tag: 'R1: 0 • R2: 1 • R3+: 2–3',
    tone: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
    desc: 'Kartu efek ekstrem berskala arena. Kemunculannya diatur ketat per ronde: Ronde 1 tidak muncul (0 kartu), Ronde 2 muncul tepat 1 kartu, dan Ronde 3+ muncul 2 hingga 3 kartu (maksimal 3 kartu aktif). Aturan ini sinkron di mode Solo maupun PvP Realtime.',
  },
  {
    title: 'Gacha Pity 90, Rate Off/On & Tiket',
    tag: 'Ekonomi & Summon',
    tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    desc: 'Hard Pity menjamin S-Rank pada tarikan ke-90 (pity Limited dibagikan ke seluruh Limited Banner: Han, Date A Live, Sukuna & Gojo). Jika mendapat S-Rank Non-Featured di banner Limited (50/50 Rate Off), status menjadi Rate On sehingga S-Rank Limited berikutnya dijamin Featured. F2P Ticket (160 Shard) memiliki base rate 1.6%, sedangkan Paid Ticket (160 Prism) mendapat +5% rate menjadi 6.6%. Duplikat S-Rank dikonversi menjadi +320 Astral Shard.',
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
  const [selectedCharId, setSelectedCharId] = useState(
    () => AVAILABLE_CHARACTERS[0]?.id || null
  );

  if (!isOpen) return null;

  const filteredCharacters = AVAILABLE_CHARACTERS.filter((char) => {
    if (factionFilter === 'all') return true;
    return getCharacterFaction(char) === factionFilter;
  });

  const activeDetailChar =
    filteredCharacters.find((c) => c.id === selectedCharId) ||
    filteredCharacters[0] ||
    null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 backdrop-blur-xs sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A0E17] shadow-2xl"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#111827] px-4 py-3 sm:px-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-400">
              // TACTICAL CODEX & PANDUAN
            </p>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Panduan Duel & Database Arena
            </h2>
          </div>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onClose();
            }}
            className="cursor-pointer rounded-lg border border-white/10 bg-[#0A0E17] p-2 text-slate-300 transition hover:border-white/25 hover:text-white"
            aria-label="Tutup Panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 3 Navigation Tabs */}
        <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/10 bg-[#0D1320] p-2 sm:px-5">
          {GUIDE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  setActiveTab(tab.id);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-display text-[11px] font-bold transition sm:text-xs ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/5 bg-[#111827]/70 text-slate-400 hover:border-white/15 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body Content */}
        <div
          className={`flex min-h-0 flex-1 flex-col ${
            activeTab === 'characters' ? 'overflow-hidden p-3 sm:p-5' : 'overflow-y-auto p-4 sm:p-5'
          }`}
        >
          {/* TAB 1: DASAR & ISTILAH */}
          {activeTab === 'basics' && (
            <div className="space-y-4">
              {/* Urutan Giliran */}
              <section className="rounded-lg border border-white/10 bg-[#111827] p-4">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-cyan-400" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                    Urutan Giliran Duel (Per Ronde)
                  </h3>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-md border border-white/10 bg-[#0A0E17] p-3">
                    <span className="font-mono text-[10px] font-bold text-cyan-400">
                      01 // FASE AKSI
                    </span>
                    <p className="mt-1 font-display text-xs font-bold text-white">
                      Mainkan Kartu & Ultimate
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Gunakan 3 AP untuk Buff sekutu, Debuff lawan, atau Chaos Card. Jika Ultimate Gauge mencapai 100%, aktifkan Ultimate tanpa biaya AP.
                    </p>
                  </div>
                  <div className="rounded-md border border-white/10 bg-[#0A0E17] p-3">
                    <span className="font-mono text-[10px] font-bold text-amber-400">
                      02 // FASE CLASH
                    </span>
                    <p className="mt-1 font-display text-xs font-bold text-white">
                      Serangan Berbasis SPD
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Setelah menekan Execute Clash, seluruh unit yang hidup saling menyerang otomatis dari SPD tertinggi ke terendah.
                    </p>
                  </div>
                  <div className="rounded-md border border-white/10 bg-[#0A0E17] p-3">
                    <span className="font-mono text-[10px] font-bold text-emerald-400">
                      03 // AKHIR RONDE
                    </span>
                    <p className="mt-1 font-display text-xs font-bold text-white">
                      Tick Status & Refill Deck
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Efek Spirit Sickness diproses, durasi status berkurang 1 ronde, tangan diisi ulang hingga 5 kartu, dan Chaos Card ronde baru muncul.
                    </p>
                  </div>
                </div>
              </section>

              {/* Glosarium */}
              <section className="grid gap-2.5 sm:grid-cols-2">
                {GLOSSARY_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-white/10 bg-[#111827] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-white">
                        {item.title}
                      </h4>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${item.tone}`}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 2: LIST KARAKTER */}
          {activeTab === 'characters' && (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
              {/* Sticky Faction Filter Bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {CHARACTER_FACTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setFactionFilter(f.id);
                      }}
                      className={`cursor-pointer rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                        factionFilter === f.id
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-white/10 bg-[#111827] text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {filteredCharacters.length} Karakter Aktif
                </span>
              </div>

              <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
                {/* Scrollable Character Grid */}
                <div className="min-h-0 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filteredCharacters.map((char) => {
                    const isOwned = ownedCharacters.includes(char.id);
                    const isSelected = activeDetailChar?.id === char.id;
                    const el = ELEMENTS[char.element];
                    const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onMouseEnter={playMenuHover}
                        onClick={() => {
                          playCardSelect();
                          setSelectedCharId(char.id);
                        }}
                        className={`cursor-pointer overflow-hidden rounded-lg border p-2 text-left transition ${
                          isSelected
                            ? 'border-cyan-400 bg-[#162033]'
                            : 'border-white/10 bg-[#111827] hover:border-white/25'
                        }`}
                      >
                        <div className="relative aspect-square w-full overflow-hidden rounded-md border border-white/10 bg-[#0A0E17]">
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
                            className={`absolute left-1 top-1 rounded border px-1 font-mono text-[8px] font-bold ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                          <span
                            className={`absolute right-1 top-1 rounded px-1 font-mono text-[8px] font-extrabold ${
                              char.pool === 'limited'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-900/90 text-slate-200 border border-white/15'
                            }`}
                          >
                            {char.pool === 'limited' ? 'S-LTD' : 'S-STD'}
                          </span>
                          <span
                            className={`absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[7.5px] font-bold ${
                              isOwned
                                ? 'bg-emerald-500/90 text-slate-950'
                                : 'bg-slate-950/90 text-slate-300 border border-white/15'
                            }`}
                          >
                            {isOwned ? (
                              <>
                                <CheckCircle2 className="h-2.5 w-2.5" /> OWNED
                              </>
                            ) : (
                              <>
                                <Lock className="h-2.5 w-2.5" /> LOCKED
                              </>
                            )}
                          </span>
                        </div>
                        <p className="mt-1.5 truncate font-display text-xs font-bold text-white">
                          {char.name}
                        </p>
                        <p className="truncate font-mono text-[9px] text-slate-400">
                          {getCharacterObtainLabel(char)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                </div>

                {/* Selected Character Detail Panel */}
                {activeDetailChar && (() => {
                  const detailVisuals = resolveCharacterVisuals(
                    activeDetailChar,
                    ownedCharacters.includes(activeDetailChar.id) ? equippedSkins : {}
                  );
                  return (
                  <div className="min-h-0 overflow-y-auto rounded-lg border border-white/10 bg-[#111827] p-4">
                    <div className="flex items-start gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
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
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              activeDetailChar.pool === 'limited'
                                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                                : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
                            }`}
                          >
                            {activeDetailChar.pool === 'limited'
                              ? `S-Limited • ${activeDetailChar.origin || 'Exclusive'}`
                              : 'S-Standard • OG'}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              ELEMENTS[activeDetailChar.element].badgeClass
                            }`}
                          >
                            {ELEMENTS[activeDetailChar.element].label}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-white">
                          {activeDetailChar.name}
                        </h3>
                        <p className="font-mono text-[11px] text-slate-400">
                          {activeDetailChar.title}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border border-white/10 bg-[#0A0E17] p-2.5 text-center font-mono text-xs">
                      <div>
                        <span className="block text-[9px] text-slate-500">HP</span>
                        <span className="font-bold text-emerald-300">
                          {activeDetailChar.maxHp}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-500">ATK</span>
                        <span className="font-bold text-amber-300">
                          {activeDetailChar.baseAtk}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-500">SPD</span>
                        <span className="font-bold text-cyan-300">
                          {activeDetailChar.speed}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2.5 text-xs">
                      <div className="rounded-md border border-white/10 bg-[#0A0E17] p-2.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                          Pasif
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-300">
                          {activeDetailChar.passiveDesc}
                        </p>
                      </div>

                      <div className="rounded-md border border-amber-400/25 bg-[#0A0E17] p-2.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Ultimate — {activeDetailChar.ultimate.name}
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-300">
                          {activeDetailChar.ultimate.desc}
                        </p>
                      </div>

                      <div className="flex items-center justify-between rounded-md border border-white/10 bg-[#0A0E17] px-3 py-2 font-mono text-[11px]">
                        <span className="text-slate-400">Sumber Perolehan</span>
                        <span className="font-bold text-white">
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

          {/* TAB 3: LIST CHAOS CARD */}
          {activeTab === 'chaos' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-3.5 py-2.5 text-xs text-cyan-100">
                <strong className="font-mono text-cyan-300">Aturan Kemunculan:</strong>{' '}
                Ronde 1 = <strong>0 kartu</strong> • Ronde 2 = <strong>tepat 1 kartu</strong> • Ronde 3+ = <strong>2–3 kartu</strong> (maksimal 3 aktif).
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {CHAOS_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-white/10 bg-[#111827] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-amber-400/30 bg-amber-500/10 text-amber-300">
                          {card.effectKey === 'swap_hp_percent' ||
                          card.effectKey === 'shuffle_positions_and_hp_pool' ? (
                            <Shuffle className="h-4 w-4" />
                          ) : card.effectKey === 'coinflip_double_or_wipe_buffs' ? (
                            <Shield className="h-4 w-4" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-amber-300">
                            CHAOS #{card.number}
                          </span>
                          <h4 className="font-display text-sm font-bold text-white">
                            {card.name}
                          </h4>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                        <Zap className="h-3 w-3" />
                        {card.apCost} AP
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {card.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
