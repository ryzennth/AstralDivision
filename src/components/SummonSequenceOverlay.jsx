import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import { ELEMENTS } from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { triggerHeavyHaptic } from '../utils/haptics.js';
import { playSfx } from '../lib/sfx.js';
import { playCardSelect } from '../utils/soundFx.js';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import AstralEmblem from './AstralEmblem.jsx';
import CharacterArt from './CharacterArt.jsx';

const RARITY_RANK = { B: 1, A: 2, S: 3 };

function getRiftStyle(highestRarity) {
  if (highestRarity === 'S') {
    return {
      color: '#C8A97E',
      secondary: '#0184FF',
      label: 'ECLIPSED GOLD // S-RANK SIGNATURE DETECTED',
      badge: 'S-RANK RIFT',
    };
  }
  if (highestRarity === 'A') {
    return {
      color: '#0184FF',
      secondary: '#ECEEF2',
      label: 'ASTRAL COBALT // HIGH RESONANCE',
      badge: 'A-RANK RIFT',
    };
  }
  return {
    color: '#94A3B8',
    secondary: '#ECEEF2',
    label: 'SLATE SILVER // STANDARD SIGNAL',
    badge: 'B-RANK SIGNAL',
  };
}

export default function SummonSequenceOverlay({
  pullResults,
  equippedSkins = {},
  onClose,
}) {
  const results = pullResults?.results || [];
  const highestRarity = useMemo(() => {
    return results.reduce((best, item) => {
      return (RARITY_RANK[item.rarity] || 0) > (RARITY_RANK[best] || 0)
        ? item.rarity
        : best;
    }, 'B');
  }, [results]);

  const riftStyle = getRiftStyle(highestRarity);

  // 'calibrate' -> 'rift' -> 'cards' -> 'summary'
  const [stage, setStage] = useState('calibrate');
  const [flippedIndices, setFlippedIndices] = useState(() => new Set());
  const [spotlightQueue, setSpotlightQueue] = useState([]);
  const [activeSpotlight, setActiveSpotlight] = useState(null);
  const autoRevealTimersRef = useRef([]);
  useBodyScrollLock(Boolean(pullResults));

  const clearTimers = () => {
    autoRevealTimersRef.current.forEach((id) => clearTimeout(id));
    autoRevealTimersRef.current = [];
  };

  useEffect(() => {
    if (!pullResults) return undefined;
    clearTimers();
    setStage('calibrate');
    setFlippedIndices(new Set());
    setSpotlightQueue([]);
    setActiveSpotlight(null);

    playSfx('gacha_charge');

    const t1 = setTimeout(() => {
      setStage('rift');
      if (highestRarity === 'S') {
        triggerHeavyHaptic();
        playSfx('gacha_sr_reveal');
      } else {
        playSfx('gacha_flip');
      }
    }, 920);

    const t2 = setTimeout(() => {
      setStage('cards');
    }, 1860);

    autoRevealTimersRef.current.push(t1, t2);
    return clearTimers;
  }, [pullResults, highestRarity]);

  // Trigger S-Rank Spotlight whenever items are queued and none currently shown
  useEffect(() => {
    if (!activeSpotlight && spotlightQueue.length > 0 && stage === 'cards') {
      const [nextItem, ...rest] = spotlightQueue;
      setActiveSpotlight(nextItem);
      setSpotlightQueue(rest);
      triggerHeavyHaptic();
      playSfx('gacha_sr_reveal');
    }
  }, [activeSpotlight, spotlightQueue, stage]);

  // Auto flip 1x card or gently cascade 10x cards unless paused on S-Rank Spotlight
  useEffect(() => {
    if (stage !== 'cards' || activeSpotlight) return undefined;

    const nextUnflipped = results.findIndex((_, idx) => !flippedIndices.has(idx));
    if (nextUnflipped === -1) return undefined;

    const delay = results.length === 1 ? 260 : 190;
    const timer = setTimeout(() => {
      revealCardAtIndex(nextUnflipped, { suppressSound: false });
    }, delay);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, activeSpotlight, flippedIndices, results]);

  if (!pullResults || typeof document === 'undefined') return null;

  const revealCardAtIndex = (idx, { suppressSound = false } = {}) => {
    if (flippedIndices.has(idx)) return;
    const item = results[idx];
    setFlippedIndices((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });

    if (item?.rarity === 'S') {
      playSfx('gacha_sr_reveal');
      setSpotlightQueue((prev) =>
        prev.some((p) => p.id === item.id) ? prev : [...prev, item]
      );
    } else if (!suppressSound) {
      playSfx('gacha_flip');
    }
  };

  const handleRevealAll = () => {
    playSfx('gacha_flip');
    const sQueue = [];
    const nextFlipped = new Set(flippedIndices);
    results.forEach((item, idx) => {
      if (!nextFlipped.has(idx)) {
        nextFlipped.add(idx);
        if (item.rarity === 'S') sQueue.push(item);
      }
    });
    setFlippedIndices(nextFlipped);
    if (sQueue.length > 0 && !activeSpotlight) {
      setSpotlightQueue((prev) => [...prev, ...sQueue]);
    } else if (sQueue.length === 0) {
      setStage('summary');
    }
  };

  const handleSkipToSummary = () => {
    clearTimers();
    playCardSelect();
    setActiveSpotlight(null);
    setSpotlightQueue([]);
    setFlippedIndices(new Set(results.map((_, i) => i)));
    setStage('summary');
  };

  const allCardsRevealed =
    results.length > 0 && flippedIndices.size >= results.length && !activeSpotlight && spotlightQueue.length === 0;

  const handleBackdropInteraction = () => {
    if (stage === 'summary') {
      playCardSelect();
      onClose?.();
      return;
    }
    handleSkipToSummary();
  };

  return createPortal(
    <div
      onClick={handleBackdropInteraction}
      className="animate-backdrop-enter fixed inset-0 z-[100] flex cursor-pointer flex-col overflow-hidden bg-[#0E1015]/95 text-[#ECEEF2] select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Summon Sequence"
    >
      {/* Top Telemetry Bar */}
      <div className="pointer-events-none relative z-40 flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#14171D]/90 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <AstralEmblem className="h-5 w-5 text-[#ECEEF2]" />
          <div>
            <p className="text-[12px] font-medium text-[#8E96A4]">
              Astral Resonance
            </p>
            <p className="font-display text-[15px] font-bold text-[#ECEEF2]">
              {pullResults.banner?.shortTitle || pullResults.banner?.name} · {results.length}x
            </p>
          </div>
        </div>

        <span className="text-[12.5px] font-medium text-[#8E96A4]">
          {stage !== 'summary' ? 'Ketuk area luar untuk Skip' : 'Ketuk luar panel untuk tutup'}
        </span>
      </div>

      {/* STAGE 1: ASTRAL SEAL CALIBRATION */}
      {stage === 'calibrate' && (
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.08]" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.08]" />
          <div className="pointer-events-none absolute h-64 w-64 rounded-full border border-dashed border-white/[0.12] sm:h-80 sm:w-80" />

          <div
            onClick={(e) => {
              e.stopPropagation();
              setStage('rift');
            }}
            className="animate-summon-calibrate relative flex h-40 w-40 items-center justify-center sm:h-52 sm:w-52"
          >
            <AstralEmblem className="h-full w-full text-[#ECEEF2]" />
          </div>

          <div className="pointer-events-none mt-8 space-y-1 text-center">
            <p className="text-[13px] font-medium text-[#0184FF]">
              Stage 1 · Kalibrasi Segel
            </p>
            <h2 className="font-display text-[24px] font-bold text-[#ECEEF2] sm:text-[28px]">
              Menyelaraskan Segel Astral...
            </h2>
          </div>
        </div>
      )}

      {/* STAGE 2: RARITY RIFT REVEAL */}
      {stage === 'rift' && (
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4">
          <div className="animate-shard-top pointer-events-none flex h-24 w-48 items-end justify-center overflow-hidden sm:h-28 sm:w-56">
            <AstralEmblem className="h-48 w-48 shrink-0 translate-y-1/2 text-[#ECEEF2]/80 sm:h-56 sm:w-56" />
          </div>
          <div className="animate-shard-bottom pointer-events-none flex h-24 w-48 items-start justify-center overflow-hidden sm:h-28 sm:w-56">
            <AstralEmblem className="h-48 w-48 shrink-0 -translate-y-1/2 text-[#ECEEF2]/80 sm:h-56 sm:w-56" />
          </div>

          <div
            className="animate-summon-rift pointer-events-none absolute inset-x-[-10%] top-1/2 h-1.5 -translate-y-1/2"
            style={{
              backgroundColor: riftStyle.color,
              boxShadow: `0 0 28px ${riftStyle.color}, 0 0 64px ${riftStyle.secondary}`,
            }}
          />

          {highestRarity === 'S' && (
            <div
              className="pointer-events-none absolute inset-x-[-10%] top-1/2 h-[2px] -translate-y-1/2 rotate-6 opacity-80"
              style={{
                backgroundColor: '#ECEEF2',
                boxShadow: `0 0 24px ${riftStyle.color}`,
              }}
            />
          )}

          <div className="pointer-events-none relative z-20 mt-10 text-center">
            <span
              className="inline-block rounded-[4px] px-3.5 py-1 font-display text-[14px] font-bold"
              style={{
                backgroundColor: '#14171D',
                color: riftStyle.color,
              }}
            >
              {riftStyle.badge}
            </span>
            <p className="mt-2 text-[13px] text-[#8E96A4]">
              {highestRarity === 'S'
                ? 'Sinyal S-Rank terdeteksi'
                : highestRarity === 'A'
                  ? 'Resonansi tingkat tinggi terdeteksi'
                  : 'Resonansi standar terdeteksi'}
            </p>
          </div>
        </div>
      )}

      {/* STAGE 3: 3D CARD FLIP GRID */}
      {stage === 'cards' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl shrink-0 items-center justify-between gap-2 pb-3">
            <p className="pointer-events-none text-[13px] font-medium tabular-nums text-[#8E96A4]">
              {allCardsRevealed
                ? 'Seluruh Resonansi Terbuka'
                : `Membuka Kartu (${flippedIndices.size}/${results.length}) · Ketuk area luar untuk Skip`}
            </p>
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              {!allCardsRevealed && (
                <button
                  type="button"
                  onClick={handleRevealAll}
                  className="cursor-pointer rounded-[4px] bg-[#0184FF]/20 px-3 py-1.5 text-[13px] font-semibold text-[#ECEEF2] transition hover:bg-[#0184FF] hover:text-white active:scale-[0.97]"
                >
                  Buka Semua
                </button>
              )}
              {allCardsRevealed && (
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setStage('summary');
                  }}
                  className="cursor-pointer rounded-[4px] bg-[#ECEEF2] px-4 py-1.5 font-display text-[13px] font-bold text-[#111317] transition hover:opacity-90 active:scale-[0.97]"
                >
                  Lihat Ringkasan →
                </button>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div
              className={`mx-auto grid max-w-4xl gap-3 py-2 ${
                results.length === 1
                  ? 'max-w-[230px] grid-cols-1'
                  : 'grid-cols-2 sm:grid-cols-5'
              }`}
            >
              {results.map((item, idx) => {
                const isFlipped = flippedIndices.has(idx);
                const isS = item.rarity === 'S';
                const char = item.character;
                const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
                const ringClass = isS
                  ? 'ring-1 ring-[#C8A97E]'
                  : item.rarity === 'A'
                    ? 'ring-1 ring-[#0184FF]/70'
                    : '';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isFlipped) {
                        revealCardAtIndex(idx);
                      } else if (isS && char) {
                        playCardSelect();
                        setActiveSpotlight(item);
                      }
                    }}
                    className="perspective-card aspect-[3/4] w-full cursor-pointer text-left focus:outline-none active:scale-[0.97]"
                  >
                    <div
                      className={`preserve-3d relative h-full w-full transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                        isFlipped ? '' : 'rotate-y-180'
                      }`}
                    >
                      {/* FRONT FACE */}
                      <div
                        className={`backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[4px] bg-[#181B21] p-2 ${ringClass}`}
                      >
                        {isS && char && visuals ? (
                          <>
                            <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#111317]">
                              <CharacterArt
                                src={visuals.portrait}
                                fallbackSrc={visuals.fallbackPortrait}
                                alt={char.name}
                                name={char.name}
                                ambientColor={char.ambientColor}
                              />
                              <span className="absolute left-1 top-1 rounded-[3px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
                                S-Rank
                              </span>
                              <span
                                className={`absolute right-1 top-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                  item.isNew
                                    ? 'bg-[#6BA384] text-[#111317]'
                                    : 'bg-[#0184FF] text-white'
                                }`}
                              >
                                {item.isNew ? 'Baru' : '+320'}
                              </span>
                            </div>
                            <div className="pt-1.5 text-center">
                              <p className="truncate font-display text-[13px] font-bold text-[#ECEEF2]">
                                {char.name}
                              </p>
                              <p className="truncate text-[11px] font-medium text-[#C8A97E]">
                                {item.pityTriggered
                                  ? 'Hard Pity 90'
                                  : item.wasGuaranteed
                                    ? 'Rate On'
                                    : item.isRateOff
                                      ? 'Rate Off'
                                      : 'Featured'}
                              </p>
                            </div>
                          </>
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center">
                            <AstralEmblem
                              className={`h-9 w-9 ${
                                item.rarity === 'A' ? 'text-[#0184FF]' : 'text-[#8E96A4]/60'
                              }`}
                            />
                            <span
                              className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${
                                item.rarity === 'A'
                                  ? 'bg-[#0184FF]/20 text-[#0184FF]'
                                  : 'bg-[#22262F] text-[#8E96A4]'
                              }`}
                            >
                              {item.rarity}-Rank
                            </span>
                            <p className="font-display text-[13px] font-bold text-[#ECEEF2]">
                              {item.itemName}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* BACK FACE */}
                      <div
                        className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[4px] bg-[#14171D] p-3 ${ringClass}`}
                      >
                        <AstralEmblem
                          className={`h-12 w-12 ${
                            isS
                              ? 'text-[#C8A97E]'
                              : item.rarity === 'A'
                                ? 'text-[#0184FF]'
                                : 'text-[#8E96A4]'
                          }`}
                        />
                        <span className="text-[11px] font-semibold text-[#8E96A4]">
                          {item.rarity}-Rank Signal
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* S-RANK SPOTLIGHT REVEAL OVERLAY */}
      {activeSpotlight && activeSpotlight.character && (() => {
        const char = activeSpotlight.character;
        const visuals = resolveCharacterVisuals(char, equippedSkins);
        const el = ELEMENTS[char.element] || ELEMENTS.ARC;
        return (
          <div
            onClick={() => {
              playCardSelect();
              setActiveSpotlight(null);
            }}
            className="animate-spotlight-slam fixed inset-0 z-50 flex cursor-pointer flex-col justify-between overflow-hidden bg-[#0E1015]"
          >
            <div className="pointer-events-none absolute inset-0">
              <CharacterArt
                src={visuals.ultimateArt}
                fallbackSrc={visuals.fallbackUltimateArt}
                alt={char.name}
                name={char.name}
                ambientColor={char.ambientColor}
                className="animate-astral-breathe h-full w-full object-cover object-center opacity-75"
              />
              <div className="absolute inset-0 bg-[#0E1015]/45" />
            </div>

            <div className="relative z-10 flex items-center justify-between bg-[#0E1015]/75 px-5 py-3.5 backdrop-blur-xs">
              <div className="flex items-center gap-2">
                <span className="rounded-[4px] bg-[#C8A97E] px-2.5 py-0.5 text-[12px] font-bold text-[#111317]">
                  S-Rank Spotlight
                </span>
                <span
                  className={`rounded-[4px] px-2 py-0.5 text-[12px] font-semibold ${el.badgeClass}`}
                >
                  {el.label}
                </span>
              </div>
              <span className="text-[13px] text-[#ECEEF2]/80">
                Ketuk layar untuk lanjut
              </span>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 mt-auto cursor-default bg-[#0E1015]/90 px-5 py-5 backdrop-blur-xs sm:px-10 sm:py-7"
            >
              <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-end gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[4px] bg-[#181B21] ring-1 ring-[#C8A97E] sm:h-28 sm:w-28">
                    <CharacterArt
                      src={visuals.portrait}
                      fallbackSrc={visuals.fallbackPortrait}
                      alt={char.name}
                      name={char.name}
                      ambientColor={char.ambientColor}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-[4px] px-2.5 py-0.5 text-[12px] font-bold tabular-nums ${
                          activeSpotlight.isNew
                            ? 'bg-[#6BA384] text-[#111317]'
                            : 'bg-[#0184FF] text-white'
                        }`}
                      >
                        {activeSpotlight.isNew
                          ? 'Operatif Baru'
                          : 'Duplikat · +320 Astral Shard'}
                      </span>
                      <span className="rounded-[4px] bg-[#C8A97E]/15 px-2.5 py-0.5 text-[12px] font-semibold text-[#C8A97E]">
                        {activeSpotlight.pityTriggered
                          ? 'Hard Pity 90'
                          : activeSpotlight.wasGuaranteed
                            ? 'Rate On Guaranteed'
                            : activeSpotlight.isRateOff
                              ? 'Rate Off → Rate On'
                              : 'Featured S-Rank'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-[28px] font-bold leading-tight text-[#ECEEF2] sm:text-[36px]">
                      {char.name}
                    </h2>
                    <p className="font-display text-[16px] font-semibold text-[#C8A97E]">
                      {char.title}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="rounded-[4px] bg-[#181B21] px-3.5 py-2 text-right">
                    <span className="block text-[11px] text-[#8E96A4]">
                      Ultimate Signature
                    </span>
                    <span className="font-display text-[14px] font-bold text-[#ECEEF2]">
                      {char.ultimate?.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setActiveSpotlight(null);
                    }}
                    className="cursor-pointer rounded-[4px] bg-[#ECEEF2] px-4 py-2.5 font-display text-[14px] font-bold text-[#111317] transition hover:opacity-90 active:scale-[0.97]"
                  >
                    Lanjut →
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* FINAL SUMMARY SCREEN (click outside panel closes) */}
      {stage === 'summary' && (
        <div
          onClick={() => {
            playCardSelect();
            onClose?.();
          }}
          className="animate-modal-enter flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-4xl cursor-default flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-6">
              <div>
                <p className="text-[13px] font-medium text-[var(--accent-gold)]">
                  Ringkasan Resonansi · {pullResults.banner?.shortTitle}
                </p>
                <h2 className="font-display text-[20px] font-bold sm:text-[24px]">
                  {results.length}x Resonance Pull Selesai
                </h2>
              </div>
              <span className="text-[12px] text-[var(--text-secondary)]">
                Ketuk luar panel untuk menutup
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {pullResults.totalDuplicateShards > 0 && (
                <div className="mb-3 rounded-[2px] bg-[var(--bg-elevated)] px-3.5 py-2 text-[13px] tabular-nums">
                  Karakter S-Rank duplikat dikonversi menjadi{' '}
                  <strong className="text-[var(--accent-gold)]">
                    +{pullResults.totalDuplicateShards} Astral Shard
                  </strong>
                  .
                </div>
              )}

              <div
                className={`grid gap-2.5 ${
                  results.length === 1
                    ? 'mx-auto max-w-xs grid-cols-1'
                    : 'grid-cols-2 sm:grid-cols-5'
                }`}
              >
              {results.map((item, idx) => {
                const isS = item.rarity === 'S';
                const char = item.character;
                const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
                return (
                  <div
                    key={item.id}
                    style={{ '--stagger-i': idx }}
                    className={`animate-stagger-item rounded-[4px] p-2.5 text-center ${
                      isS
                        ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                        : item.rarity === 'A'
                          ? 'bg-[var(--bg-canvas)] ring-1 ring-[var(--accent-astral)]/40'
                          : 'bg-[var(--bg-canvas)]'
                    }`}
                  >
                    {isS && char && visuals ? (
                      <>
                        <div className="relative aspect-square overflow-hidden rounded-[3px]">
                          <CharacterArt
                            src={visuals.portrait}
                            fallbackSrc={visuals.fallbackPortrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span className="absolute left-1 top-1 rounded-[3px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
                            S-Rank
                          </span>
                          <span
                            className={`absolute right-1 top-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              item.isNew
                                ? 'bg-[#6BA384] text-[#111317]'
                                : 'bg-[#0184FF] text-white'
                            }`}
                          >
                            {item.isNew ? 'Baru' : '+320'}
                          </span>
                        </div>
                        <div className="mt-2">
                          <p className="truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                            {char.name}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-[var(--accent-gold)]">
                            {item.pityTriggered
                              ? 'Hard Pity 90'
                              : item.wasGuaranteed
                                ? 'Rate On Guaranteed'
                                : item.isRateOff
                                  ? 'Rate Off → Rate On'
                                  : 'Featured S-Rank'}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="flex min-h-[120px] flex-col items-center justify-center gap-1.5 py-2">
                        <Sparkles
                          className={`h-6 w-6 ${
                            item.rarity === 'A'
                              ? 'text-[var(--accent-astral)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        />
                        <span
                          className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${
                            item.rarity === 'A'
                              ? 'bg-[#0184FF]/15 text-[#0184FF]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {item.rarity}-Rank
                        </span>
                        <p className="font-display text-[13px] font-bold text-[var(--text-primary)]">
                          {item.itemName}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5 sm:px-6">
              <span className="text-[12px] text-[var(--text-secondary)]">
                Klik di luar panel untuk kembali ke Banner Summon
              </span>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  onClose?.();
                }}
                className="cursor-pointer rounded-[2px] bg-[var(--cta-bg)] px-6 py-2 font-display text-[14px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
