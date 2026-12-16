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
    tone: 'text-[#60B0FF] border-[#0184FF]/35 bg-[#0184FF]/10',
    desc: 'Sumber daya taktis untuk memainkan kartu Buff, Debuff, maupun Chaos di fase Aksi. Setiap tim mendapat 3 AP dasar per ronde (Hannah mendiskon 1 AP kartu Buff pertama tiap ronde).',
  },
  {
    title: 'Shield',
    tag: 'Pertahanan',
    tone: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
    desc: 'Lapisan pelindung yang menyerap damage sebelum HP berkurang. Efek seperti Hollow Purple menembus Shield 100%, Ain Soph Aur menembus 50%, sedangkan Halvanhelev & Sword of Extermination menghancurkan atau mencuri Shield.',
  },
  {
    title: 'SPD (Speed)',
    tag: 'Urutan Clash',
    tone: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
    desc: 'Menentukan urutan giliran menyerang saat fase Clash berlangsung. Unit dengan SPD tertinggi menyerang lebih dulu (jika seri, kubu Pemain/Host didahulukan).',
  },
  {
    title: 'Buff & Debuff',
    tag: 'Status Taktis',
    tone: 'text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/10',
    desc: 'Buff memperkuat sekutu (Overclock +60% ATK, Double Strike 2x Clash, Mirror Ward pantul debuff, Overdrive Relay +25% SPD). Debuff melemahkan lawan (Mugen Binding skip Clash, Armor Fracture +40% damage, Spirit Sickness racun 15% Max HP, Parasite Tether curi heal, Spatial Lockdown segel aksi & Ultimate, Terminalia isolasi penuh 1 ronde).',
  },
  {
    title: 'Chaos Card & Aturan Ronde',
    tag: 'R1: 0 · R2: 1 · R3+: 2–3',
    tone: 'text-[#60B0FF] border-[#0184FF]/35 bg-[#0184FF]/10',
    desc: 'Kartu efek ekstrem berskala arena. Kemunculannya diatur ketat per ronde: Ronde 1 tidak muncul (0 kartu), Ronde 2 muncul tepat 1 kartu, dan Ronde 3+ muncul 2 hingga 3 kartu (maksimal 3 kartu aktif). Sinkron di Solo & PvP.',
  },
  {
    title: 'Gacha Pity 90 & Rate Off/On',
    tag: 'Ekonomi & Summon',
    tone: 'text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/10',
    desc: 'Hard Pity menjamin S-Rank pada tarikan ke-90 (pity Limited dibagikan antar Limited Banner: Han, Date A Live, Sukuna & Gojo). Rate Off mengubah status menjadi Rate On (100% Featured di S-Rank berikutnya). F2P Ticket 1.6% vs Paid Ticket 6.6% (+5%). Duplikat S = +320 Shard.',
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
        className="flex h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#182030] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111622] px-4 py-3 sm:px-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0184FF]">
              Tactical Codex & Panduan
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
            className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#090C12] p-2 text-slate-300 transition hover:text-white"
            aria-label="Tutup Panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/[0.08] bg-[#111622] p-2 sm:px-5">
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
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition sm:text-xs ${
                  active
                    ? 'border-[#0184FF]/60 bg-[#182030] text-white'
                    : 'border-transparent bg-[#090C12]/60 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#0184FF]' : ''}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          className={`flex min-h-0 flex-1 flex-col bg-[#090C12] ${
            activeTab === 'characters' ? 'overflow-hidden p-3 sm:p-5' : 'overflow-y-auto p-4 sm:p-5'
          }`}
        >
          {activeTab === 'basics' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/[0.08] bg-[#111622] p-4">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-[#0184FF]" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                    Urutan Giliran Duel (Per Ronde)
                  </h3>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/[0.08] bg-[#090C12] p-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0184FF]">
                      01 · Fase Aksi
                    </span>
                    <p className="mt-1 font-display text-xs font-bold text-white">
                      Mainkan Kartu & Ultimate
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Gunakan 3 AP untuk Buff sekutu, Debuff lawan, atau Chaos Card. Jika Ultimate Gauge 100%, aktifkan Ultimate tanpa biaya AP.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-[#090C12] p-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                      02 · Fase Clash
                    </span>
                    <p className="mt-1 font-display text-xs font-bold text-white">
                      Serangan Berbasis SPD
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Setelah menekan Execute Clash, seluruh unit yang hidup saling menyerang otomatis dari SPD tertinggi ke terendah.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-[#090C12] p-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      03 · Akhir Ronde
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

              <section className="grid gap-2.5 sm:grid-cols-2">
                {GLOSSARY_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/[0.08] bg-[#111622] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-white">
                        {item.title}
                      </h4>
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${item.tone}`}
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

          {activeTab === 'characters' && (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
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
                      className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${
                        factionFilter === f.id
                          ? 'border-[#0184FF]/60 bg-[#0184FF]/15 text-white'
                          : 'border-white/[0.08] bg-[#111622] text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {filteredCharacters.length} Karakter
                </span>
              </div>

              <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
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
                          className={`cursor-pointer overflow-hidden rounded-xl border p-2 text-left transition ${
                            isSelected
                              ? 'border-[#0184FF] bg-[#182030]'
                              : 'border-white/[0.08] bg-[#111622] hover:border-white/25'
                          }`}
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#090C12]">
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
                                  ? 'bg-[#F59E0B] text-slate-950'
                                  : 'border border-white/15 bg-[#090C12]/90 text-slate-200'
                              }`}
                            >
                              {char.pool === 'limited' ? 'S-LTD' : 'S-STD'}
                            </span>
                            <span
                              className={`absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[7.5px] font-bold ${
                                isOwned
                                  ? 'bg-emerald-500/90 text-slate-950'
                                  : 'border border-white/15 bg-[#090C12]/90 text-slate-300'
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

                {activeDetailChar && (() => {
                  const detailVisuals = resolveCharacterVisuals(
                    activeDetailChar,
                    ownedCharacters.includes(activeDetailChar.id) ? equippedSkins : {}
                  );
                  return (
                    <div className="min-h-0 overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#111622] p-4">
                      <div className="flex items-start gap-3">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#090C12]">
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
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                                activeDetailChar.pool === 'limited'
                                  ? 'border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#F59E0B]'
                                  : 'border-[#0184FF]/40 bg-[#0184FF]/10 text-[#60B0FF]'
                              }`}
                            >
                              {activeDetailChar.pool === 'limited'
                                ? `S-Limited · ${activeDetailChar.origin || 'Exclusive'}`
                                : 'S-Standard · OG'}
                            </span>
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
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

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-[#090C12] p-2.5 text-center font-mono text-xs tabular-nums">
                        <div>
                          <span className="block text-[9px] uppercase tracking-wider text-slate-500">HP</span>
                          <span className="font-bold text-emerald-300">
                            {activeDetailChar.maxHp}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase tracking-wider text-slate-500">ATK</span>
                          <span className="font-bold text-[#F59E0B]">
                            {activeDetailChar.baseAtk}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase tracking-wider text-slate-500">SPD</span>
                          <span className="font-bold text-[#60B0FF]">
                            {activeDetailChar.speed}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2.5 text-xs">
                        <div className="rounded-xl border border-white/[0.08] bg-[#090C12] p-3">
                          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#60B0FF]">
                            Pasif
                          </p>
                          <p className="mt-1 leading-relaxed text-slate-300">
                            {activeDetailChar.passiveDesc}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#F59E0B]/25 bg-[#090C12] p-3">
                          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                            Ultimate · {activeDetailChar.ultimate.name}
                          </p>
                          <p className="mt-1 leading-relaxed text-slate-300">
                            {activeDetailChar.ultimate.desc}
                          </p>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#090C12] px-3 py-2 font-mono text-[11px]">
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

          {activeTab === 'chaos' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#0184FF]/30 bg-[#111622] px-3.5 py-2.5 text-xs text-slate-200 tabular-nums">
                <strong className="font-mono text-[#60B0FF]">Aturan Kemunculan:</strong>{' '}
                Ronde 1 = <strong>0 kartu</strong> · Ronde 2 = <strong>1 kartu</strong> · Ronde 3+ = <strong>2–3 kartu</strong> (maksimal 3 aktif).
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {CHAOS_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#111622] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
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
                          <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider tabular-nums text-[#F59E0B]">
                            Chaos #{card.number}
                          </span>
                          <h4 className="font-display text-sm font-bold text-white">
                            {card.name}
                          </h4>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#0184FF]/35 bg-[#0184FF]/10 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#60B0FF]">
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
