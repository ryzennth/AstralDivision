import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  History,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import {
  ELEMENTS,
  STANDARD_S_POOL,
  getCharacterById,
} from '../data/characters.js';
import {
  BANNER_DURATION_BADGE,
  BANNERS,
  DUPLICATE_S_SHARD_BONUS,
  EVENT_TITLE,
  F2P_S_RATE,
  HARD_PITY,
  PAID_S_RATE,
  TICKET_COST_PRISMS,
  TICKET_COST_SHARDS,
  getBannerById,
} from '../engine/gachaEngine.js';
import { playSfx } from '../lib/sfx.js';
import {
  playCardSelect,
  playMenuHover,
} from '../utils/soundFx.js';
import { fetchSummonHistory } from '../lib/supabase.js';
import CharacterArt from './CharacterArt.jsx';
import SummonSequenceOverlay from './SummonSequenceOverlay.jsx';

export default function SummonScreen({
  player,
  embedded = false,
  isProcessingTopUp = false,
  onExchangeTicket,
  onSummon,
  onOpenTopUp,
  onBackToMenu,
}) {
  const [activeBannerId, setActiveBannerId] = useState(BANNERS[0].id);
  const [previewCharId, setPreviewCharId] = useState(null);
  const [ticketType, setTicketType] = useState('f2p');
  const [pullResults, setPullResults] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [infoBanner, setInfoBanner] = useState('');

  useEffect(() => {
    if (!showHistoryModal || !player?.username) return;
    let active = true;
    setHistoryRows(Array.isArray(player?.summonHistory) ? player.summonHistory : []);
    setLoadingHistory(true);
    fetchSummonHistory(player.username, player?.summonHistory || []).then((res) => {
      if (!active) return;
      setHistoryRows(res.history || []);
      setLoadingHistory(false);
    });
    return () => {
      active = false;
    };
  }, [showHistoryModal, player?.username, player?.summonHistory]);

  const banner = getBannerById(activeBannerId);
  const multiFeaturedChars = Array.isArray(banner.featuredIds)
    ? banner.featuredIds.map((id) => getCharacterById(id)).filter(Boolean)
    : [];
  const featuredChar =
    multiFeaturedChars.length > 0
      ? multiFeaturedChars.find((c) => c.id === previewCharId) || multiFeaturedChars[0]
      : banner.featuredId
        ? getCharacterById(banner.featuredId)
        : null;

  const isLimited = banner.type === 'limited';
  const currentPity = isLimited
    ? player.pityCounter || 0
    : player.standardPityCounter || 0;
  const remainingToPity = Math.max(1, HARD_PITY - currentPity);
  const activeTicketCount =
    ticketType === 'paid' ? player.paidTickets || 0 : player.f2pTickets || 0;
  const activeRateLabel =
    ticketType === 'paid'
      ? `${(PAID_S_RATE * 100).toFixed(1)}% (+5% Paid)`
      : `${(F2P_S_RATE * 100).toFixed(1)}% (Base F2P)`;

  const handleExchange = async (type, qty) => {
    if (isProcessingTopUp) return;
    setErrorBanner('');
    setInfoBanner('');
    const res = await onExchangeTicket?.(type, qty);
    if (!res?.ok) {
      setErrorBanner(res?.error || 'Penukaran tiket gagal.');
      return;
    }
    playSfx('purchase');
    setInfoBanner(
      `Berhasil menukar ${qty} ${type === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}!`
    );
  };

  const handleSummonClick = (count) => {
    setErrorBanner('');
    setInfoBanner('');
    const res = onSummon?.(activeBannerId, ticketType, count);
    if (!res?.ok) {
      setErrorBanner(res?.error || 'Summon gagal.');
      return;
    }
    setPullResults(res);
  };

  const content = (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      {/* 1. Header Standalone */}
      {!embedded && (
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-[4px] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onBackToMenu?.();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2 text-[13px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Menu
            </button>
            <div>
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Event · {EVENT_TITLE}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[20px] font-bold text-[var(--text-primary)] sm:text-[24px]">
                  Astral Resonance Summon
                </h1>
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--accent-gold)]/12 px-2.5 py-0.5 text-[12px] font-semibold text-[var(--accent-gold)]">
                  <Sparkles className="h-3 w-3" />
                  {BANNER_DURATION_BADGE}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
              <Coins className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              {(player.astralShards || 0).toLocaleString()} Shard
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold text-[var(--accent-gold)]">
              <Gem className="h-3.5 w-3.5" />
              {(player.astralPrisms || 0).toLocaleString()} Prism
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  onOpenTopUp?.();
                }}
                className="ml-1 inline-flex cursor-pointer items-center gap-0.5 rounded-[3px] bg-[var(--cta-bg)] px-2 py-0.5 text-[11px] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
              >
                <Plus className="h-2.5 w-2.5" /> Top-Up
              </button>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
              <Ticket className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              {player.f2pTickets || 0} F2P · {player.paidTickets || 0} Paid
            </span>
          </div>
        </header>
      )}

      {/* Split Layout: Vertical Banner Rail on Left (lg+) / Compact Scroll Strip on Mobile + Banner Stage on Right */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:flex-row">
        {/* Left Vertical Banner Selector */}
        <aside
          aria-label="Daftar Banner Gacha"
          className="flex shrink-0 gap-2 overflow-x-auto pb-1 lg:w-[232px] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1"
        >
          {BANNERS.map((b) => {
            const selected = b.id === activeBannerId;
            const isLim = b.type === 'limited';
            const bChar =
              getCharacterById(b.featuredId) ||
              (b.featuredIds?.length ? getCharacterById(b.featuredIds[0]) : null);
            return (
              <button
                key={b.id}
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('tab_switch');
                  setActiveBannerId(b.id);
                  setPreviewCharId(b.featuredIds?.[0] || b.featuredId || null);
                  setErrorBanner('');
                  setInfoBanner('');
                }}
                className={`flex min-w-[148px] shrink-0 cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-left transition active:scale-[0.97] lg:min-w-0 lg:w-full ${
                  selected
                    ? isLim
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-gold)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-astral)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {bChar && (
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-[2px] bg-[#111317]">
                    <CharacterArt
                      src={bChar.portrait}
                      alt={bChar.name}
                      name={bChar.name}
                      ambientColor={bChar.ambientColor}
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10.5px] font-semibold ${
                        isLim ? 'text-[var(--accent-gold)]' : 'text-[var(--accent-astral)]'
                      }`}
                    >
                      {isLim ? 'Limited' : 'Standard'}
                    </span>
                  </div>
                  <span className="mt-0.5 block truncate font-display text-[13.5px] font-bold">
                    {b.shortTitle}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Main Banner Stage (Right Area, Scrollable internally) */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="grid gap-3.5 pb-2 xl:grid-cols-[1.45fr_1fr]">
          {/* Left: Featured Banner Visual */}
          <div className="flex flex-col justify-between rounded-[4px] bg-[var(--bg-surface)] p-4 sm:p-5">
            {featuredChar ? (
              <>
                <div className="relative aspect-video w-full overflow-hidden rounded-[4px] bg-[#121316]">
                  <CharacterArt
                    src={featuredChar.ultimateArt}
                    alt={featuredChar.name}
                    name={featuredChar.name}
                    ambientColor={featuredChar.ambientColor}
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded-[3px] bg-[#C8A97E] px-2 py-0.5 text-[11px] font-bold text-[#121316]">
                      S-Limited Rate Up
                    </span>
                    <span className="rounded-[3px] bg-black/75 px-2 py-0.5 text-[11px] font-medium text-[#C8A97E]">
                      {banner.durationBadge || BANNER_DURATION_BADGE}
                    </span>
                    {(player.ownedCharacters || []).includes(featuredChar.id) && (
                      <span className="rounded-[3px] bg-black/75 px-2 py-0.5 text-[11px] font-bold text-[#6BA384]">
                        Dimiliki
                      </span>
                    )}
                  </div>
                  <div
                    className="absolute inset-x-0 bottom-0 px-4 py-3"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent 0%, rgba(12,14,18,0.88) 100%)',
                    }}
                  >
                    <p className="text-[12px] font-medium text-[#C8A97E]">
                      {banner.name}
                    </p>
                    <h2 className="font-display text-[22px] font-bold text-white sm:text-[26px]">
                      {featuredChar.name}
                    </h2>
                  </div>
                </div>

                {multiFeaturedChars.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {multiFeaturedChars.map((spirit) => {
                      const activeSpirit = spirit.id === featuredChar.id;
                      const spiritOwned = (player.ownedCharacters || []).includes(spirit.id);
                      return (
                        <button
                          key={spirit.id}
                          type="button"
                          onClick={() => {
                            playCardSelect();
                            setPreviewCharId(spirit.id);
                          }}
                          className={`cursor-pointer overflow-hidden rounded-[4px] p-1.5 text-left transition ${
                            activeSpirit
                              ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                              : 'bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[3px]">
                            <CharacterArt
                              src={spirit.portrait}
                              alt={spirit.name}
                              name={spirit.name}
                              ambientColor={spirit.ambientColor}
                            />
                            {spiritOwned && (
                              <span className="absolute bottom-1 left-1 rounded-[3px] bg-[#6BA384] px-1 text-[9px] font-bold text-[#121316]">
                                Dimiliki
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-center font-display text-[12px] font-bold text-[var(--text-primary)]">
                            {spirit.name.split(' ')[0]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 space-y-2.5">
                  <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] sm:text-[14px]">
                    {banner.desc}
                  </p>
                  <div className="grid grid-cols-3 gap-2 rounded-[4px] bg-[var(--bg-canvas)] p-3 text-center text-[13px] tabular-nums">
                    <div>
                      <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        Max HP
                      </span>
                      <span className="font-bold text-[var(--accent-sage)]">{featuredChar.maxHp}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        ATK
                      </span>
                      <span className="font-bold text-[var(--accent-gold)]">{featuredChar.baseAtk}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        SPD
                      </span>
                      <span className="font-bold text-[var(--accent-astral)]">{featuredChar.speed}</span>
                    </div>
                  </div>
                  <p className="rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2.5 text-[13px] text-[var(--text-primary)]">
                    <span className="font-semibold text-[var(--accent-astral)]">
                      Pasif:{' '}
                    </span>
                    {featuredChar.passiveDesc}
                  </p>
                  <p className="rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2.5 text-[13px] text-[var(--text-primary)]">
                    <span className="font-semibold text-[var(--accent-gold)]">
                      Ult · {featuredChar.ultimate.name}:{' '}
                    </span>
                    {featuredChar.ultimate.desc}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="rounded-[4px] bg-[var(--accent-astral)]/12 px-2.5 py-0.5 text-[12px] font-semibold text-[var(--accent-astral)]">
                    {banner.durationBadge || 'Permanent Standard Pool'}
                  </span>
                  <h2 className="mt-1.5 font-display text-[22px] font-bold text-[var(--text-primary)] sm:text-[28px]">
                    {banner.name}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)] sm:text-[14px]">
                    {banner.desc}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {STANDARD_S_POOL.map((char, idx) => {
                    const owned = (player.ownedCharacters || []).includes(char.id);
                    const el = ELEMENTS[char.element];
                    return (
                      <div
                        key={char.id}
                        style={{ '--stagger-i': idx }}
                        className="animate-stagger-item overflow-hidden rounded-[4px] bg-[var(--bg-canvas)] p-1.5"
                      >
                        <div className="relative aspect-square overflow-hidden rounded-[3px]">
                          <CharacterArt
                            src={char.portrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span
                            className={`absolute right-1 top-1 rounded-[3px] px-1 text-[9px] font-bold ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                          {owned && (
                            <span className="absolute bottom-1 left-1 rounded-[3px] bg-[#6BA384] px-1 text-[9px] font-bold text-[#111317]">
                              Dimiliki
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-center font-display text-[12px] font-bold text-[var(--text-primary)]">
                          {char.name}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Right: Pity, Ticket Exchange & Pull Controls */}
          <div className="flex flex-col justify-between gap-4 rounded-[4px] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="space-y-3.5">
              {/* Pity & Rate-On Box */}
              <div className="rounded-[4px] bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                    {isLimited ? 'Shared Limited Pity' : 'Standard Pity'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setShowHistoryModal(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
                    >
                      <History className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                      History
                    </button>
                    <span className="font-display text-[16px] font-bold tabular-nums text-[var(--accent-gold)]">
                      {currentPity} / {HARD_PITY}
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-[2px] bg-[var(--bg-elevated)]">
                  <div
                    className="h-full bg-[var(--accent-gold)] transition-all duration-300"
                    style={{ width: `${Math.min(100, (currentPity / HARD_PITY) * 100)}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[12px] tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    Jaminan S-Rank dalam <strong className="text-[var(--text-primary)]">{remainingToPity}</strong> pull
                  </span>
                  {isLimited && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 font-semibold ${
                        player.isGuaranteed
                          ? 'bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]'
                          : 'bg-[var(--accent-gold)]/12 text-[var(--accent-gold)]'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {player.isGuaranteed ? 'Rate On (100%)' : '50/50 Rate Off'}
                    </span>
                  )}
                </div>
              </div>

              {/* Ticket Selector */}
              <div className="space-y-2">
                <label className="block text-[13px] font-medium text-[var(--text-secondary)]">
                  Pilih Tiket Summon
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardSelect();
                      setTicketType('f2p');
                    }}
                    className={`cursor-pointer rounded-[4px] p-2.5 text-left transition active:scale-[0.97] ${
                      ticketType === 'f2p'
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-astral)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[13px] font-bold">F2P Ticket</span>
                      <span className="text-[13px] font-bold tabular-nums text-[var(--accent-astral)]">
                        {player.f2pTickets || 0}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] tabular-nums text-[var(--text-secondary)]">
                      S-Rate: 1.6%
                    </p>
                  </button>

                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardSelect();
                      setTicketType('paid');
                    }}
                    className={`cursor-pointer rounded-[4px] p-2.5 text-left transition active:scale-[0.97] ${
                      ticketType === 'paid'
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-gold)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[13px] font-bold">Paid Ticket</span>
                      <span className="text-[13px] font-bold tabular-nums text-[var(--accent-gold)]">
                        {player.paidTickets || 0}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] tabular-nums text-[var(--accent-gold)]">
                      S-Rate: 6.6% (+5%)
                    </p>
                  </button>
                </div>
                <p className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                  Rate aktif: <span className="font-medium text-[var(--text-primary)]">{activeRateLabel}</span> · Duplikat = +{DUPLICATE_S_SHARD_BONUS} Shard
                </p>
              </div>

              {/* Ticket Exchange */}
              <div className="space-y-2 rounded-[4px] bg-[var(--bg-canvas)] p-3">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Tukar Tiket (160 / Tiket)
                </p>
                <div className="flex items-center justify-between gap-2 text-[13px] tabular-nums">
                  <span className="text-[var(--text-primary)]">
                    {TICKET_COST_SHARDS} Shard → 1 F2P
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('f2p', 1)}
                      className="cursor-pointer rounded-[4px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--accent-astral)] transition hover:bg-[var(--accent-astral)] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.97]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('f2p', 10)}
                      className="cursor-pointer rounded-[4px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--accent-astral)] transition hover:bg-[var(--accent-astral)] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.97]"
                    >
                      +10
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-[13px] tabular-nums">
                  <span className="text-[var(--accent-gold)]">
                    {TICKET_COST_PRISMS} Prism → 1 Paid
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('paid', 1)}
                      className="cursor-pointer rounded-[4px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold)] hover:text-[#111317] disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.97]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('paid', 10)}
                      className="cursor-pointer rounded-[4px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold)] hover:text-[#111317] disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.97]"
                    >
                      +10
                    </button>
                  </div>
                </div>
              </div>

              {errorBanner && (
                <div className="rounded-[4px] bg-[var(--accent-coral)]/12 px-3 py-2 text-[13px] text-[var(--accent-coral)]">
                  {errorBanner}
                </div>
              )}
              {infoBanner && (
                <div className="rounded-[4px] bg-[var(--accent-sage)]/12 px-3 py-2 text-[13px] text-[var(--accent-sage)]">
                  {infoBanner}
                </div>
              )}
            </div>

            {/* 1x and 10x Summon Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => handleSummonClick(1)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[4px] py-3 font-display transition active:scale-[0.97] ${
                  activeTicketCount >= 1
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:opacity-85'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-60'
                }`}
              >
                <span className="text-[14px] font-bold">
                  Summon 1x
                </span>
                <span className="mt-0.5 text-[12px] tabular-nums opacity-80">
                  1 {ticketType === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => handleSummonClick(10)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[4px] py-3 font-display transition active:scale-[0.97] ${
                  activeTicketCount >= 10
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-60'
                }`}
              >
                <span className="text-[14px] font-bold">
                  Summon 10x
                </span>
                <span className="mt-0.5 text-[12px] font-semibold tabular-nums opacity-85">
                  10 {ticketType === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}
                </span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Cinematic 3-Stage Pull Results Overlay */}
      <SummonSequenceOverlay
        pullResults={pullResults}
        equippedSkins={player?.equippedSkins || {}}
        onClose={() => setPullResults(null)}
      />

      {/* Summon History Modal */}
      {showHistoryModal && (
        <div
          className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] px-3 py-5 backdrop-blur-xs"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-enter flex max-h-[84dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[4px] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <header className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
              <div>
                <p className="text-[13px] font-medium text-[var(--accent-astral)]">
                  Terbaru ke Terlama
                </p>
                <h2 className="font-display text-[18px] font-bold">
                  Riwayat Summon ({historyRows.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setShowHistoryModal(false);
                }}
                className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.97]"
                aria-label="Tutup History Summon"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-3 sm:p-4">
              {loadingHistory && historyRows.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-8 text-[13px] text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-astral)]" />
                  Mengambil riwayat dari Supabase...
                </div>
              ) : historyRows.length === 0 ? (
                <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-center text-[13px] text-[var(--text-secondary)]">
                  Belum ada riwayat Summon tercatat.
                </div>
              ) : (
                <div className="space-y-2">
                  {historyRows.map((item) => {
                    const isS = item.rarity === 'S';
                    const charName = item.characterName || item.character_name || item.name;
                    const bannerName = item.bannerName || item.banner_name || 'Banner';
                    const pityCount = Number(item.pityCount ?? item.pity_count ?? 0);
                    const createdAt = item.createdAt || item.created_at || item.pulledAt;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-[4px] px-3.5 py-2.5 ${
                          isS
                            ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]/55'
                            : 'bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${
                              isS
                                ? 'bg-[#C8A97E] text-[#111317]'
                                : item.rarity === 'A'
                                  ? 'bg-[#0184FF]/18 text-[#0184FF]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {item.rarity}-Rank
                          </span>
                          <span className="font-display text-[14px] font-bold text-[var(--text-primary)]">
                            {charName}
                          </span>
                          {item.isNew && (
                            <span className="rounded-[3px] bg-[#6BA384]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#6BA384]">
                              Baru
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[12px] tabular-nums text-[var(--text-secondary)]">
                          <span>{bannerName}</span>
                          {pityCount > 0 && (
                            <span className="rounded-[3px] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-semibold text-[var(--accent-gold)]">
                              Pity #{pityCount}
                            </span>
                          )}
                          {createdAt && (
                            <span>
                              {new Date(createdAt).toLocaleString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="cyber-duel-bg relative flex h-[100dvh] flex-col overflow-hidden px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden">{content}</div>
    </div>
  );
}
