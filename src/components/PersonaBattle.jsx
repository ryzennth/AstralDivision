import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  Crosshair,
  HeartPulse,
  HelpCircle,
  Layers,
  RotateCcw,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  advanceToNextPlayerRound,
  createRushBreakState,
  playRushCard,
  resolveEnemyStep,
  startEnemyRushTurn,
} from '../engine/personaBattleEngine.js';
import { DUEL_REWARD_AI_SHARDS } from '../engine/gachaEngine.js';
import { recordPlayerMatchResult } from '../lib/supabase.js';
import {
  isSoundMuted,
  playSfx,
  subscribeSoundMuted,
  toggleSoundMuted,
} from '../lib/sfx.js';
import { triggerHeavyHaptic } from '../utils/haptics.js';
import { playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';
import UltimateCutIn from './UltimateCutIn.jsx';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CARD_VISUAL_META = {
  attack: {
    icon: Swords,
    badgeBg: 'bg-[#C76D6D]/15 text-[#C76D6D] border-[#C76D6D]/40',
    accentBorder: 'border-[#C76D6D]/45',
    tagText: 'ATTACK',
  },
  shield: {
    icon: Shield,
    badgeBg: 'bg-[#5B8FB9]/15 text-[#5B8FB9] border-[#5B8FB9]/40',
    accentBorder: 'border-[#5B8FB9]/45',
    tagText: 'SHIELD',
  },
  heal: {
    icon: HeartPulse,
    badgeBg: 'bg-[#6BA384]/15 text-[#6BA384] border-[#6BA384]/40',
    accentBorder: 'border-[#6BA384]/45',
    tagText: 'HEAL',
  },
  utility: {
    icon: Layers,
    badgeBg: 'bg-[#0184FF]/15 text-[#0184FF] border-[#0184FF]/40',
    accentBorder: 'border-[#0184FF]/45',
    tagText: 'RUSH',
  },
  ultimate: {
    icon: Sparkles,
    badgeBg: 'bg-[#C8A97E] text-[#111317] border-[#C8A97E]',
    accentBorder: 'border-[#C8A97E]',
    tagText: 'ULT 0 AP',
  },
};

export default function PersonaBattle({
  playerCharIds = [],
  aiDifficulty = 'normal',
  playerProfile = null,
  onOpenGuide,
  onMatchRecorded,
  onBackToMenu,
}) {
  const [battle, setBattle] = useState(() =>
    createRushBreakState(
      playerCharIds,
      aiDifficulty,
      playerProfile?.equippedSkins || {}
    )
  );
  const [selectedCardUid, setSelectedCardUid] = useState(null);
  const [activeEnemyUid, setActiveEnemyUid] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [bannerFlash, setBannerFlash] = useState('');
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const runTokenRef = useRef(0);
  const recordedMatchRef = useRef(false);
  const battleRef = useRef(battle);
  battleRef.current = battle;

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
    };
  }, []);

  const isPlayerTurn = battle.phase === 'ACTIVE' && battle.activeSide === 'player';
  const selectedCard = battle.hand.find((c) => c.uid === selectedCardUid) || null;
  const needsEnemyTarget = Boolean(
    isPlayerTurn && selectedCard && selectedCard.targetRule === 'enemy'
  );
  const instantReadyToConfirm = Boolean(
    isPlayerTurn && selectedCard && selectedCard.targetRule === 'instant'
  );

  // Catat skor & reward saat menang/kalah
  useEffect(() => {
    if (battle.phase !== 'FINISHED' || recordedMatchRef.current || !playerProfile?.id) {
      return;
    }
    recordedMatchRef.current = true;
    const didWin = battle.winner === 'player';
    recordPlayerMatchResult(playerProfile.id, {
      didWin,
      isDraw: battle.winner === 'draw',
      mode: 'solo',
      aiDifficulty: battle.aiDifficulty,
      usedOgChar: true,
      ultimatesUsed: 0,
      opponentName: `Rush Break (${battle.aiDifficulty})`,
      rounds: battle.round,
      playerTeamIds: battle.playerUnits.map((u) => u.id),
    }).then((updated) => {
      if (updated) onMatchRecorded?.(updated);
    });
  }, [
    battle.phase,
    battle.winner,
    battle.aiDifficulty,
    battle.round,
    battle.playerUnits,
    playerProfile?.id,
    onMatchRecorded,
  ]);

  const spawnPopups = (events = []) => {
    if (!events.length) return;
    const grouped = {};
    events.forEach((ev, idx) => {
      if (!ev.uid) return;
      if (!grouped[ev.uid]) grouped[ev.uid] = [];
      grouped[ev.uid].push({ id: `${Date.now()}-${idx}`, ...ev });
    });
    setPopupsByUnit(grouped);
    window.setTimeout(() => setPopupsByUnit({}), 980);
  };

  const triggerBanner = (text) => {
    setBannerFlash(text);
    window.setTimeout(() => {
      setBannerFlash((curr) => (curr === text ? '' : curr));
    }, 1550);
  };

  const executeCardPlay = async (card, targetEnemyUid = null) => {
    if (!card || !isPlayerTurn || isBusy) return;
    if (!card.isUltimate && battleRef.current.playerAp < card.cost) {
      triggerBanner(`Butuh ${card.cost} AP!`);
      playSfx('tab_switch');
      return;
    }

    setSelectedCardUid(null);

    if (card.isUltimate) {
      const caster = battleRef.current.playerUnits.find(
        (u) => u.uid === card.ownerUid
      );
      if (caster) {
        setIsBusy(true);
        const token = ++runTokenRef.current;
        setUltimateCutIn({
          character: caster,
          actorLabel: 'RUSH BREAK ULTIMATE',
          key: `rb-ult-${Date.now()}`,
        });
        playSfx('ultimate_cutin');
        triggerHeavyHaptic();
        await sleep(2200);
        if (runTokenRef.current !== token) return;
        setUltimateCutIn(null);
      }
    }

    const res = playRushCard(battleRef.current, card.uid, targetEnemyUid);
    if (!res.ok) {
      setIsBusy(false);
      triggerBanner(res.error || 'Kartu gagal dimainkan.');
      return;
    }

    playSfx(res.sfx || 'card_drop');
    if (res.triggeredBreak) {
      triggerBanner('BREAK!! STUN 1 GILIRAN · RUSH +1 AP & +1 KARTU!');
      triggerHeavyHaptic();
    }
    spawnPopups(res.events);
    setBattle(res.state);
    setIsBusy(false);
  };

  const handleCardClick = (card) => {
    if (!isPlayerTurn || isBusy) return;
    const affordable = card.isUltimate || battle.playerAp >= card.cost;
    if (!affordable) {
      triggerBanner(`AP kurang! Butuh ${card.cost} AP.`);
      playSfx('tab_switch');
      return;
    }

    // Jika kartu sama ditekan lagi: untuk kartu instant langsung aktif, untuk enemy-target batalkan pilih
    if (selectedCardUid === card.uid) {
      if (card.targetRule === 'instant') {
        executeCardPlay(card, null);
      } else {
        playSfx('tab_switch');
        setSelectedCardUid(null);
      }
      return;
    }

    playSfx('card_pick');
    setSelectedCardUid(card.uid);
  };

  const handleEnemyClick = (enemy) => {
    if (!enemy?.alive || !isPlayerTurn || isBusy) return;
    if (!selectedCard || selectedCard.targetRule !== 'enemy') {
      triggerBanner('Pilih kartu serangan dari tangan terlebih dahulu.');
      playSfx('tab_switch');
      return;
    }
    executeCardPlay(selectedCard, enemy.uid);
  };

  const handleEndTurn = async () => {
    if (!isPlayerTurn || isBusy) return;
    playSfx('tab_switch');
    setSelectedCardUid(null);
    setIsBusy(true);

    const token = ++runTokenRef.current;
    let working = startEnemyRushTurn(battleRef.current);
    setBattle(working);

    const enemyOrder = working.enemyUnits.filter((u) => u.alive).map((u) => u.uid);

    for (const enemyUid of enemyOrder) {
      if (runTokenRef.current !== token) return;
      if (working.phase === 'FINISHED') break;

      setActiveEnemyUid(enemyUid);
      await sleep(420);
      if (runTokenRef.current !== token) return;

      const stepRes = resolveEnemyStep(working, enemyUid);
      working = stepRes.state;
      playSfx(stepRes.sfx || 'attack_slash');
      spawnPopups(stepRes.events);
      setBattle(working);

      await sleep(stepRes.skipped ? 320 : 460);
    }

    if (runTokenRef.current !== token) return;
    setActiveEnemyUid(null);

    if (working.phase !== 'FINISHED') {
      working = advanceToNextPlayerRound(working);
      playSfx('card_pick');
      setBattle(working);
    }
    setIsBusy(false);
  };

  const handleRestart = () => {
    runTokenRef.current += 1;
    recordedMatchRef.current = false;
    setUltimateCutIn(null);
    setSelectedCardUid(null);
    setActiveEnemyUid(null);
    setIsBusy(false);
    setPopupsByUnit({});
    setBannerFlash('');
    setBattle(
      createRushBreakState(
        playerCharIds,
        aiDifficulty,
        playerProfile?.equippedSkins || {}
      )
    );
  };

  const renderPopupStack = (popups) => {
    if (!popups || popups.length === 0) return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 -top-6 z-30 flex flex-col items-center gap-0.5">
        {popups.map((p) => (
          <span
            key={p.id}
            className={`animate-float-up rounded-[2px] px-2 py-0.5 font-display text-[10.5px] font-bold shadow-md ${
              p.type === 'weak'
                ? 'bg-[#C8A97E] text-[#111317]'
                : p.type === 'heal' || p.type === 'buff'
                  ? 'bg-[#6BA384] text-[#111317]'
                  : 'bg-[#C76D6D] text-white'
            }`}
          >
            {p.label}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="safe-area-shell relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none">
      {/* Atmosferik Spotlight + SVG Tactical Circle / Horizon (Light & Dark Theme Aware) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 52% at 50% 35%, color-mix(in srgb, var(--accent-astral) 14%, transparent) 0%, transparent 66%)',
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--text-primary)] opacity-[0.06]"
      >
        <circle cx="600" cy="270" r="220" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle
          cx="600"
          cy="270"
          r="330"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="6 8"
        />
        <line x1="80" y1="395" x2="1120" y2="395" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* ================================================================
          1. TOP BAR TIPIS (h-10 / compact h-8 di mobile landscape)
         ================================================================ */}
      <header className="relative z-20 flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 backdrop-blur-sm sm:px-4 [@media(max-height:480px)]:h-8 [@media(max-height:480px)]:px-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-display text-[12px] font-bold tracking-wide text-[var(--text-primary)] sm:text-[13px]">
            Rush Break
          </span>
          <span className="rounded-[2px] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--text-primary)]">
            R{battle.round}
          </span>
          <span
            className={`rounded-[2px] px-2 py-0.5 text-[10px] font-bold ${
              isPlayerTurn
                ? 'bg-[#0184FF] text-white'
                : 'bg-[#C76D6D] text-white'
            }`}
          >
            {isPlayerTurn ? 'Giliran Kamu' : 'Giliran Musuh'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* AP Meter + Pips */}
          <div className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[var(--text-primary)] [@media(max-height:480px)]:py-0">
            <Zap className="h-3 w-3 text-[#C8A97E]" />
            <span>
              {battle.playerAp}/{battle.roundMaxAp} AP
            </span>
            <span className="hidden items-center gap-0.5 sm:inline-flex">
              {Array.from({ length: Math.max(battle.roundMaxAp, battle.playerAp) }).map(
                (_, i) => (
                  <span
                    key={`ap-${i}`}
                    className={`h-2 w-1.5 rounded-[1px] ${
                      i < battle.playerAp ? 'bg-[#0184FF]' : 'bg-[var(--border-subtle)]'
                    }`}
                  />
                )
              )}
            </span>
          </div>

          <span className="hidden rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-[var(--text-secondary)] sm:inline">
            Deck {battle.drawPile.length}
          </span>

          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                onOpenGuide();
              }}
              aria-label="Codex"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:w-6"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              setIsLogOpen((p) => !p);
            }}
            aria-label="Battle Log"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2 text-[10.5px] font-semibold tabular-nums text-[var(--text-primary)] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:px-1.5"
          >
            <ScrollText className="h-3 w-3 text-[#5B8FB9]" />
            <span>{battle.logs.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            aria-label="Toggle Sound"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:w-6"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#C76D6D]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Keluar"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2 text-[10.5px] font-semibold text-[#C76D6D] transition hover:opacity-85 [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:px-1.5"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* ================================================================
          2. ARENA TENGAH: BARIS 4 MUSUH + BREAK PIPS + RUSH FLASH
         ================================================================ */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2.5 pt-2 pb-1 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:pt-1">
        {/* Flash / Target Prompt */}
        <div className="pointer-events-none absolute inset-x-0 top-1.5 z-30 flex justify-center">
          {bannerFlash ? (
            <div className="rounded-[2px] bg-[#C8A97E] px-3 py-0.5 font-display text-[11.5px] font-bold text-[#111317] shadow-md">
              {bannerFlash}
            </div>
          ) : needsEnemyTarget ? (
            <div className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#C76D6D] px-3 py-0.5 font-display text-[11px] font-bold text-white shadow-sm">
              <Crosshair className="h-3 w-3" />
              <span>Tap musuh untuk melancarkan {selectedCard?.name}</span>
            </div>
          ) : null}
        </div>

        {/* Enemy Row */}
        <div className="flex w-full max-w-4xl items-end justify-center gap-2 sm:gap-4 md:gap-5 [@media(max-height:480px)]:gap-2">
          {battle.enemyUnits.map((enemy) => {
            const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
            const isEnemyActing = activeEnemyUid === enemy.uid && enemy.alive;
            const targetable = needsEnemyTarget && enemy.alive;
            const popups = popupsByUnit[enemy.uid] || [];

            return (
              <button
                key={enemy.uid}
                type="button"
                disabled={!enemy.alive}
                onClick={() => handleEnemyClick(enemy)}
                className={`group relative flex w-[22vw] max-w-[146px] flex-col items-stretch rounded-[2px] border p-1.5 text-left transition-all duration-150 sm:max-w-[170px] sm:p-2 md:max-w-[188px] [@media(max-height:480px)]:w-[18.5vw] [@media(max-height:480px)]:max-w-[122px] [@media(max-height:480px)]:p-1 ${
                  !enemy.alive
                    ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 opacity-35 grayscale'
                    : targetable
                      ? 'cursor-pointer -translate-y-1 border-[#C76D6D] bg-[var(--bg-surface)] ring-2 ring-[#C76D6D]/75'
                      : isEnemyActing
                        ? '-translate-y-1 border-[#C8A97E] bg-[var(--bg-surface)] ring-1 ring-[#C8A97E]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/95'
                }`}
              >
                {renderPopupStack(popups)}

                {/* Break Meter Bar Prominent Above Portrait */}
                <div className="mb-1 flex items-center justify-between gap-1 [@media(max-height:480px)]:mb-0.5">
                  {enemy.isBroken && enemy.alive ? (
                    <span className="inline-flex w-full items-center justify-center rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#111317] [@media(max-height:480px)]:text-[9px]">
                      BREAK! +40%
                    </span>
                  ) : (
                    <>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: enemy.maxBreakPips }).map((_, idx) => (
                          <span
                            key={`brk-${enemy.uid}-${idx}`}
                            className={`inline-flex h-2.5 w-2 items-center justify-center rounded-[1px] border sm:h-3 sm:w-2.5 [@media(max-height:480px)]:h-2 [@media(max-height:480px)]:w-1.5 ${
                              idx < enemy.breakPips
                                ? 'border-white/75 bg-[#ECEEF2]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-45'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-0.5 font-display text-[11px] font-bold tabular-nums text-[var(--text-primary)] [@media(max-height:480px)]:text-[10px]">
                        <Shield className="h-3 w-3 text-[#ECEEF2]" />
                        {enemy.breakPips}
                      </span>
                    </>
                  )}
                </div>

                {/* Enemy Portrait */}
                <div className="relative h-[18dvh] min-h-[70px] max-h-[154px] w-full overflow-hidden rounded-[2px] bg-[var(--bg-canvas)] [@media(max-height:480px)]:h-[70px] [@media(max-height:480px)]:min-h-[64px]">
                  <CharacterArt
                    src={enemy.portrait}
                    fallbackSrc={enemy.fallbackPortrait}
                    alt={enemy.name}
                    name={enemy.name}
                    ambientColor={enemy.ambientColor}
                    className="h-full w-full object-cover object-top"
                  />

                  {enemy.stunned && enemy.alive && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                      <span className="-rotate-6 rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#111317]">
                        STUNNED
                      </span>
                    </div>
                  )}

                  {targetable && (
                    <span className="pointer-events-none absolute left-1/2 top-1 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-[2px] bg-[#C76D6D] px-1.5 py-0.5 text-[8.5px] font-bold text-white">
                      <Crosshair className="h-2.5 w-2.5" />
                      SERANG
                    </span>
                  )}

                  {enemy.shield > 0 && enemy.alive && (
                    <span className="pointer-events-none absolute bottom-1 left-1 rounded-[2px] bg-[#181B21]/90 px-1 py-0.5 text-[8.5px] font-bold tabular-nums text-[#5B8FB9]">
                      +{enemy.shield} SHD
                    </span>
                  )}
                </div>

                {/* Enemy Name + HP Bar */}
                <div className="mt-1 space-y-0.5 [@media(max-height:480px)]:mt-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-display text-[11px] font-bold text-[var(--text-primary)] [@media(max-height:480px)]:text-[10px]">
                      {enemy.name.split(' ')[0]}
                    </span>
                    <span className="text-[9.5px] font-bold tabular-nums text-[#C76D6D] [@media(max-height:480px)]:text-[8.5px]">
                      {enemy.hp}
                    </span>
                  </div>
                  <div className="relative h-1.5 w-full overflow-hidden rounded-[1px] bg-[var(--bg-elevated)]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        hpPct > 50 ? 'bg-[#C76D6D]' : hpPct > 25 ? 'bg-[#C8A97E]' : 'bg-[#E05252]'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Instant Utility Card Confirm Pill (muncul tepat di atas kipas saat kartu non-target dipilih) */}
        {instantReadyToConfirm && selectedCard && (
          <div className="mt-2 flex items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 shadow-md [@media(max-height:480px)]:mt-1">
            <span className="text-[11.5px] font-semibold text-[var(--text-primary)]">
              Aktifkan <strong>{selectedCard.name}</strong>?
            </span>
            <button
              type="button"
              onClick={() => executeCardPlay(selectedCard, null)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[#0184FF] px-2.5 py-0.5 text-[11px] font-bold text-white"
            >
              <Check className="h-3 w-3" />
              Pakai
            </button>
            <button
              type="button"
              onClick={() => setSelectedCardUid(null)}
              className="cursor-pointer rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
            >
              Batal
            </button>
          </div>
        )}
      </main>

      {/* ================================================================
          3. BAWAH: TIM PEMAIN (KIRI) + KIPAS KARTU (TENGAH) + END TURN (KANAN)
         ================================================================ */}
      <footer className="relative z-20 flex shrink-0 items-end justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-2 py-1.5 backdrop-blur-sm sm:px-3.5 sm:py-2 [@media(max-height:480px)]:py-1">
        {/* Kiri: 4 Unit Tim Pemain Ringkas */}
        <div className="grid shrink-0 grid-cols-2 gap-1 sm:flex sm:items-end sm:gap-1.5 [@media(max-height:480px)]:flex [@media(max-height:480px)]:gap-1">
          {battle.playerUnits.map((ally) => {
            const hpPct = Math.max(0, Math.min(100, (ally.hp / ally.maxHp) * 100));
            const ultPct = Math.max(0, Math.min(100, ally.ultimateGauge || 0));
            const popups = popupsByUnit[ally.uid] || [];

            return (
              <div
                key={ally.uid}
                className={`relative w-[56px] overflow-visible rounded-[2px] border bg-[var(--bg-canvas)] p-1 transition sm:w-[74px] md:w-[86px] [@media(max-height:480px)]:w-[54px] [@media(max-height:480px)]:p-0.5 ${
                  !ally.alive
                    ? 'border-[var(--border-subtle)] opacity-35 grayscale'
                    : ultPct >= 100
                      ? 'border-[#C8A97E]'
                      : 'border-[var(--border-subtle)]'
                }`}
              >
                {renderPopupStack(popups)}

                <div className="relative h-8 w-full overflow-hidden rounded-[1px] bg-[var(--bg-elevated)] sm:h-11 md:h-12 [@media(max-height:480px)]:h-7">
                  <CharacterArt
                    src={ally.portrait}
                    fallbackSrc={ally.fallbackPortrait}
                    alt={ally.name}
                    name={ally.name}
                    ambientColor={ally.ambientColor}
                    className="h-full w-full object-cover object-top"
                  />
                  {ultPct >= 100 && ally.alive && (
                    <span className="pointer-events-none absolute right-0.5 top-0.5 rounded-[1px] bg-[#C8A97E] px-1 py-0 text-[7px] font-bold text-[#111317]">
                      ULT
                    </span>
                  )}
                  {ally.shield > 0 && ally.alive && (
                    <span className="pointer-events-none absolute bottom-0.5 left-0.5 rounded-[1px] bg-[#181B21]/90 px-1 py-0 text-[7.5px] font-bold tabular-nums text-[#5B8FB9]">
                      +{ally.shield}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-0.5">
                    <span className="truncate font-display text-[9px] font-bold text-[var(--text-primary)] sm:text-[10px] [@media(max-height:480px)]:text-[8.5px]">
                      {ally.name.split(' ')[0]}
                    </span>
                    <span className="text-[8.5px] font-bold tabular-nums text-[#6BA384] [@media(max-height:480px)]:hidden">
                      {ally.hp}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-[1px] bg-[var(--bg-elevated)]">
                    <div
                      className="h-full bg-[#6BA384] transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-0.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-[var(--bg-elevated)]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          ultPct >= 100 ? 'bg-[#C8A97E]' : 'bg-[#5B8FB9]'
                        }`}
                        style={{ width: `${ultPct}%` }}
                      />
                    </div>
                    <span className="text-[7.5px] font-bold tabular-nums text-[var(--text-secondary)]">
                      {ultPct}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tengah: Kipas Kartu Tangan (4–7 Kartu, Tap-Friendly) */}
        <div className="flex min-w-0 flex-1 items-end justify-center overflow-x-auto px-1 py-1 [@media(max-height:480px)]:py-0.5">
          <div className="flex items-end justify-center gap-1.5 sm:gap-2">
            {battle.hand.map((card, idx) => {
              const meta = CARD_VISUAL_META[card.category] || CARD_VISUAL_META.attack;
              const IconComp = meta.icon;
              const isSelected = selectedCardUid === card.uid;
              const affordable =
                isPlayerTurn && !isBusy && (card.isUltimate || battle.playerAp >= card.cost);
              const total = battle.hand.length;
              const mid = (total - 1) / 2;
              const offset = idx - mid;
              const rotateDeg = total > 1 ? offset * 2.2 : 0;
              const liftY = total > 1 ? Math.abs(offset) * 2.5 : 0;

              return (
                <button
                  key={card.uid}
                  type="button"
                  disabled={!affordable}
                  onMouseEnter={playMenuHover}
                  onClick={() => handleCardClick(card)}
                  style={{
                    transform: isSelected
                      ? 'translate3d(0, -10px, 0) scale(1.04)'
                      : `translate3d(0, ${liftY}px, 0) rotate(${rotateDeg}deg)`,
                  }}
                  className={`relative flex h-[96px] w-[84px] shrink-0 flex-col justify-between rounded-[2px] border p-1.5 text-left transition-all duration-150 sm:h-[112px] sm:w-[104px] sm:p-2 md:h-[120px] md:w-[114px] [@media(max-height:480px)]:h-[82px] [@media(max-height:480px)]:w-[78px] [@media(max-height:480px)]:p-1 ${
                    card.isUltimate
                      ? 'bg-[#C8A97E]/15 border-[#C8A97E]'
                      : 'bg-[var(--bg-canvas)] ' + meta.accentBorder
                  } ${
                    isSelected
                      ? 'z-30 ring-2 ring-[#0184FF]'
                      : affordable
                        ? 'cursor-pointer hover:z-20 hover:-translate-y-1.5'
                        : 'cursor-not-allowed opacity-45'
                  }`}
                >
                  {/* Header: Cost + Type Badge */}
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex h-4 min-w-[18px] items-center justify-center rounded-[2px] px-1 text-[9.5px] font-bold tabular-nums ${
                        card.isUltimate
                          ? 'bg-[#C8A97E] text-[#111317]'
                          : 'bg-[#0184FF] text-white'
                      }`}
                    >
                      {card.cost}
                    </span>
                    <span
                      className={`rounded-[2px] border px-1 py-0 text-[7.5px] font-bold leading-tight ${meta.badgeBg}`}
                    >
                      {meta.tagText}
                    </span>
                  </div>

                  {/* Card Icon + Title */}
                  <div className="my-0.5 flex items-center gap-1">
                    <IconComp
                      className={`h-3.5 w-3.5 shrink-0 [@media(max-height:480px)]:h-3 [@media(max-height:480px)]:w-3 ${
                        card.isUltimate ? 'text-[#C8A97E]' : 'text-[var(--text-primary)]'
                      }`}
                    />
                    <span className="truncate font-display text-[10.5px] font-bold leading-tight text-[var(--text-primary)] sm:text-[11.5px] [@media(max-height:480px)]:text-[9.5px]">
                      {card.name}
                    </span>
                  </div>

                  {/* Concise Effect Line */}
                  <p className="line-clamp-2 text-[8.5px] font-medium leading-tight text-[var(--text-secondary)] sm:text-[9.5px] [@media(max-height:480px)]:text-[8px]">
                    {card.shortEffect}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kanan: Tombol END TURN Tegas */}
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="hidden text-[10px] font-medium text-[var(--text-secondary)] md:inline">
            {isPlayerTurn ? 'Tap kartu → tap target' : 'Musuh beraksi...'}
          </span>
          <button
            type="button"
            disabled={!isPlayerTurn || isBusy}
            onClick={handleEndTurn}
            className="flex h-[54px] -skew-x-6 cursor-pointer flex-col items-center justify-center rounded-[2px] bg-[var(--cta-bg)] px-3.5 text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:h-[64px] sm:px-5 [@media(max-height:480px)]:h-[48px] [@media(max-height:480px)]:px-3"
          >
            <span className="skew-x-6 font-display text-[12px] font-bold tracking-wide sm:text-[13.5px] [@media(max-height:480px)]:text-[11px]">
              END TURN
            </span>
            <span className="skew-x-6 text-[9px] opacity-75">
              {isPlayerTurn ? `${battle.playerAp} AP tersisa` : 'Tunggu'}
            </span>
          </button>
        </div>
      </footer>

      {/* Ultimate Cut-In */}
      {ultimateCutIn && (
        <UltimateCutIn
          key={ultimateCutIn.key}
          character={ultimateCutIn.character}
          actorLabel={ultimateCutIn.actorLabel}
        />
      )}

      {/* Log Drawer */}
      {isLogOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex justify-end overflow-hidden bg-black/75 backdrop-blur-xs"
            onClick={() => setIsLogOpen(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="animate-drawer-in flex h-full w-full max-w-sm flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-[var(--text-primary)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <h3 className="font-display text-[17px] font-bold">
                  Log Rush Break
                </h3>
                <button
                  type="button"
                  onClick={() => setIsLogOpen(false)}
                  className="cursor-pointer rounded-[2px] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto text-[12px]">
                {battle.logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-2"
                  >
                    <span className="mr-1.5 text-[10px] tabular-nums text-[var(--text-secondary)]">
                      [R{entry.round}]
                    </span>
                    {entry.text}
                  </div>
                ))}
              </div>
            </aside>
          </div>,
          document.body
        )}

      {/* Result Modal */}
      {battle.phase === 'FINISHED' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/80 p-4 backdrop-blur-sm">
            <div className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-[var(--text-primary)] shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[2px] bg-[var(--bg-canvas)]">
                {battle.winner === 'player' ? (
                  <Trophy className="h-6 w-6 text-[#C8A97E]" />
                ) : (
                  <Skull className="h-6 w-6 text-[#C76D6D]" />
                )}
              </div>
              <h2 className="font-display text-[22px] font-bold">
                {battle.winner === 'player' ? 'Victory · Rush Break!' : 'Defeat · Party Wiped'}
              </h2>
              <p className="mt-1.5 text-[13px] tabular-nums text-[var(--text-secondary)]">
                Selesai pada Ronde {battle.round}.
                {battle.winner === 'player' && (
                  <span className="mt-1 block font-bold text-[#C8A97E]">
                    +{DUEL_REWARD_AI_SHARDS} Astral Shard
                  </span>
                )}
              </p>
              <div className="mt-5 flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-[#0184FF] px-4 py-2 font-display text-[13px] font-bold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-elevated)] px-4 py-2 font-display text-[13px] font-bold text-[var(--text-primary)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Main Menu
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
