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
import {
  playCardDrop,
  playCardSelect,
  playMenuHover,
  playUltimate,
} from '../utils/soundFx.js';
import { fetchSummonHistory } from '../lib/supabase.js';
import CharacterArt from './CharacterArt.jsx';

export default function SummonScreen({
  player,
  embedded = false,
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

  const handleExchange = (type, qty) => {
    setErrorBanner('');
    setInfoBanner('');
    const res = onExchangeTicket?.(type, qty);
    if (!res?.ok) {
      setErrorBanner(res?.error || 'Penukaran tiket gagal.');
      return;
    }
    playCardDrop();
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
    const hasSRank = res.results?.some((r) => r.rarity === 'S');
    if (hasSRank) {
      playUltimate();
    } else {
      playCardDrop();
    }
    setPullResults(res);
  };

  const content = (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      {!embedded && (
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-3.5 sm:p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onBackToMenu?.();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#121316] px-3 py-2 font-mono text-xs font-bold text-[#ECEEF2] hover:bg-[#23262E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Menu
            </button>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                Event Summon · {EVENT_TITLE}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold text-[#ECEEF2] sm:text-2xl">
                  Astral Resonance Summon
                </h1>
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#C8A97E]/40 bg-[#C8A97E]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C8A97E]">
                  <Sparkles className="h-3 w-3" />
                  {BANNER_DURATION_BADGE}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1.5 font-mono text-xs font-bold text-[#ECEEF2]">
              <Coins className="h-3.5 w-3.5 text-[#5B8FB9]" />
              {(player.astralShards || 0).toLocaleString()} Shard
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1.5 font-mono text-xs font-bold text-[#C8A97E]">
              <Gem className="h-3.5 w-3.5" />
              {(player.astralPrisms || 0).toLocaleString()} Prism
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  onOpenTopUp?.();
                }}
                className="ml-1 inline-flex cursor-pointer items-center gap-0.5 rounded-[4px] bg-[#5B8FB9] px-1.5 py-0.5 text-[10px] text-[#121316] hover:bg-[#6d9ec5]"
              >
                <Plus className="h-2.5 w-2.5" /> Top-Up
              </button>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1.5 font-mono text-xs font-bold text-[#ECEEF2]">
              <Ticket className="h-3.5 w-3.5 text-[#5B8FB9]" />
              {player.f2pTickets || 0} F2P · {player.paidTickets || 0} Paid
            </span>
          </div>
        </header>
      )}

      {/* 5 Banner Selector Tabs */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-5">
        {BANNERS.map((b) => {
          const selected = b.id === activeBannerId;
          const isLim = b.type === 'limited';
          return (
            <button
              key={b.id}
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setActiveBannerId(b.id);
                setPreviewCharId(b.featuredIds?.[0] || b.featuredId || null);
                setErrorBanner('');
                setInfoBanner('');
              }}
              className={`cursor-pointer rounded-[4px] border px-3 py-2 text-left transition ${
                selected
                  ? isLim
                    ? 'border-[#C8A97E] bg-[#23262E] text-[#ECEEF2]'
                    : 'border-[#5B8FB9] bg-[#23262E] text-[#ECEEF2]'
                  : 'border-white/[0.08] bg-[#1A1C21] text-[#9499A6] hover:bg-[#23262E] hover:text-[#ECEEF2]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-mono text-[10px] font-semibold uppercase tracking-[0.15em] ${
                    isLim ? 'text-[#C8A97E]' : 'text-[#5B8FB9]'
                  }`}
                >
                  {isLim ? 'Limited' : 'Standard'}
                </span>
                <span className="hidden truncate font-mono text-[8.5px] text-[#9499A6]/70 sm:inline">
                  {isLim ? 'Perm' : 'OG Pool'}
                </span>
              </div>
              <span className="mt-0.5 block truncate font-display text-xs font-bold sm:text-sm">
                {b.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Banner Stage (Scrollable internally) */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid gap-3.5 pb-2 lg:grid-cols-[1.45fr_1fr]">
          {/* Left: Featured Banner Visual */}
          <div className="flex flex-col justify-between rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-4 sm:p-5">
            {featuredChar ? (
              <>
                <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#121316]">
                  <CharacterArt
                    src={featuredChar.ultimateArt}
                    alt={featuredChar.name}
                    name={featuredChar.name}
                    ambientColor={featuredChar.ambientColor}
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded-[2px] bg-[#C8A97E] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#121316]">
                      S-Limited Rate Up
                    </span>
                    <span className="rounded-[2px] border border-white/[0.12] bg-[#121316]/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C8A97E]">
                      {banner.durationBadge || BANNER_DURATION_BADGE}
                    </span>
                    {(player.ownedCharacters || []).includes(featuredChar.id) && (
                      <span className="rounded-[2px] border border-[#6BA384]/60 bg-[#121316]/90 px-2 py-0.5 font-mono text-[10px] font-bold text-[#6BA384]">
                        DIMILIKI
                      </span>
                    )}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 border-t border-white/[0.08] bg-[#121316]/90 px-3 py-2.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
                      {banner.name}
                    </p>
                    <h2 className="font-display text-xl font-bold uppercase text-[#ECEEF2] sm:text-2xl">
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
                          className={`cursor-pointer overflow-hidden rounded-[4px] border p-1.5 text-left transition ${
                            activeSpirit
                              ? 'border-[#C8A97E] bg-[#23262E]'
                              : 'border-white/[0.08] bg-[#121316] hover:border-white/25'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[2px]">
                            <CharacterArt
                              src={spirit.portrait}
                              alt={spirit.name}
                              name={spirit.name}
                              ambientColor={spirit.ambientColor}
                            />
                            {spiritOwned && (
                              <span className="absolute bottom-0.5 left-0.5 rounded-[2px] bg-[#6BA384] px-1 font-mono text-[7px] font-bold text-[#121316]">
                                OWNED
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-[#ECEEF2]">
                            {spirit.name.split(' ')[0]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 space-y-2.5">
                  <p className="text-xs leading-relaxed text-[#9499A6] sm:text-sm">
                    {banner.desc}
                  </p>
                  <div className="grid grid-cols-3 gap-2 rounded-[4px] border border-white/[0.08] bg-[#121316] p-2.5 text-center font-mono text-xs tabular-nums">
                    <div>
                      <span className="block text-[10px] uppercase tracking-[0.15em] text-[#9499A6]">
                        Max HP
                      </span>
                      <span className="font-bold text-[#6BA384]">{featuredChar.maxHp}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-[0.15em] text-[#9499A6]">
                        ATK
                      </span>
                      <span className="font-bold text-[#C8A97E]">{featuredChar.baseAtk}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-[0.15em] text-[#9499A6]">
                        SPD
                      </span>
                      <span className="font-bold text-[#5B8FB9]">{featuredChar.speed}</span>
                    </div>
                  </div>
                  <p className="rounded-[4px] border border-white/[0.08] bg-[#121316] px-3 py-2 text-xs text-[#ECEEF2]">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5B8FB9]">
                      Pasif:{' '}
                    </span>
                    {featuredChar.passiveDesc}
                  </p>
                  <p className="rounded-[4px] border border-white/[0.08] bg-[#121316] px-3 py-2 text-xs text-[#ECEEF2]">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8A97E]">
                      Ult · {featuredChar.ultimate.name}:{' '}
                    </span>
                    {featuredChar.ultimate.desc}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="rounded-[4px] border border-[#5B8FB9]/45 bg-[#5B8FB9]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5B8FB9]">
                    {banner.durationBadge || 'Permanent Standard Pool'}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-[#ECEEF2] sm:text-3xl">
                    {banner.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#9499A6] sm:text-sm">
                    {banner.desc}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {STANDARD_S_POOL.map((char) => {
                    const owned = (player.ownedCharacters || []).includes(char.id);
                    const el = ELEMENTS[char.element];
                    return (
                      <div
                        key={char.id}
                        className="overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#121316] p-1.5"
                      >
                        <div className="relative aspect-square overflow-hidden rounded-[2px]">
                          <CharacterArt
                            src={char.portrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span
                            className={`absolute right-1 top-1 rounded-[2px] border px-1 font-mono text-[8px] font-bold ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                          {owned && (
                            <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#6BA384] px-1 font-mono text-[7.5px] font-bold text-[#121316]">
                              OWNED
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-center font-display text-[11px] font-bold text-[#ECEEF2]">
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
          <div className="flex flex-col justify-between gap-4 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-4 sm:p-5">
            <div className="space-y-3.5">
              {/* Pity & Rate-On Box */}
              <div className="rounded-[4px] border border-white/[0.08] bg-[#121316] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                    {isLimited ? 'Shared Limited Pity' : 'Standard Pity'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setShowHistoryModal(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9499A6] hover:border-[#5B8FB9]/60 hover:text-[#ECEEF2]"
                    >
                      <History className="h-3 w-3 text-[#5B8FB9]" />
                      History
                    </button>
                    <span className="font-display text-base font-bold tabular-nums text-[#C8A97E]">
                      {currentPity} / {HARD_PITY}
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-[2px] bg-[#23262E]">
                  <div
                    className="h-full bg-[#C8A97E] transition-all duration-300"
                    style={{ width: `${Math.min(100, (currentPity / HARD_PITY) * 100)}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10.5px] tabular-nums">
                  <span className="text-[#9499A6]">
                    Jaminan S-Rank dalam <strong className="text-[#ECEEF2]">{remainingToPity}</strong> pull
                  </span>
                  {isLimited && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-bold ${
                        player.isGuaranteed
                          ? 'border-[#6BA384]/50 bg-[#6BA384]/15 text-[#6BA384]'
                          : 'border-[#C8A97E]/45 bg-[#C8A97E]/10 text-[#C8A97E]'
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
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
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
                    className={`cursor-pointer rounded-[4px] border p-2.5 text-left transition ${
                      ticketType === 'f2p'
                        ? 'border-[#5B8FB9] bg-[#23262E] text-[#ECEEF2]'
                        : 'border-white/[0.08] bg-[#121316] text-[#9499A6] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold">F2P Ticket</span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#5B8FB9]">
                        {player.f2pTickets || 0}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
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
                    className={`cursor-pointer rounded-[4px] border p-2.5 text-left transition ${
                      ticketType === 'paid'
                        ? 'border-[#C8A97E] bg-[#23262E] text-[#ECEEF2]'
                        : 'border-white/[0.08] bg-[#121316] text-[#9499A6] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold">Paid Ticket</span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#C8A97E]">
                        {player.paidTickets || 0}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[#C8A97E]">
                      S-Rate: 6.6% (+5%)
                    </p>
                  </button>
                </div>
                <p className="font-mono text-[10px] tabular-nums text-[#9499A6]">
                  Rate aktif: <span className="text-[#ECEEF2]">{activeRateLabel}</span> · Duplikat = +{DUPLICATE_S_SHARD_BONUS} Shard
                </p>
              </div>

              {/* Ticket Exchange */}
              <div className="space-y-2 rounded-[4px] border border-white/[0.08] bg-[#121316] p-3">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                  Tukar Tiket (160 / Tiket)
                </p>
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-mono text-[#ECEEF2]">
                    {TICKET_COST_SHARDS} Shard → 1 F2P
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleExchange('f2p', 1)}
                      className="cursor-pointer rounded-[4px] border border-[#5B8FB9]/45 bg-[#23262E] px-2.5 py-1 font-mono text-[10px] font-bold text-[#5B8FB9] hover:bg-[#5B8FB9] hover:text-[#121316]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExchange('f2p', 10)}
                      className="cursor-pointer rounded-[4px] border border-[#5B8FB9]/45 bg-[#23262E] px-2.5 py-1 font-mono text-[10px] font-bold text-[#5B8FB9] hover:bg-[#5B8FB9] hover:text-[#121316]"
                    >
                      +10
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-mono text-[#C8A97E]">
                    {TICKET_COST_PRISMS} Prism → 1 Paid
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleExchange('paid', 1)}
                      className="cursor-pointer rounded-[4px] border border-[#C8A97E]/45 bg-[#23262E] px-2.5 py-1 font-mono text-[10px] font-bold text-[#C8A97E] hover:bg-[#C8A97E] hover:text-[#121316]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExchange('paid', 10)}
                      className="cursor-pointer rounded-[4px] border border-[#C8A97E]/45 bg-[#23262E] px-2.5 py-1 font-mono text-[10px] font-bold text-[#C8A97E] hover:bg-[#C8A97E] hover:text-[#121316]"
                    >
                      +10
                    </button>
                  </div>
                </div>
              </div>

              {errorBanner && (
                <div className="rounded-[4px] border border-[#C76D6D]/45 bg-[#C76D6D]/10 px-3 py-2 font-mono text-xs text-[#C76D6D]">
                  {errorBanner}
                </div>
              )}
              {infoBanner && (
                <div className="rounded-[4px] border border-[#6BA384]/45 bg-[#6BA384]/10 px-3 py-2 font-mono text-xs text-[#6BA384]">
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
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[4px] border py-3 font-display transition active:scale-95 ${
                  activeTicketCount >= 1
                    ? 'border-[#5B8FB9] bg-[#23262E] text-[#ECEEF2] hover:bg-[#5B8FB9] hover:text-[#121316]'
                    : 'border-white/[0.08] bg-[#121316] text-[#9499A6]/50'
                }`}
              >
                <span className="text-sm font-bold uppercase tracking-wider">
                  Summon 1x
                </span>
                <span className="mt-0.5 font-mono text-[10px] tabular-nums opacity-80">
                  1 {ticketType === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => handleSummonClick(10)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[4px] py-3 font-display transition active:scale-95 ${
                  activeTicketCount >= 10
                    ? 'bg-[#5B8FB9] text-[#121316] hover:bg-[#6d9ec5]'
                    : 'border border-white/[0.08] bg-[#121316] text-[#9499A6]/50'
                }`}
              >
                <span className="text-sm font-bold uppercase tracking-wider">
                  Summon 10x
                </span>
                <span className="mt-0.5 font-mono text-[10px] font-bold tabular-nums opacity-85">
                  10 {ticketType === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pull Results Overlay */}
      {pullResults && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 py-6 backdrop-blur-xs"
          onClick={() => setPullResults(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] w-full max-w-4xl overflow-y-auto rounded-[4px] border border-white/[0.08] bg-[#23262E] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
                  Hasil Summon · {pullResults.banner.shortTitle}
                </p>
                <h2 className="font-display text-xl font-bold text-[#ECEEF2] sm:text-2xl">
                  {pullResults.results.length}x Resonance Pull
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setPullResults(null);
                }}
                className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-1.5 text-[#9499A6] hover:text-[#ECEEF2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pullResults.totalDuplicateShards > 0 && (
              <div className="mt-3 rounded-[4px] border border-[#5B8FB9]/45 bg-[#1A1C21] px-3 py-2 font-mono text-xs text-[#ECEEF2] tabular-nums">
                Karakter S-Rank duplikat dikonversi menjadi{' '}
                <strong className="text-[#C8A97E]">
                  +{pullResults.totalDuplicateShards} Astral Shard
                </strong>
                !
              </div>
            )}

            <div
              className={`mt-4 grid gap-2.5 ${
                pullResults.results.length === 1
                  ? 'mx-auto max-w-xs grid-cols-1'
                  : 'grid-cols-2 sm:grid-cols-5'
              }`}
            >
              {pullResults.results.map((item) => {
                const isS = item.rarity === 'S';
                const char = item.character;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[4px] border p-2.5 text-center ${
                      isS
                        ? 'border-[#C8A97E]/75 bg-[#1A1C21]'
                        : item.rarity === 'A'
                          ? 'border-[#5B8FB9]/45 bg-[#1A1C21]'
                          : 'border-white/[0.08] bg-[#121316]'
                    }`}
                  >
                    {isS && char ? (
                      <>
                        <div className="relative aspect-square overflow-hidden rounded-[2px] border border-[#C8A97E]/45">
                          <CharacterArt
                            src={char.portrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span className="absolute left-1 top-1 rounded-[2px] bg-[#C8A97E] px-1.5 py-0 font-mono text-[8.5px] font-bold text-[#121316]">
                            S-RANK
                          </span>
                          {item.isNew ? (
                            <span className="absolute right-1 top-1 rounded-[2px] bg-[#6BA384] px-1.5 py-0 font-mono text-[8px] font-bold text-[#121316]">
                              BARU
                            </span>
                          ) : (
                            <span className="absolute right-1 top-1 rounded-[2px] bg-[#5B8FB9] px-1 py-0 font-mono text-[8px] font-bold text-[#121316]">
                              +320
                            </span>
                          )}
                        </div>
                        <div className="mt-2">
                          <p className="truncate font-display text-xs font-bold text-[#ECEEF2]">
                            {char.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[9px] text-[#C8A97E]">
                            {item.pityTriggered
                              ? 'HARD PITY 90'
                              : item.wasGuaranteed
                                ? 'RATE ON GUARANTEED'
                                : item.isRateOff
                                  ? 'RATE OFF → RATE ON'
                                  : 'FEATURED S-RANK'}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="flex min-h-[120px] flex-col items-center justify-center gap-1.5 py-2">
                        <Sparkles
                          className={`h-6 w-6 ${
                            item.rarity === 'A' ? 'text-[#5B8FB9]' : 'text-[#9499A6]/50'
                          }`}
                        />
                        <span
                          className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            item.rarity === 'A'
                              ? 'bg-[#5B8FB9]/20 text-[#5B8FB9]'
                              : 'bg-[#23262E] text-[#9499A6]'
                          }`}
                        >
                          {item.rarity}-RANK
                        </span>
                        <p className="font-display text-[11px] font-bold text-[#ECEEF2]">
                          {item.itemName}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setPullResults(null);
                }}
                className="cursor-pointer rounded-[4px] bg-[#5B8FB9] px-6 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#121316] hover:bg-[#6d9ec5]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summon History Modal */}
      {showHistoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-5 backdrop-blur-xs"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#23262E] shadow-2xl"
          >
            <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#1A1C21] px-4 py-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5B8FB9]">
                  Resonance Log · Terbaru ke Terlama
                </p>
                <h2 className="font-display text-base font-bold text-[#ECEEF2] sm:text-lg">
                  Riwayat Summon ({historyRows.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setShowHistoryModal(false);
                }}
                className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-1.5 text-[#9499A6] hover:text-[#ECEEF2]"
                aria-label="Tutup History Summon"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto bg-[#121316] p-3 sm:p-4">
              {loadingHistory && historyRows.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-8 font-mono text-xs text-[#9499A6]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#5B8FB9]" />
                  Mengambil riwayat dari Supabase...
                </div>
              ) : historyRows.length === 0 ? (
                <div className="rounded-[4px] border border-dashed border-white/[0.08] bg-[#1A1C21] px-4 py-8 text-center font-mono text-xs text-[#9499A6]">
                  Belum ada riwayat Summon tercatat.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {historyRows.map((item) => {
                    const isS = item.rarity === 'S';
                    const charName = item.characterName || item.character_name || item.name;
                    const bannerName = item.bannerName || item.banner_name || 'Banner';
                    const pityCount = Number(item.pityCount ?? item.pity_count ?? 0);
                    const createdAt = item.createdAt || item.created_at || item.pulledAt;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-[4px] border px-3 py-2 ${
                          isS
                            ? 'border-[#C8A97E]/55 bg-[#23262E]'
                            : 'border-white/[0.08] bg-[#1A1C21]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              isS
                                ? 'bg-[#C8A97E] text-[#121316]'
                                : item.rarity === 'A'
                                  ? 'bg-[#5B8FB9]/20 text-[#5B8FB9]'
                                  : 'bg-[#121316] text-[#9499A6]'
                            }`}
                          >
                            {item.rarity}-RANK
                          </span>
                          <span className="font-display text-xs font-bold text-[#ECEEF2] sm:text-sm">
                            {charName}
                          </span>
                          {item.isNew && (
                            <span className="rounded-[2px] bg-[#6BA384]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#6BA384]">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums text-[#9499A6]">
                          <span>{bannerName}</span>
                          {pityCount > 0 && (
                            <span className="rounded-[2px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 text-[#C8A97E]">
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
