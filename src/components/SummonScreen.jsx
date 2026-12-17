import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  History,
  Info,
  Loader2,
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
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import CharacterArt from './CharacterArt.jsx';
import SummonSequenceOverlay from './SummonSequenceOverlay.jsx';
import ResourceBar from './shared/ResourceBar.jsx';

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
  const [showRateModal, setShowRateModal] = useState(false);
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [infoBanner, setInfoBanner] = useState('');
  useBodyScrollLock(showHistoryModal || showRateModal || showExchangeModal);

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
      `Berhasil menukar ${qty} ${type === 'paid' ? 'Paid Ticket' : 'Free Ticket'}!`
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
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {/* 1. Top Bar (Mode Standalone) */}
      {!embedded && (
        <header className="mb-2 flex h-12 shrink-0 items-center justify-between gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onBackToMenu?.();
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kembali</span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[15px] font-bold text-[var(--text-primary)] sm:text-[18px]">
                Astral Resonance Gacha
              </h1>
            </div>
            <span className="hidden items-center gap-1 rounded-[2px] bg-[var(--accent-gold)]/12 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-gold)] md:inline-flex">
              <Sparkles className="h-3 w-3" />
              {BANNER_DURATION_BADGE}
            </span>
          </div>

          <ResourceBar
            compact
            astralShards={player.astralShards}
            astralPrisms={player.astralPrisms}
            f2pTickets={player.f2pTickets}
            paidTickets={player.paidTickets}
            onOpenTopUp={(tab) => onOpenTopUp?.(tab)}
          />
        </header>
      )}

      {/* 2. Split Utama: Panel Kiri (List Banner) + Area Showcase Kanan (Artwork Full + Tombol Summon Pojok Kanan Bawah) */}
      <div className="flex min-h-0 flex-1 flex-row gap-2.5 overflow-hidden sm:gap-3">
        {/* Panel Kiri — Daftar Banner Vertikal Kompak */}
        <aside
          aria-label="Daftar Banner Gacha"
          className="flex w-[132px] shrink-0 flex-col gap-1.5 overflow-y-auto pr-0.5 sm:w-[174px] md:w-[215px]"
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
                className={`flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-[2px] border px-2 py-2 text-left transition active:scale-[0.98] sm:px-2.5 ${
                  selected
                    ? 'border-2 border-[#0184FF] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {bChar && (
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-[2px] bg-[#111317] sm:h-9 sm:w-9">
                    <CharacterArt
                      src={bChar.portrait}
                      alt={bChar.name}
                      name={bChar.name}
                      ambientColor={bChar.ambientColor}
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span
                    className={`block text-[9.5px] font-semibold leading-none sm:text-[10px] ${
                      isLim ? 'text-[var(--accent-gold)]' : 'text-[var(--accent-astral)]'
                    }`}
                  >
                    {isLim ? 'Limited' : 'Standard'}
                  </span>
                  <span className="mt-1 block truncate font-display text-[11.5px] font-bold leading-tight sm:text-[13px]">
                    {b.shortTitle}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Showcase Utama — Full Artwork + Tombol Summon di Pojok Kanan Bawah */}
        <section className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[#111317]">
          {featuredChar ? (
            <>
              <CharacterArt
                src={featuredChar.ultimateArt}
                alt={featuredChar.name}
                name={featuredChar.name}
                ambientColor={featuredChar.ambientColor}
                className="h-full w-full object-cover object-center"
              />

              {/* Overlay Gradien Tipis untuk Keterbacaan Teks */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(11,13,18,0.88) 0%, rgba(11,13,18,0.38) 48%, rgba(11,13,18,0.12) 100%), linear-gradient(180deg, rgba(11,13,18,0.25) 0%, transparent 40%, rgba(11,13,18,0.92) 100%)',
                }}
              />

              {/* Top-Left Info Karakter & Banner */}
              <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[68%] space-y-1.5 sm:left-5 sm:top-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-[2px] bg-[#C8A97E] px-2 py-0.5 text-[10px] font-bold text-[#111317] sm:text-[11px]">
                    S-Limited Rate Up
                  </span>
                  <span className="hidden rounded-[2px] bg-black/70 px-2 py-0.5 text-[10px] font-medium text-[#C8A97E] sm:inline-block">
                    {banner.durationBadge || BANNER_DURATION_BADGE}
                  </span>
                  {(player.ownedCharacters || []).includes(featuredChar.id) && (
                    <span className="rounded-[2px] bg-[#6BA384] px-2 py-0.5 text-[10px] font-bold text-[#111317] sm:text-[11px]">
                      Dimiliki
                    </span>
                  )}
                </div>

                <p className="text-[11.5px] font-semibold text-[#C8A97E] sm:text-[13px]">
                  {banner.name}
                </p>
                <h2 className="font-display text-[22px] font-bold leading-tight text-white sm:text-[30px] lg:text-[34px]">
                  {featuredChar.name}
                </h2>
                <p className="hidden max-w-md text-[12.5px] leading-relaxed text-white/80 md:block">
                  {banner.desc}
                </p>
              </div>

              {/* Multi-Featured Spirit Switcher (Pojok Kanan Atas jika Banner Multi-Rate-Up) */}
              {multiFeaturedChars.length > 1 && (
                <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-[2px] border border-white/15 bg-black/65 p-1 backdrop-blur-xs sm:right-4 sm:top-4">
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
                        title={spirit.name}
                        className={`relative h-9 w-9 cursor-pointer overflow-hidden rounded-[2px] transition sm:h-11 sm:w-11 ${
                          activeSpirit
                            ? 'ring-2 ring-[#0184FF] opacity-100'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <CharacterArt
                          src={spirit.portrait}
                          alt={spirit.name}
                          name={spirit.name}
                          ambientColor={spirit.ambientColor}
                        />
                        {spiritOwned && (
                          <span className="absolute bottom-0 right-0 h-2 w-2 bg-[#6BA384]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Showcase Standard Pool (Saat tab Standard Banner aktif) */
            <div className="flex min-h-0 flex-1 flex-col justify-between bg-[var(--bg-surface)] p-3 pb-24 sm:p-5 sm:pb-24">
              <div className="shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] bg-[var(--accent-astral)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-astral)]">
                    {banner.durationBadge || 'Permanent Standard Pool'}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-[18px] font-bold text-[var(--text-primary)] sm:text-[24px]">
                  {banner.name}
                </h2>
                <p className="mt-0.5 hidden text-[12.5px] text-[var(--text-secondary)] sm:block">
                  {banner.desc}
                </p>
              </div>

              <div className="mt-2 grid min-h-0 flex-1 grid-cols-4 gap-2 overflow-y-auto pr-0.5">
                {STANDARD_S_POOL.map((char, idx) => {
                  const owned = (player.ownedCharacters || []).includes(char.id);
                  const el = ELEMENTS[char.element];
                  return (
                    <div
                      key={char.id}
                      style={{ '--stagger-i': idx }}
                      className="animate-stagger-item flex flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5"
                    >
                      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[2px]">
                        <CharacterArt
                          src={char.portrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                        />
                        <span
                          className={`absolute right-1 top-1 rounded-[2px] px-1 text-[8.5px] font-bold ${el.badgeClass}`}
                        >
                          {char.element}
                        </span>
                        {owned && (
                          <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#6BA384] px-1 text-[8.5px] font-bold text-[#111317]">
                            Dimiliki
                          </span>
                        )}
                      </div>
                      <p className="mt-1 shrink-0 truncate text-center font-display text-[10.5px] font-bold text-[var(--text-primary)] sm:text-[11.5px]">
                        {char.name.split(' ')[0]}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pojok Kiri Bawah Showcase — Info Ringkas Rate Aktif */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden max-w-[44%] flex-col gap-1 sm:flex">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-[2px] bg-black/70 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white/85 backdrop-blur-xs">
              Rate Aktif: <strong className="text-[#C8A97E]">{activeRateLabel}</strong>
            </span>
          </div>

          {/* Pojok Kanan Bawah Showcase — Pemilih Tiket + Tombol Summon 1x & Summon 10x */}
          <div className="absolute bottom-2.5 right-2.5 z-20 flex flex-col items-end gap-1.5 sm:bottom-4 sm:right-4">
            {(errorBanner || infoBanner) && (
              <div
                className={`rounded-[2px] px-2.5 py-1 text-[11.5px] font-semibold shadow-md ${
                  errorBanner
                    ? 'bg-[#991B1B] text-white'
                    : 'bg-[#6BA384] text-[#111317]'
                }`}
              >
                {errorBanner || infoBanner}
              </div>
            )}

            {/* Toggle Jenis Tiket (F2P / Paid) */}
            <div className="flex items-center gap-1 rounded-[2px] border border-white/15 bg-black/75 p-1 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setTicketType('f2p');
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-bold tabular-nums transition ${
                  ticketType === 'f2p'
                    ? 'bg-[#0184FF] text-white'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Ticket className="h-3 w-3" />
                Free: {player.f2pTickets || 0}
              </button>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setTicketType('paid');
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-bold tabular-nums transition ${
                  ticketType === 'paid'
                    ? 'bg-[#C8A97E] text-[#111317]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Paid: {player.paidTickets || 0}
              </button>
            </div>

            {/* Tombol Summon 1x & 10x */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => handleSummonClick(1)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[2px] border px-3.5 py-2 font-display shadow-lg transition active:scale-[0.97] sm:min-w-[122px] sm:px-4 sm:py-2.5 ${
                  activeTicketCount >= 1
                    ? 'border-white/25 bg-[#1E232D]/95 text-white hover:border-[#0184FF]'
                    : 'border-white/10 bg-[#14171D]/85 text-white/55'
                }`}
              >
                <span className="text-[12.5px] font-bold sm:text-[14px]">Summon 1x</span>
                <span className="text-[10.5px] font-medium tabular-nums opacity-85 sm:text-[11px]">
                  1 {ticketType === 'paid' ? 'Paid Ticket' : 'Free Ticket'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => handleSummonClick(10)}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[2px] border px-4 py-2 font-display shadow-lg transition active:scale-[0.97] sm:min-w-[138px] sm:px-5 sm:py-2.5 ${
                  activeTicketCount >= 10
                    ? 'border-[#C8A97E] bg-[#ECEEF2] text-[#111317] hover:brightness-95'
                    : 'border-white/10 bg-[#14171D]/85 text-white/55'
                }`}
              >
                <span className="text-[12.5px] font-bold sm:text-[14px]">Summon 10x</span>
                <span className="text-[10.5px] font-semibold tabular-nums opacity-85 sm:text-[11px]">
                  10 {ticketType === 'paid' ? 'Paid Ticket' : 'Free Ticket'}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 3. Panel Bawah Tengah (Trapesium / Dock Gelap): Info Pity & Akses Detail Rate / History / Exchange */}
      <div className="flex shrink-0 justify-center pt-1.5 sm:pt-2">
        <div
          style={{
            clipPath: 'polygon(14px 0, calc(100% - 14px) 0, 100% 100%, 0 100%)',
          }}
          className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2 shadow-[0_-6px_24px_rgba(0,0,0,0.28)] sm:px-8"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate font-display text-[12px] font-bold text-[var(--text-primary)] sm:text-[13px]">
              {banner.shortTitle}
            </span>
            <span className="rounded-[2px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[var(--accent-gold)]">
              Pity {currentPity} / {HARD_PITY}
            </span>
            {isLimited && (
              <span
                className={`hidden items-center gap-1 rounded-[2px] px-2 py-0.5 text-[10.5px] font-semibold sm:inline-flex ${
                  player.isGuaranteed
                    ? 'bg-[#6BA384]/15 text-[#6BA384]'
                    : 'bg-[#C8A97E]/12 text-[#C8A97E]'
                }`}
              >
                <ShieldCheck className="h-3 w-3" />
                {player.isGuaranteed ? 'Rate On' : '50/50'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playCardSelect();
                setShowRateModal(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <Info className="h-3 w-3 text-[#0184FF]" />
              Detail Rate
            </button>
            <button
              type="button"
              onClick={() => {
                playCardSelect();
                setShowHistoryModal(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <History className="h-3 w-3 text-[#C8A97E]" />
              History
            </button>
            <button
              type="button"
              onClick={() => {
                playCardSelect();
                setShowExchangeModal(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[#0184FF]/15 px-2.5 py-1 text-[11.5px] font-semibold text-[#0184FF] transition hover:bg-[#0184FF]/25"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Exchange
            </button>
          </div>
        </div>
      </div>

      {/* Cinematic 3-Stage Pull Results Overlay */}
      <SummonSequenceOverlay
        pullResults={pullResults}
        equippedSkins={player?.equippedSkins || {}}
        onClose={() => setPullResults(null)}
      />

      {/* Modal Detail Rate & Pity */}
      {showRateModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setShowRateModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-enter flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
            >
              <header className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
                <div>
                  <p className="text-[12px] font-medium text-[var(--accent-astral)]">
                    {banner.name}
                  </p>
                  <h2 className="font-display text-[17px] font-bold">Detail Rate &amp; Pity</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRateModal(false)}
                  className="cursor-pointer rounded-[2px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--bg-canvas)] p-5 text-[13px]">
                <div className="rounded-[2px] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Pity Saat Ini</span>
                    <strong className="tabular-nums text-[var(--accent-gold)]">
                      {currentPity} / {HARD_PITY}
                    </strong>
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                    Jaminan S-Rank maksimal dalam <strong className="text-[var(--text-primary)]">{remainingToPity}</strong> pull lagi.
                  </p>
                  {isLimited && (
                    <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                      Status jaminan Limited: <strong className="text-[#6BA384]">{player.isGuaranteed ? 'Rate On (100% Featured)' : '50/50 Rate Off'}</strong>
                    </p>
                  )}
                </div>
                <div className="space-y-1.5 rounded-[2px] bg-[var(--bg-surface)] p-3.5 tabular-nums">
                  <p className="font-display text-[14px] font-bold">Perbandingan Tiket</p>
                  <p className="text-[var(--text-secondary)]">
                    • Free Ticket: Base S-Rank Rate <strong className="text-[var(--text-primary)]">1.6%</strong>
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    • Paid Ticket: Base S-Rank Rate <strong className="text-[var(--accent-gold)]">6.6% (+5% Bonus)</strong>
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    • Duplikat karakter S-Rank otomatis dikonversi menjadi <strong className="text-[var(--accent-gold)]">+{DUPLICATE_S_SHARD_BONUS} Astral Shard</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Tukar Tiket (Exchange) */}
      {showExchangeModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setShowExchangeModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-enter flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
            >
              <header className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
                <div>
                  <p className="text-[12px] font-medium text-[var(--accent-astral)]">
                    160 Resource = 1 Tiket
                  </p>
                  <h2 className="font-display text-[17px] font-bold">Exchange Tiket Summon</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExchangeModal(false)}
                  className="cursor-pointer rounded-[2px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--bg-canvas)] p-5 text-[13px] tabular-nums">
                <div className="rounded-[2px] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span>{TICKET_COST_SHARDS} Astral Shard → 1 Free Ticket</span>
                    <span className="text-[12px] text-[var(--text-secondary)]">
                      Saldo: {Number(player.astralShards || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('f2p', 1)}
                      className="flex-1 cursor-pointer rounded-[2px] bg-[#0184FF]/15 py-2 font-bold text-[#0184FF] hover:bg-[#0184FF] hover:text-white disabled:opacity-45"
                    >
                      Tukar +1
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('f2p', 10)}
                      className="flex-1 cursor-pointer rounded-[2px] bg-[#0184FF] py-2 font-bold text-white hover:opacity-90 disabled:opacity-45"
                    >
                      Tukar +10
                    </button>
                  </div>
                </div>

                <div className="rounded-[2px] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--accent-gold)]">
                      {TICKET_COST_PRISMS} Astral Prism → 1 Paid Ticket
                    </span>
                    <span className="text-[12px] text-[var(--text-secondary)]">
                      Saldo: {Number(player.astralPrisms || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('paid', 1)}
                      className="flex-1 cursor-pointer rounded-[2px] bg-[#C8A97E]/15 py-2 font-bold text-[#C8A97E] hover:bg-[#C8A97E] hover:text-[#111317] disabled:opacity-45"
                    >
                      Tukar +1
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingTopUp}
                      onClick={() => handleExchange('paid', 10)}
                      className="flex-1 cursor-pointer rounded-[2px] bg-[#C8A97E] py-2 font-bold text-[#111317] hover:opacity-90 disabled:opacity-45"
                    >
                      Tukar +10
                    </button>
                  </div>
                </div>

                {(errorBanner || infoBanner) && (
                  <p
                    className={`rounded-[2px] px-3 py-2 text-[12.5px] font-semibold ${
                      errorBanner
                        ? 'bg-[#C76D6D]/15 text-[#C76D6D]'
                        : 'bg-[#6BA384]/15 text-[#6BA384]'
                    }`}
                  >
                    {errorBanner || infoBanner}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Summon History Modal */}
      {showHistoryModal &&
        typeof document !== 'undefined' &&
        createPortal(
        <div
          className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-enter flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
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

            <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-5">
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
        </div>,
        document.body
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="safe-area-shell cyber-duel-bg relative flex h-[100dvh] w-screen flex-col overflow-hidden p-2.5 sm:p-4">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden">{content}</div>
    </div>
  );
}
