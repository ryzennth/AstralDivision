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
  getCharacterPassiveText,
  getCharacterUltimateText,
} from '../data/characters.js';
import { CHAOS_CARDS, EFFECT_CARDS, getCardDescription } from '../data/cards.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import { useInfoMode } from '../utils/infoMode.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import InfoModeToggle from './shared/InfoModeToggle.jsx';

const GUIDE_TABS = [
  { id: 'basics', label: 'Dasar & Istilah', icon: BookOpen },
  { id: 'characters', label: 'List Karakter', icon: Users },
  { id: 'chaos', label: 'Effect & Chaos Cards', icon: Sparkles },
];

const GLOSSARY_ITEMS = [
  {
    title: 'Astral Energy (AP)',
    tag: '3 AP / Ronde',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
    desc: 'Sumber daya taktis untuk memainkan kartu Buff, Debuff, maupun Chaos di fase Aksi. Setiap tim mendapat 3 AP dasar per ronde (Hannah mendiskon 1 AP kartu Buff pertama tiap ronde).',
  },
  {
    title: 'Shield',
    tag: 'Pertahanan',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
    desc: 'Lapisan pelindung yang menyerap damage sebelum HP berkurang. Efek seperti Hollow Purple menembus Shield 100%, Ain Soph Aur menembus 50%, sedangkan Halvanhelev & Sword of Extermination menghancurkan atau mencuri 100% Shield target (Mahoraga juga membagikan bonus +35% Shield curian ke setiap rekan hidup).',
  },
  {
    title: 'SPD (Speed)',
    tag: 'Urutan Clash',
    tone: 'text-[#6BA384] border-[#6BA384]/40 bg-[#6BA384]/10',
    desc: 'Menentukan urutan giliran menyerang saat fase Clash berlangsung. Unit dengan SPD tertinggi menyerang lebih dulu (jika seri, kubu Pemain/Host didahulukan).',
  },
  {
    title: 'Buff, Debuff & Effect Cards',
    tag: 'Status & Command',
    tone: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
    desc: 'Buff memperkuat sekutu (Overclock +60% ATK, Double Strike 2x Clash, Mirror Ward pantul debuff, Overdrive Relay +25% SPD). Debuff melemahkan lawan (Mugen Binding skip Clash, Armor Fracture +40% damage, -35% DEF Sunder Protocol, Spirit Sickness racun 15% Max HP, Parasite Tether curi heal, Spatial Lockdown & Terminalia). Effect Cards memberi aksi instan tim (Astral Overclock, Ouroboros Ward, Soul Resonance) atau penetrasi pertahanan (Sunder Protocol).',
  },
  {
    title: 'Chaos Card & Aturan Ronde',
    tag: 'R1: 0 · R2: 1 · R3+: 2–3',
    tone: 'text-[#C8A97E] border-[#C8A97E]/40 bg-[#C8A97E]/10',
    desc: 'Kartu efek ekstrem berskala arena. Kemunculannya diatur ketat per ronde: Ronde 1 tidak muncul (0 kartu), Ronde 2 muncul tepat 1 kartu, dan Ronde 3+ muncul 2 hingga 3 kartu (maksimal 3 kartu aktif). Sinkron di Solo & PvP.',
  },
  {
    title: 'Gacha Pity 90 & Rate Off/On',
    tag: 'Ekonomi & Summon',
    tone: 'text-[#5B8FB9] border-[#5B8FB9]/40 bg-[#5B8FB9]/10',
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
  const [infoMode] = useInfoMode();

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
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--backdrop-scrim)] p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter my-auto flex h-[min(88dvh,760px)] max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
          <div>
            <p className="text-[12.5px] font-medium text-[var(--accent-astral)]">
              Codex &amp; Guide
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

        <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 sm:px-5">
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
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2 py-2 font-display text-[13px] font-semibold transition active:scale-[0.97] ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[var(--accent-astral)]' : ''}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          key={activeTab}
          className={`animate-tactical-enter flex min-h-0 flex-1 flex-col bg-[var(--bg-canvas)] ${
            activeTab === 'characters' ? 'overflow-hidden p-3 sm:p-5' : 'overflow-y-auto p-4 sm:p-5'
          }`}
        >
          {activeTab === 'basics' && (
            <div className="space-y-4">
              <section className="rounded-[4px] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-[var(--accent-astral)]" />
                  <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                    Urutan Giliran Duel (Per Ronde)
                  </h3>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-astral)]">
                      1 · Fase Aksi
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Mainkan Kartu & Ultimate
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      Gunakan 3 AP untuk Buff sekutu, Debuff lawan, atau Chaos Card. Jika Ultimate Gauge 100%, aktifkan Ultimate tanpa biaya AP.
                    </p>
                  </div>
                  <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-gold)]">
                      2 · Fase Clash
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Serangan Berbasis SPD
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      Setelah menekan Execute Clash, seluruh unit yang hidup saling menyerang otomatis dari SPD tertinggi ke terendah.
                    </p>
                  </div>
                  <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3.5">
                    <span className="text-[12px] font-semibold text-[var(--accent-sage)]">
                      3 · Akhir Ronde
                    </span>
                    <p className="mt-1 font-display text-[14px] font-bold text-[var(--text-primary)]">
                      Tick Status & Refill Deck
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      Efek Spirit Sickness diproses, durasi status berkurang 1 ronde, tangan diisi ulang hingga 5 kartu, dan Chaos Card ronde baru muncul.
                    </p>
                  </div>
                </div>
              </section>

              <section className="grid gap-2.5 sm:grid-cols-2">
                {GLOSSARY_ITEMS.map((item, idx) => (
                  <div
                    key={item.title}
                    style={{ '--stagger-i': idx }}
                    className="animate-stagger-item rounded-[4px] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                        {item.title}
                      </h4>
                      <span
                        className={`shrink-0 rounded-[3px] px-2 py-0.5 text-[11px] font-semibold tabular-nums ${item.tone}`}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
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
                      className={`cursor-pointer rounded-[4px] px-3 py-1.5 text-[12px] font-semibold transition active:scale-[0.97] ${
                        factionFilter === f.id
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="text-[13px] tabular-nums text-[var(--text-secondary)]">
                  {filteredCharacters.length} Karakter
                </span>
              </div>

              <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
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
                          className={`animate-stagger-item cursor-pointer overflow-hidden rounded-[4px] p-2 text-left transition active:scale-[0.97] ${
                            isSelected
                              ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                              : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#111317]">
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
                              className={`absolute left-1 top-1 rounded-[3px] px-1 text-[9px] font-bold ${el.badgeClass}`}
                            >
                              {char.element}
                            </span>
                            <span
                              className={`absolute right-1 top-1 rounded-[3px] px-1 text-[9px] font-bold ${
                                char.pool === 'limited'
                                  ? 'bg-[#C8A97E] text-[#111317]'
                                  : 'bg-[#111317]/85 text-[#ECEEF2]'
                              }`}
                            >
                              {char.pool === 'limited' ? 'S-Ltd' : 'S-Std'}
                            </span>
                            <span
                              className={`absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-[3px] px-1.5 py-0.5 text-[9px] font-bold ${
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
                    <div className="min-h-0 overflow-y-auto rounded-[4px] bg-[var(--bg-surface)] p-4">
                      <div className="flex items-start gap-3">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[4px] bg-[#111317]">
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
                              className={`rounded-[3px] px-2 py-0.5 text-[11px] font-semibold ${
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
                              className={`rounded-[3px] px-2 py-0.5 text-[11px] font-semibold ${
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

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-[4px] bg-[var(--bg-canvas)] p-2.5 text-center text-[13px] tabular-nums">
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
                        <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3">
                          <p className="font-semibold text-[var(--accent-astral)]">
                            Pasif
                          </p>
                          <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                            {getCharacterPassiveText(activeDetailChar, infoMode)}
                          </p>
                        </div>

                        <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3">
                          <p className="font-semibold text-[var(--accent-gold)]">
                            Ultimate · {activeDetailChar.ultimate.name}
                          </p>
                          <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                            {getCharacterUltimateText(activeDetailChar, infoMode)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2.5 text-[13px]">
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
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] px-4 py-3 text-[13px] text-[var(--text-primary)]">
                  <span>
                    <strong className="text-[var(--accent-astral)]">Kartu Efek Taktis (Command Cards):</strong>{' '}
                    4 kartu efek baru bergaya Soft Matte Tactical di dalam Action Deck (tersedia untuk Pemain & Enemy AI).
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
                <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-3 text-[13px] tabular-nums text-[var(--text-primary)]">
                  <strong className="text-[var(--accent-gold)]">Aturan Kemunculan Chaos Card:</strong>{' '}
                  Ronde 1 = <strong>0 kartu</strong> · Ronde 2 = <strong>1 kartu</strong> · Ronde 3+ = <strong>2–3 kartu</strong> (maksimal 3 aktif).
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CHAOS_CARDS.map((card, idx) => (
                  <div
                    key={card.id}
                    style={{ '--stagger-i': idx }}
                    className="animate-stagger-item flex flex-col justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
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
                          <span className="text-[12px] font-medium tabular-nums text-[var(--accent-gold)]">
                            Chaos #{card.number}
                          </span>
                          <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                            {card.name}
                          </h4>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-[var(--accent-astral)]/12 px-2 py-0.5 text-[12px] font-bold tabular-nums text-[var(--accent-astral)]">
                        <Zap className="h-3 w-3" />
                        {card.apCost} AP
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {card.desc}
                    </p>
                  </div>
                ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
