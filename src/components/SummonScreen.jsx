import { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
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
  const [errorBanner, setErrorBanner] = useState('');
  const [infoBanner, setInfoBanner] = useState('');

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
      ? `${(PAID_S_RATE * 100).toFixed(1)}% (+5% Paid Bonus)`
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
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111827] p-3.5 sm:p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onBackToMenu?.();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0E17] px-3 py-2 font-mono text-xs font-bold text-slate-200 hover:border-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Menu
            </button>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-400">
                // EVENT SUMMON • {EVENT_TITLE}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold text-white sm:text-2xl">
                  Astral Resonance Summon
                </h1>
                <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  <Sparkles className="h-3 w-3" />
                  {BANNER_DURATION_BADGE}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0A0E17] px-2.5 py-1.5 font-mono text-xs font-bold text-cyan-300">
              <Coins className="h-3.5 w-3.5" />
              {(player.astralShards || 0).toLocaleString()} Shard
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0A0E17] px-2.5 py-1.5 font-mono text-xs font-bold text-amber-300">
              <Gem className="h-3.5 w-3.5" />
              {(player.astralPrisms || 0).toLocaleString()} Prism
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  onOpenTopUp?.();
                }}
                className="ml-1 inline-flex cursor-pointer items-center gap-0.5 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-200 hover:bg-cyan-500/35"
              >
                <Plus className="h-2.5 w-2.5" /> Top-Up
              </button>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0A0E17] px-2.5 py-1.5 font-mono text-xs font-bold text-slate-200">
              <Ticket className="h-3.5 w-3.5 text-cyan-400" />
              {player.f2pTickets || 0} F2P • {player.paidTickets || 0} Paid
            </span>
          </div>
        </header>
      )}

      {/* 5 Banner Selector Tabs (Sticky) */}
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {BANNERS.map((b) => {
          const selected = b.id === activeBannerId;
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
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition ${
                selected
                  ? b.type === 'limited'
                    ? 'border-amber-400/60 bg-[#161D2F] text-white'
                    : 'border-cyan-400/60 bg-[#161D2F] text-white'
                  : 'border-white/10 bg-[#111827] text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-mono text-[9px] font-bold uppercase tracking-wider ${
                    b.type === 'limited' ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                >
                  {b.type === 'limited' ? 'LIMITED' : 'STANDARD'}
                </span>
                <span className="hidden truncate font-mono text-[8px] text-slate-400 sm:inline">
                  {b.type === 'limited' ? 'PERMANENT' : 'OG POOL'}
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
      <div className="grid gap-4 pb-2 lg:grid-cols-[1.45fr_1fr]">
        {/* Left: Featured Banner Visual */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111827] p-4 sm:p-5">
          {featuredChar ? (
            <>
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
                <CharacterArt
                  src={featuredChar.ultimateArt}
                  alt={featuredChar.name}
                  name={featuredChar.name}
                  ambientColor={featuredChar.ambientColor}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E17] via-black/35 to-transparent" />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-black text-slate-950">
                    S-LIMITED RATE UP
                  </span>
                  <span className="rounded border border-amber-400/40 bg-[#0A0E17]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                    {banner.durationBadge || BANNER_DURATION_BADGE}
                  </span>
                  <span className="rounded border border-white/20 bg-[#0A0E17]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                    {(featuredChar.origin || 'ASTRAL DIVISION').toUpperCase()}
                  </span>
                  {(player.ownedCharacters || []).includes(featuredChar.id) && (
                    <span className="rounded border border-emerald-400/50 bg-emerald-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      DIMILIKI
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 left-3 right-3">
                  <p className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-amber-300">
                    {banner.name}
                  </p>
                  <h2 className="font-display text-2xl font-bold uppercase text-white sm:text-3xl">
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
                        className={`cursor-pointer overflow-hidden rounded-lg border p-1.5 text-left transition ${
                          activeSpirit
                            ? 'border-amber-400 bg-[#182032]'
                            : 'border-white/10 bg-[#0A0E17] hover:border-white/25'
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden rounded">
                          <CharacterArt
                            src={spirit.portrait}
                            alt={spirit.name}
                            name={spirit.name}
                            ambientColor={spirit.ambientColor}
                          />
                          {spiritOwned && (
                            <span className="absolute bottom-0.5 left-0.5 rounded bg-emerald-500/90 px-1 font-mono text-[7px] font-black text-slate-950">
                              OWNED
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-center font-display text-[10px] font-bold text-white">
                          {spirit.name.split(' ')[0]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 space-y-2.5">
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {banner.desc}
                </p>
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#0A0E17] p-2.5 text-center font-mono text-xs">
                  <div>
                    <span className="block text-[9px] text-slate-500">MAX HP</span>
                    <span className="font-bold text-emerald-300">{featuredChar.maxHp}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-500">ATK</span>
                    <span className="font-bold text-amber-300">{featuredChar.baseAtk}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-500">SPD</span>
                    <span className="font-bold text-cyan-300">{featuredChar.speed}</span>
                  </div>
                </div>
                <p className="rounded-lg border border-white/10 bg-[#0A0E17] px-3 py-2 text-xs text-slate-300">
                  <span className="font-mono font-bold text-cyan-300">PASIF:</span>{' '}
                  {featuredChar.passiveDesc}
                </p>
                <p className="rounded-lg border border-white/10 bg-[#0A0E17] px-3 py-2 text-xs text-slate-300">
                  <span className="font-mono font-bold text-amber-300">
                    ULT — {featuredChar.ultimate.name}:
                  </span>{' '}
                  {featuredChar.ultimate.desc}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  {banner.durationBadge || 'PERMANENT STANDARD POOL'}
                </span>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
                  {banner.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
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
                      className="overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17] p-1.5"
                    >
                      <div className="relative aspect-square overflow-hidden rounded">
                        <CharacterArt
                          src={char.portrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                        />
                        <span
                          className={`absolute right-1 top-1 rounded border px-1 font-mono text-[8px] font-bold ${el.badgeClass}`}
                        >
                          {char.element}
                        </span>
                        {owned && (
                          <span className="absolute bottom-1 left-1 rounded bg-emerald-500/90 px-1 font-mono text-[7.5px] font-black text-slate-950">
                            OWNED
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-center font-display text-[11px] font-bold text-white">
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
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111827] p-4 sm:p-5">
          <div className="space-y-3.5">
            {/* Pity & Rate-On Box */}
            <div className="rounded-lg border border-white/10 bg-[#0A0E17] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isLimited ? 'Shared Limited Pity' : 'Standard Pity'}
                </span>
                <span className="font-display text-base font-extrabold text-amber-300">
                  {currentPity} / {HARD_PITY}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, (currentPity / HARD_PITY) * 100)}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10.5px]">
                <span className="text-slate-400">
                  Jaminan S-Rank dalam <strong className="text-white">{remainingToPity}</strong> pull
                </span>
                {isLimited && (
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-bold ${
                      player.isGuaranteed
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {player.isGuaranteed ? 'RATE ON (100% Featured)' : '50/50 Rate Off'}
                  </span>
                )}
              </div>
            </div>

            {/* Ticket Selector */}
            <div className="space-y-2">
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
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
                  className={`cursor-pointer rounded-lg border p-2.5 text-left transition ${
                    ticketType === 'f2p'
                      ? 'border-cyan-400 bg-cyan-950/35 text-white'
                      : 'border-white/10 bg-[#0A0E17] text-slate-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold">F2P Ticket</span>
                    <span className="font-mono text-xs font-extrabold text-cyan-300">
                      {player.f2pTickets || 0}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-cyan-300">
                    S-Rank Rate: 1.6%
                  </p>
                </button>

                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    setTicketType('paid');
                  }}
                  className={`cursor-pointer rounded-lg border p-2.5 text-left transition ${
                    ticketType === 'paid'
                      ? 'border-amber-400 bg-amber-950/30 text-white'
                      : 'border-white/10 bg-[#0A0E17] text-slate-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold">Paid Ticket</span>
                    <span className="font-mono text-xs font-extrabold text-amber-300">
                      {player.paidTickets || 0}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-amber-300">
                    S-Rank Rate: 6.6% (+5%)
                  </p>
                </button>
              </div>
              <p className="font-mono text-[10px] text-slate-400">
                Rate aktif: <span className="text-white">{activeRateLabel}</span> • Duplikat S = +{DUPLICATE_S_SHARD_BONUS} Shard
              </p>
            </div>

            {/* Ticket Exchange */}
            <div className="space-y-2 rounded-lg border border-white/10 bg-[#0A0E17] p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Penukaran Tiket (160 / Tiket)
              </p>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-cyan-300">
                  {TICKET_COST_SHARDS} Shard → 1 F2P
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExchange('f2p', 1)}
                    className="cursor-pointer rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExchange('f2p', 10)}
                    className="cursor-pointer rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    +10
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-amber-300">
                  {TICKET_COST_PRISMS} Prism → 1 Paid
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExchange('paid', 1)}
                    className="cursor-pointer rounded border border-amber-400/40 bg-amber-500/15 px-2 py-1 font-mono text-[10px] font-bold text-amber-200 hover:bg-amber-500/30"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExchange('paid', 10)}
                    className="cursor-pointer rounded border border-amber-400/40 bg-amber-500/15 px-2 py-1 font-mono text-[10px] font-bold text-amber-200 hover:bg-amber-500/30"
                  >
                    +10
                  </button>
                </div>
              </div>
            </div>

            {errorBanner && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 font-mono text-xs text-rose-200">
                {errorBanner}
              </div>
            )}
            {infoBanner && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 font-mono text-xs text-emerald-200">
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
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border py-3 font-display transition active:scale-95 ${
                activeTicketCount >= 1
                  ? 'border-cyan-400/60 bg-[#0A0E17] text-white hover:border-cyan-300'
                  : 'border-white/10 bg-[#0A0E17] text-slate-500'
              }`}
            >
              <span className="text-sm font-extrabold uppercase tracking-wider">
                Summon 1x
              </span>
              <span className="mt-0.5 font-mono text-[10px] text-cyan-300">
                1 {ticketType === 'paid' ? 'Paid Ticket' : 'F2P Ticket'}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => handleSummonClick(10)}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg py-3 font-display transition active:scale-95 ${
                activeTicketCount >= 10
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'border border-white/10 bg-[#0A0E17] text-slate-500'
              }`}
            >
              <span className="text-sm font-black uppercase tracking-wider">
                Summon 10x
              </span>
              <span
                className={`mt-0.5 font-mono text-[10px] font-bold ${
                  activeTicketCount >= 10 ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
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
            className="max-h-[88dvh] w-full max-w-4xl overflow-y-auto rounded-xl border border-white/10 bg-[#0A0E17] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-amber-300">
                  // HASIL SUMMON • {pullResults.banner.shortTitle}
                </p>
                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {pullResults.results.length}x Resonance Pull
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setPullResults(null);
                }}
                className="cursor-pointer rounded-lg border border-white/10 bg-[#111827] p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pullResults.totalDuplicateShards > 0 && (
              <div className="mt-3 rounded-lg border border-cyan-500/35 bg-cyan-950/30 px-3 py-2 font-mono text-xs text-cyan-200">
                Karakter S-Rank duplikat dikonversi menjadi{' '}
                <strong className="text-amber-300">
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
                    className={`rounded-lg border p-2.5 text-center ${
                      isS
                        ? 'border-amber-400/70 bg-[#181C2B]'
                        : item.rarity === 'A'
                          ? 'border-cyan-500/35 bg-[#111827]'
                          : 'border-white/10 bg-[#111827]'
                    }`}
                  >
                    {isS && char ? (
                      <>
                        <div className="relative aspect-square overflow-hidden rounded border border-amber-400/40">
                          <CharacterArt
                            src={char.portrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span className="absolute left-1 top-1 rounded bg-amber-400 px-1.5 py-0 font-mono text-[9px] font-black text-slate-950">
                            S-RANK
                          </span>
                          {item.isNew ? (
                            <span className="absolute right-1 top-1 rounded bg-emerald-400 px-1.5 py-0 font-mono text-[8.5px] font-black text-slate-950">
                              BARU!
                            </span>
                          ) : (
                            <span className="absolute right-1 top-1 rounded bg-cyan-400 px-1 py-0 font-mono text-[8px] font-black text-slate-950">
                              +320 SHARD
                            </span>
                          )}
                        </div>
                        <div className="mt-2">
                          <p className="truncate font-display text-xs font-extrabold text-white">
                            {char.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[9px] text-amber-300">
                            {item.pityTriggered
                              ? 'HARD PITY 90'
                              : item.wasGuaranteed
                                ? 'RATE ON GUARANTEED'
                                : item.isRateOff
                                  ? 'RATE OFF (50/50 → RATE ON)'
                                  : 'FEATURED S-RANK'}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="flex min-h-[120px] flex-col items-center justify-center gap-1.5 py-2">
                        <Sparkles
                          className={`h-6 w-6 ${
                            item.rarity === 'A' ? 'text-cyan-300' : 'text-slate-500'
                          }`}
                        />
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            item.rarity === 'A'
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {item.rarity}-RANK
                        </span>
                        <p className="font-display text-[11px] font-bold text-slate-200">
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
                className="cursor-pointer rounded-lg bg-cyan-500 px-6 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-cyan-400"
              >
                Tutup
              </button>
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
