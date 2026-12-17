import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Crosshair,
  Flame,
  HelpCircle,
  Repeat,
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
import { ELEMENTS } from '../data/characters.js';
import {
  canAllOutAttack,
  createPersonaBattleState,
  getBatonPassCandidates,
  getTurnOrderPreview,
  performAllOutAttack,
  performBatonPass,
  performPersonaAction,
  planPersonaAiAction,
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
import ClassBadge from './shared/ClassBadge.jsx';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function PersonaBattle({
  playerCharIds = [],
  aiDifficulty = 'normal',
  playerProfile = null,
  onOpenGuide,
  onMatchRecorded,
  onBackToMenu,
}) {
  const [battle, setBattle] = useState(() =>
    createPersonaBattleState(
      playerCharIds,
      aiDifficulty,
      playerProfile?.equippedSkins || {}
    )
  );
  const [selectedCommand, setSelectedCommand] = useState('SKILL'); // 'ATTACK' | 'SKILL' | 'ULTIMATE'
  const [batonMode, setBatonMode] = useState(false);
  const [selectedTargetUid, setSelectedTargetUid] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [allOutCutInUnits, setAllOutCutInUnits] = useState(null);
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

  const allUnits = [...battle.playerUnits, ...battle.enemyUnits];
  const activeActor = allUnits.find((u) => u.uid === battle.activeUid) || null;
  const isPlayerTurn =
    battle.phase === 'ACTIVE' && activeActor?.side === 'player' && activeActor?.alive;
  const turnOrder = getTurnOrderPreview(battle);
  const allOutReady = canAllOutAttack(battle) && !isBusy;
  const batonCandidates = getBatonPassCandidates(battle);
  const selectedTarget =
    battle.enemyUnits.find((u) => u.uid === selectedTargetUid && u.alive) || null;
  const selectedTargetWeakMatch =
    Boolean(selectedTarget) &&
    Boolean(activeActor) &&
    activeActor.side === 'player' &&
    activeActor.element === selectedTarget.weaknessElement &&
    !selectedTarget.guarding;

  // Default target ke musuh hidup pertama (prioritaskan target lemah terhadap elemen unit aktif)
  useEffect(() => {
    if (!isPlayerTurn) return;
    const aliveEnemies = battle.enemyUnits.filter((u) => u.alive);
    if (aliveEnemies.length === 0) {
      setSelectedTargetUid(null);
      return;
    }
    const currValid = aliveEnemies.find((u) => u.uid === selectedTargetUid);
    if (!currValid) {
      const weak = aliveEnemies.find(
        (u) => activeActor?.element === u.weaknessElement && !u.isDown
      );
      setSelectedTargetUid((weak || aliveEnemies[0]).uid);
    }
  }, [battle.activeUid, battle.enemyUnits, isPlayerTurn, activeActor?.element, selectedTargetUid]);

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
      opponentName: `Astral Break (${battle.aiDifficulty})`,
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
    window.setTimeout(() => setPopupsByUnit({}), 950);
  };

  const triggerBanner = (text) => {
    setBannerFlash(text);
    window.setTimeout(() => {
      setBannerFlash((curr) => (curr === text ? '' : curr));
    }, 1500);
  };

  // Jalankan giliran AI otomatis bila activeActor adalah enemy
  useEffect(() => {
    if (battle.phase !== 'ACTIVE' || !activeActor || activeActor.side !== 'ai' || isBusy) {
      return undefined;
    }

    const token = ++runTokenRef.current;
    let cancelled = false;

    (async () => {
      setIsBusy(true);
      await sleep(520);
      if (cancelled || runTokenRef.current !== token) return;

      const plan = planPersonaAiAction(battleRef.current);
      if (!plan) {
        setIsBusy(false);
        return;
      }

      if (plan.actionType === 'ULTIMATE') {
        const caster = [...battleRef.current.enemyUnits].find(
          (u) => u.uid === battleRef.current.activeUid
        );
        if (caster) {
          setUltimateCutIn({
            character: caster,
            actorLabel: 'ENEMY ULTIMATE',
            key: `pb-enemy-ult-${Date.now()}`,
          });
          playSfx('ultimate_cutin');
          triggerHeavyHaptic();
          await sleep(2200);
          if (cancelled || runTokenRef.current !== token) return;
          setUltimateCutIn(null);
        }
      }

      const res = performPersonaAction(battleRef.current, plan);
      if (res.ok) {
        playSfx(res.sfx || 'attack_slash');
        if (res.triggeredOneMore) triggerBanner('ENEMY 1 MORE!');
        spawnPopups(res.events);
        setBattle(res.state);
      }
      await sleep(420);
      if (!cancelled && runTokenRef.current === token) {
        setIsBusy(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [battle.activeUid, battle.phase, activeActor?.side, battle.oneMoreActive]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExecutePlayerCommand = async (cmdType, explicitTargetUid = null) => {
    if (!isPlayerTurn || isBusy) return;
    setBatonMode(false);

    if (cmdType === 'SKILL' && battle.playerAp < 1) {
      triggerBanner('AP tidak cukup! Gunakan Attack atau Guard (+1 AP)');
      playSfx('tab_switch');
      return;
    }

    if (cmdType === 'ULTIMATE') {
      if ((activeActor?.ultimateGauge || 0) < 100) return;
      setIsBusy(true);
      const token = ++runTokenRef.current;
      setUltimateCutIn({
        character: activeActor,
        actorLabel: 'ASTRAL BREAK ULTIMATE',
        key: `pb-ult-${Date.now()}`,
      });
      playSfx('ultimate_cutin');
      triggerHeavyHaptic();
      await sleep(2200);
      if (runTokenRef.current !== token) return;
      setUltimateCutIn(null);
      const res = performPersonaAction(battleRef.current, {
        actionType: 'ULTIMATE',
        targetUid: explicitTargetUid || selectedTargetUid,
      });
      if (res.ok) {
        spawnPopups(res.events);
        if (res.triggeredOneMore) triggerBanner('WEAK! 1 MORE!');
        setBattle(res.state);
      }
      setIsBusy(false);
      return;
    }

    const res = performPersonaAction(battleRef.current, {
      actionType: cmdType,
      targetUid: explicitTargetUid || selectedTargetUid,
    });
    if (!res.ok) {
      triggerBanner(res.error || 'Aksi tidak valid');
      return;
    }

    playSfx(res.sfx || 'attack_slash');
    if (res.triggeredOneMore) {
      triggerBanner('WEAK! DOWN! · 1 MORE!');
      triggerHeavyHaptic();
    }
    spawnPopups(res.events);
    setBattle(res.state);
  };

  const handleBatonPassClick = (recipientUid) => {
    if (!isPlayerTurn || isBusy || !battle.oneMoreActive) return;
    const res = performBatonPass(battle, recipientUid);
    if (!res.ok) {
      triggerBanner(res.error);
      return;
    }
    playSfx('card_pick');
    setBatonMode(false);
    spawnPopups(res.events);
    const shortName =
      battle.playerUnits.find((u) => u.uid === recipientUid)?.name.split(' ')[0] || 'Ally';
    triggerBanner(`BATON PASS → ${shortName}!`);
    setBattle(res.state);
  };

  const handleAllOutAttack = async () => {
    if (!allOutReady || isBusy) return;
    setIsBusy(true);
    setBatonMode(false);
    const token = ++runTokenRef.current;

    const aliveTeam = battle.playerUnits.filter((u) => u.alive);
    setAllOutCutInUnits(aliveTeam);
    playSfx('all_out_attack');
    triggerHeavyHaptic();

    await sleep(1650);
    if (runTokenRef.current !== token) return;
    setAllOutCutInUnits(null);

    const res = performAllOutAttack(battleRef.current);
    if (res.ok) {
      spawnPopups(res.events);
      setBattle(res.state);
    }
    setIsBusy(false);
  };

  const handleRestart = () => {
    runTokenRef.current += 1;
    recordedMatchRef.current = false;
    setUltimateCutIn(null);
    setAllOutCutInUnits(null);
    setBatonMode(false);
    setIsBusy(false);
    setPopupsByUnit({});
    setBattle(
      createPersonaBattleState(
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
            className={`animate-float-up rounded-[2px] px-2 py-0.5 font-display text-[11px] font-bold shadow-md ${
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

  const activeTurnOrderUnit = turnOrder[0] || null;
  const queuedTurnOrderUnits = turnOrder.slice(1, 7);

  return (
    <div className="safe-area-shell relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0E1015] text-[#ECEEF2] select-none">
      {/* Atmospheric Full-Bleed JRPG Stage Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 76% 54% at 50% 34%, rgba(56, 72, 98, 0.34) 0%, rgba(22, 26, 35, 0.22) 52%, rgba(11, 13, 18, 0.96) 100%)',
            'linear-gradient(180deg, rgba(14,16,21,0.45) 0%, rgba(20,24,33,0.12) 48%, rgba(27,32,43,0.48) 68%, rgba(11,13,18,0.95) 100%)',
          ].join(', '),
        }}
      />
      {/* Tactical Horizon Line & Floor Perspective */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[63%] border-t border-white/[0.07]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[12%] top-[59%] h-24 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(91, 143, 185, 0.14), transparent 72%)',
        }}
      />
      {isPlayerTurn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-56 w-80 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at 85% 85%, rgba(1, 132, 255, 0.11), transparent 65%)',
          }}
        />
      )}

      {/* ================================================================
          1. TOP BAR TIPIS & TURN ORDER TIMELINE (h-10 / compact h-8)
         ================================================================ */}
      <header className="relative z-20 flex h-10 shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#14171E]/90 px-2.5 backdrop-blur-sm sm:px-4 [@media(max-height:480px)]:h-8 [@media(max-height:480px)]:px-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-display text-[11px] font-bold tracking-wider text-[#ECEEF2] sm:text-[12px]">
              ASTRAL BREAK
            </span>
            <span className="rounded-[2px] bg-[#202531] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#C8A97E]">
              R{battle.round}
            </span>
          </div>

          <div className="h-4 w-px shrink-0 bg-white/[0.08]" />

          {/* Turn Order Timeline (Active Portrait + Upcoming Queue) */}
          <div className="flex min-w-0 items-center gap-1 overflow-hidden">
            {activeTurnOrderUnit && (
              <div
                title={`Giliran Aktif: ${activeTurnOrderUnit.name} (SPD ${activeTurnOrderUnit.speed})`}
                className="relative h-7 w-7 shrink-0 overflow-hidden rounded-[2px] border border-[#0184FF] bg-[#181B21] ring-1 ring-[#0184FF]/70 [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:w-6"
              >
                <CharacterArt
                  src={activeTurnOrderUnit.portrait}
                  fallbackSrc={activeTurnOrderUnit.fallbackPortrait}
                  alt={activeTurnOrderUnit.name}
                  name={activeTurnOrderUnit.name}
                  className="h-full w-full object-cover object-top"
                />
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0184FF]" />
              </div>
            )}

            {queuedTurnOrderUnits.map((u, idx) => (
              <div
                key={`turn-${u.uid}-${idx}`}
                title={`#${idx + 2} ${u.name} (SPD ${u.speed})`}
                className={`relative h-5 w-5 shrink-0 overflow-hidden rounded-[2px] border bg-[#14171E] opacity-80 sm:h-6 sm:w-6 [@media(max-height:480px)]:h-5 [@media(max-height:480px)]:w-5 ${
                  u.side === 'player' ? 'border-[#5B8FB9]/60' : 'border-[#C76D6D]/60'
                }`}
              >
                <CharacterArt
                  src={u.portrait}
                  fallbackSrc={u.fallbackPortrait}
                  alt={u.name}
                  name={u.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right HUD: AP + Utility Icon Buttons */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/[0.08] bg-[#191D26] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#ECEEF2] [@media(max-height:480px)]:py-0">
            <Zap className="h-3 w-3 text-[#C8A97E]" />
            <span>
              {battle.playerAp}/{battle.maxAp} AP
            </span>
            <span className="hidden items-center gap-0.5 sm:inline-flex">
              {Array.from({ length: battle.maxAp }).map((_, i) => (
                <span
                  key={`ap-pip-${i}`}
                  className={`h-2 w-1.5 rounded-[1px] ${
                    i < battle.playerAp ? 'bg-[#0184FF]' : 'bg-white/15'
                  }`}
                />
              ))}
            </span>
          </div>

          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                onOpenGuide();
              }}
              aria-label="Codex"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[#191D26] text-[#9499A6] transition hover:text-[#ECEEF2] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:w-6"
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
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[#191D26] px-2 text-[10.5px] font-semibold tabular-nums text-[#ECEEF2] transition hover:bg-[#232834] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:px-1.5"
          >
            <ScrollText className="h-3 w-3 text-[#5B8FB9]" />
            <span>{battle.logs.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            aria-label="Toggle Sound"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[#191D26] text-[#9499A6] transition hover:text-[#ECEEF2] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:w-6"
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
            aria-label="Keluar Pertempuran"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[#191D26] px-2 text-[10.5px] font-semibold text-[#C76D6D] transition hover:bg-[#262025] [@media(max-height:480px)]:h-6 [@media(max-height:480px)]:px-1.5"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* ================================================================
          2. CENTER-UPPER ENEMY STAGE (FULL-BLEED ARENA CENTERPIECE)
         ================================================================ */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2.5 pt-2 pb-1 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:pt-1">
        {/* Non-blocking Stage Status & Event Flash */}
        <div className="pointer-events-none absolute inset-x-0 top-1.5 z-30 flex flex-col items-center gap-1">
          {bannerFlash ? (
            <div className="rounded-[2px] bg-[#C8A97E] px-3 py-0.5 font-display text-[11.5px] font-bold tracking-wide text-[#111317] shadow-md">
              {bannerFlash}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-[2px] bg-[#14171E]/80 px-2.5 py-0.5 text-[10px] font-medium text-[#9499A6]">
              <span>Tap musuh untuk membidik</span>
              <span className="text-white/20">·</span>
              <span className="tabular-nums text-[#C76D6D]">
                Enemy AP {battle.enemyAp}/{battle.maxAp}
              </span>
            </div>
          )}
        </div>

        {/* Enemy Lineup Row (4 units standing horizontally on stage) */}
        <div className="flex w-full max-w-4xl items-end justify-center gap-2 sm:gap-4 md:gap-6 [@media(max-height:480px)]:gap-2">
          {battle.enemyUnits.map((unit) => {
            const el = ELEMENTS[unit.element] || ELEMENTS.PUR;
            const weakEl = ELEMENTS[unit.weaknessElement] || ELEMENTS.ABY;
            const isSelected = selectedTargetUid === unit.uid && unit.alive;
            const isActing = battle.activeUid === unit.uid && unit.alive;
            const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
            const matchesWeakness =
              unit.alive &&
              activeActor &&
              activeActor.side === 'player' &&
              activeActor.element === unit.weaknessElement;
            const popups = popupsByUnit[unit.uid] || [];

            return (
              <button
                key={unit.uid}
                type="button"
                disabled={!unit.alive}
                onClick={() => {
                  if (!unit.alive || !isPlayerTurn || isBusy) return;
                  playSfx('tab_switch');
                  setSelectedTargetUid(unit.uid);
                }}
                className={`group relative flex w-[22vw] max-w-[146px] flex-col items-stretch text-left transition-transform duration-200 sm:max-w-[172px] md:max-w-[196px] [@media(max-height:480px)]:w-[18.5vw] [@media(max-height:480px)]:max-w-[122px] ${
                  !unit.alive
                    ? 'cursor-not-allowed opacity-35 grayscale'
                    : isSelected
                      ? 'cursor-pointer -translate-y-1.5 [@media(max-height:480px)]:-translate-y-1'
                      : isActing
                        ? 'cursor-pointer -translate-y-1'
                        : 'cursor-pointer hover:-translate-y-1'
                }`}
              >
                {renderPopupStack(popups)}

                {/* Enemy Overhead Plate: Name + Weakness + HP Bar */}
                <div className="mb-1 space-y-1 px-0.5 [@media(max-height:480px)]:mb-0.5 [@media(max-height:480px)]:space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <span
                        className={`shrink-0 rounded-[2px] border px-1 py-0 text-[8px] font-bold leading-tight ${el.badgeClass}`}
                      >
                        {unit.element}
                      </span>
                      <span className="truncate font-display text-[11px] font-bold text-[#ECEEF2] sm:text-[12px] [@media(max-height:480px)]:text-[10px]">
                        {unit.name.split(' ')[0]}
                      </span>
                    </div>
                    <span
                      title={`Kelemahan: ${weakEl.name}`}
                      className={`shrink-0 rounded-[2px] px-1 py-0 text-[8px] font-bold leading-tight ${
                        matchesWeakness
                          ? 'bg-[#C8A97E] text-[#111317]'
                          : 'bg-[#1D222D] text-[#9499A6]'
                      }`}
                    >
                      WK:{unit.weaknessElement}
                    </span>
                  </div>

                  {/* Enemy HP Bar */}
                  <div className="flex items-center gap-1.5">
                    <div className="relative h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#1A1E26]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          hpPct > 50
                            ? 'bg-[#C76D6D]'
                            : hpPct > 25
                              ? 'bg-[#C8A97E]'
                              : 'bg-[#E05252]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <span className="text-[9.5px] font-bold tabular-nums text-[#ECEEF2] [@media(max-height:480px)]:text-[8.5px]">
                      {unit.hp}
                    </span>
                  </div>
                </div>

                {/* Enemy Character Card Portrait */}
                <div
                  className={`relative h-[22dvh] min-h-[80px] max-h-[192px] w-full overflow-hidden rounded-[2px] border bg-[#161920] transition-colors [@media(max-height:480px)]:h-[82px] [@media(max-height:480px)]:min-h-[72px] ${
                    isSelected
                      ? 'border-[#C76D6D] ring-1 ring-[#C76D6D]'
                      : isActing
                        ? 'border-[#C8A97E] ring-1 ring-[#C8A97E]/75'
                        : 'border-white/[0.1] group-hover:border-white/30'
                  }`}
                >
                  <CharacterArt
                    src={unit.portrait}
                    fallbackSrc={unit.fallbackPortrait}
                    alt={unit.name}
                    name={unit.name}
                    ambientColor={unit.ambientColor}
                    className="h-full w-full object-cover object-top"
                  />

                  {/* Subtle Bottom Gradient for Label Legibility */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0E1015]/85 to-transparent" />

                  {/* Target Reticle Corner Brackets */}
                  {isSelected && (
                    <>
                      <span className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 border-l-2 border-t-2 border-[#C8A97E]" />
                      <span className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 border-r-2 border-t-2 border-[#C8A97E]" />
                      <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#C8A97E]" />
                      <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#C8A97E]" />
                      <span className="pointer-events-none absolute left-1/2 top-1.5 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-[2px] bg-[#C76D6D] px-1.5 py-0.5 text-[8.5px] font-bold tracking-wider text-white">
                        <Crosshair className="h-2.5 w-2.5" />
                        {matchesWeakness ? 'WEAK' : 'TARGET'}
                      </span>
                    </>
                  )}

                  {/* DOWN! Stamp */}
                  {unit.isDown && unit.alive && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                      <span className="-rotate-6 rounded-[2px] bg-[#C8A97E] px-2 py-0.5 font-display text-[11px] font-bold text-[#111317] sm:text-[12px]">
                        DOWN!
                      </span>
                    </div>
                  )}

                  {/* GUARD Badge */}
                  {unit.guarding && unit.alive && (
                    <span className="pointer-events-none absolute bottom-1 right-1 rounded-[2px] bg-[#6BA384] px-1.5 py-0.5 text-[8.5px] font-bold text-[#111317]">
                      GUARD
                    </span>
                  )}

                  {/* Shield Readout */}
                  {unit.shield > 0 && unit.alive && (
                    <span className="pointer-events-none absolute bottom-1 left-1 rounded-[2px] bg-[#181B21]/90 px-1 py-0.5 text-[8.5px] font-bold tabular-nums text-[#5B8FB9]">
                      +{unit.shield} SHD
                    </span>
                  )}
                </div>

                {/* Stage Ground Shadow */}
                <div
                  aria-hidden="true"
                  className="mx-auto mt-1 h-1.5 w-[78%] rounded-full bg-black/60 blur-[2px] [@media(max-height:480px)]:mt-0.5 [@media(max-height:480px)]:h-1"
                />
              </button>
            );
          })}
        </div>
      </main>

      {/* ================================================================
          3. BOTTOM STAGE HUD: PARTY STRIP (LEFT) + FLOATING COMMANDS (RIGHT)
         ================================================================ */}
      <footer className="relative z-20 flex shrink-0 items-end justify-between gap-2 px-2.5 pb-2 pt-1 sm:px-4 sm:pb-3 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:pb-1.5 [@media(max-height:480px)]:pt-0.5">
        {/* LEFT: Compact Player Party Strip */}
        <div className="flex min-w-0 flex-col gap-1">
          {batonMode && (
            <div className="flex items-center gap-2 self-start rounded-[2px] bg-[#6BA384] px-2.5 py-0.5 text-[11px] font-bold text-[#111317]">
              <span>Ketuk Rekan Tim untuk Baton Pass</span>
              <button
                type="button"
                onClick={() => setBatonMode(false)}
                className="cursor-pointer rounded-[2px] bg-[#111317]/15 px-1.5 py-0 text-[10px] font-bold"
              >
                Batal
              </button>
            </div>
          )}

          <div className="flex items-end gap-1.5 sm:gap-2.5 [@media(max-height:480px)]:gap-1">
            {battle.playerUnits.map((unit) => {
              const el = ELEMENTS[unit.element] || ELEMENTS.PUR;
              const isActing = battle.activeUid === unit.uid && unit.alive;
              const isBatonTarget =
                batonMode && batonCandidates.some((c) => c.uid === unit.uid);
              const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
              const ultPct = Math.max(0, Math.min(100, unit.ultimateGauge || 0));
              const popups = popupsByUnit[unit.uid] || [];

              return (
                <button
                  key={unit.uid}
                  type="button"
                  disabled={!unit.alive || !isBatonTarget}
                  onClick={() => {
                    if (isBatonTarget) handleBatonPassClick(unit.uid);
                  }}
                  className={`relative flex w-[68px] flex-col overflow-visible rounded-[2px] border text-left transition-all duration-200 sm:w-[92px] md:w-[106px] [@media(max-height:480px)]:w-[66px] ${
                    !unit.alive
                      ? 'border-white/[0.06] bg-[#12141A]/75 opacity-35 grayscale'
                      : isBatonTarget
                        ? '-translate-y-1.5 cursor-pointer border-[#6BA384] bg-[#1A2420] ring-1 ring-[#6BA384]'
                        : isActing
                          ? '-translate-y-2 border-[#0184FF] bg-[#1C222D] opacity-100 ring-1 ring-[#0184FF] [@media(max-height:480px)]:-translate-y-1.5'
                          : 'border-white/[0.08] bg-[#151820]/92 opacity-75'
                  }`}
                >
                  {renderPopupStack(popups)}

                  {isActing && (
                    <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-[#0184FF]" />
                  )}

                  {/* Party Portrait */}
                  <div className="relative h-11 w-full overflow-hidden rounded-t-[1px] bg-[#0E1015] sm:h-14 md:h-16 [@media(max-height:480px)]:h-9">
                    <CharacterArt
                      src={unit.portrait}
                      fallbackSrc={unit.fallbackPortrait}
                      alt={unit.name}
                      name={unit.name}
                      ambientColor={unit.ambientColor}
                      className="h-full w-full object-cover object-top"
                    />

                    <span
                      className={`pointer-events-none absolute left-1 top-1 rounded-[2px] border px-1 py-0 text-[7.5px] font-bold leading-tight ${el.badgeClass}`}
                    >
                      {unit.element}
                    </span>

                    {unit.batonPassStacks > 0 && unit.alive && (
                      <span className="pointer-events-none absolute right-1 top-1 rounded-[2px] bg-[#0184FF] px-1 py-0 text-[7.5px] font-bold text-white">
                        +{unit.batonPassStacks * 20}%
                      </span>
                    )}

                    {unit.guarding && unit.alive && (
                      <span className="pointer-events-none absolute bottom-0.5 right-0.5 rounded-[2px] bg-[#6BA384] px-1 py-0 text-[7.5px] font-bold text-[#111317]">
                        GUARD
                      </span>
                    )}

                    {unit.isDown && unit.alive && (
                      <span className="pointer-events-none absolute bottom-0.5 left-0.5 rounded-[2px] bg-[#C8A97E] px-1 py-0 text-[7.5px] font-bold text-[#111317]">
                        DOWN
                      </span>
                    )}

                    {isBatonTarget && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#6BA384]/25">
                        <span className="rounded-[2px] bg-[#6BA384] px-1.5 py-0.5 text-[8.5px] font-bold text-[#111317]">
                          PASS
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Party Stats (Name + HP/Shield + Ultimate Gauge) */}
                  <div className="space-y-1 p-1 sm:p-1.5 [@media(max-height:480px)]:space-y-0.5 [@media(max-height:480px)]:p-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-display text-[10px] font-bold text-[#ECEEF2] sm:text-[11px] [@media(max-height:480px)]:text-[9.5px]">
                        {unit.name.split(' ')[0]}
                      </span>
                      <span className="text-[9px] font-bold tabular-nums text-[#6BA384] [@media(max-height:480px)]:text-[8.5px]">
                        {unit.hp}
                      </span>
                    </div>

                    {/* HP Bar + Shield Marker */}
                    <div className="relative h-1 w-full overflow-hidden rounded-[1px] bg-[#0E1015]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          hpPct > 50
                            ? 'bg-[#6BA384]'
                            : hpPct > 25
                              ? 'bg-[#C8A97E]'
                              : 'bg-[#C76D6D]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>

                    {/* Ultimate Gauge Bar */}
                    <div className="flex items-center gap-1">
                      <div className="relative h-1 flex-1 overflow-hidden rounded-[1px] bg-[#0E1015]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            ultPct >= 100 ? 'bg-[#C8A97E]' : 'bg-[#5B8FB9]'
                          }`}
                          style={{ width: `${ultPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[8px] font-bold tabular-nums ${
                          ultPct >= 100 ? 'text-[#C8A97E]' : 'text-[#8E96A4]'
                        }`}
                      >
                        {ultPct}%
                      </span>
                    </div>

                    {unit.shield > 0 && (
                      <div className="text-[8px] font-bold tabular-nums leading-none text-[#5B8FB9]">
                        +{unit.shield} SHD
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Floating Action Command Cluster (No Rigid Sidebar Box) */}
        <div className="flex shrink-0 flex-col items-end gap-1.5 [@media(max-height:480px)]:gap-1">
          {/* ALL-OUT ATTACK Prompt */}
          {allOutReady && (
            <button
              type="button"
              onClick={handleAllOutAttack}
              className="flex -skew-x-6 cursor-pointer items-center gap-2 rounded-[2px] bg-[#C8A97E] px-4 py-2 font-display text-[12.5px] font-bold text-[#111317] shadow-lg transition hover:brightness-105 active:scale-[0.97] sm:text-[13.5px] [@media(max-height:480px)]:px-3 [@media(max-height:480px)]:py-1.5 [@media(max-height:480px)]:text-[11.5px]"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                ALL-OUT ATTACK!!
              </span>
            </button>
          )}

          {/* 1 MORE! Baton Pass Prompt */}
          {battle.oneMoreActive && isPlayerTurn && batonCandidates.length > 0 && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                playSfx('tab_switch');
                setBatonMode((b) => !b);
              }}
              className="flex -skew-x-6 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[#6BA384] px-3.5 py-1.5 font-display text-[11.5px] font-bold text-[#111317] shadow-md transition hover:opacity-95 active:scale-[0.97] [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:py-1 [@media(max-height:480px)]:text-[10.5px]"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5">
                <Repeat className="h-3.5 w-3.5" />
                {batonMode ? 'Batal Baton Pass' : '1 MORE! · Baton Pass (+20%)'}
              </span>
            </button>
          )}

          {/* Compact Active Turn Status Chip */}
          <div className="flex items-center gap-1.5 rounded-[2px] border border-white/[0.08] bg-[#14171E]/90 px-2.5 py-1 text-[11px] backdrop-blur-sm [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-0.5 [@media(max-height:480px)]:text-[10px]">
            {activeActor ? (
              <>
                <span className="font-display font-bold text-[#ECEEF2]">
                  {activeActor.name.split(' ')[0]}
                </span>
                <ClassBadge character={{ roleClass: activeActor.roleClass }} size="xs" />
                <span className="text-[#8E96A4]">
                  {isPlayerTurn
                    ? battle.oneMoreActive
                      ? '· 1 MORE!'
                      : `→ ${selectedTarget?.name.split(' ')[0] || '-'}`
                    : '· Giliran Musuh'}
                </span>
              </>
            ) : (
              <span className="text-[#8E96A4]">Menunggu giliran...</span>
            )}
          </div>

          {/* 4 Thumb-Ready Floating Skewed Command Buttons */}
          <div className="grid w-[218px] grid-cols-2 gap-1.5 sm:w-[266px] sm:gap-2 md:w-[288px] [@media(max-height:480px)]:w-[200px] [@media(max-height:480px)]:gap-1">
            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onMouseEnter={playMenuHover}
              onClick={() => {
                setSelectedCommand('ATTACK');
                handleExecutePlayerCommand('ATTACK');
              }}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#ECEEF2] px-2.5 py-2.5 text-[#111317] transition hover:opacity-95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[12px] font-bold sm:text-[13px] [@media(max-height:480px)]:text-[11px]">
                <Swords className="h-3.5 w-3.5" />
                Attack
              </span>
              <span className="skew-x-6 text-[9.5px] font-bold text-[#111317]/75 [@media(max-height:480px)]:text-[8.5px]">
                +1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy || battle.playerAp < 1}
              onMouseEnter={playMenuHover}
              onClick={() => {
                setSelectedCommand('SKILL');
                handleExecutePlayerCommand('SKILL');
              }}
              className={`relative flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#0184FF] px-2.5 py-2.5 text-white transition hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-1.5 ${
                selectedCommand === 'SKILL' ? 'ring-1 ring-white/55' : ''
              }`}
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[12px] font-bold sm:text-[13px] [@media(max-height:480px)]:text-[11px]">
                <Flame className="h-3.5 w-3.5" />
                Skill
              </span>
              <span className="skew-x-6 rounded-[1px] bg-black/25 px-1 py-0 text-[9.5px] font-bold [@media(max-height:480px)]:text-[8.5px]">
                {selectedTargetWeakMatch && isPlayerTurn ? 'WEAK · 1AP' : '1 AP'}
              </span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onMouseEnter={playMenuHover}
              onClick={() => handleExecutePlayerCommand('GUARD')}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] border border-[#6BA384]/45 bg-[#1D232A] px-2.5 py-2.5 text-[#6BA384] transition hover:bg-[#242C35] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[12px] font-bold sm:text-[13px] [@media(max-height:480px)]:text-[11px]">
                <Shield className="h-3.5 w-3.5" />
                Guard
              </span>
              <span className="skew-x-6 text-[9.5px] font-bold [@media(max-height:480px)]:text-[8.5px]">
                -50% · +1AP
              </span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy || (activeActor?.ultimateGauge || 0) < 100}
              onMouseEnter={playMenuHover}
              onClick={() => handleExecutePlayerCommand('ULTIMATE')}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#C8A97E] px-2.5 py-2.5 text-[#111317] transition hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-[#191D26] disabled:text-[#8E96A4] disabled:opacity-55 sm:px-3 [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[12px] font-bold sm:text-[13px] [@media(max-height:480px)]:text-[11px]">
                <Sparkles className="h-3.5 w-3.5" />
                Ultimate
              </span>
              <span className="skew-x-6 text-[9.5px] font-bold tabular-nums [@media(max-height:480px)]:text-[8.5px]">
                {activeActor?.ultimateGauge || 0}%
              </span>
            </button>
          </div>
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

      {/* Team All-Out Attack Splash Overlay */}
      {allOutCutInUnits &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="animate-backdrop-enter fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#0E1015]/95 p-4">
            <div className="grid h-44 w-full max-w-4xl grid-cols-4 gap-2 sm:h-60">
              {allOutCutInUnits.map((u) => (
                <div
                  key={`aoa-${u.uid}`}
                  className="clip-lineup-slant relative overflow-hidden border border-[#C8A97E] bg-[#181B21]"
                >
                  <CharacterArt
                    src={u.portrait}
                    fallbackSrc={u.fallbackPortrait}
                    alt={u.name}
                    name={u.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>
            <h2 className="mt-5 font-display text-[28px] font-bold tracking-tight text-[#C8A97E] sm:text-[42px]">
              ALL-OUT ATTACK!!
            </h2>
            <p className="text-[13px] font-medium text-[#ECEEF2]/80">
              Serangan gabungan penuh Astral Division
            </p>
          </div>,
          document.body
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
              className="animate-drawer-in flex h-full w-full max-w-sm flex-col border-l border-white/[0.08] bg-[#181B21] p-4"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] pb-3">
                <h3 className="font-display text-[17px] font-bold text-[#ECEEF2]">
                  Log Astral Break
                </h3>
                <button
                  type="button"
                  onClick={() => setIsLogOpen(false)}
                  className="cursor-pointer rounded-[2px] bg-[#111317] p-1.5 text-[#9499A6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto text-[12px]">
                {battle.logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-[2px] bg-[#111317] px-2.5 py-2 text-[#ECEEF2]"
                  >
                    <span className="mr-1.5 text-[10px] tabular-nums text-[#8E96A4]">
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
            <div className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-[2px] border border-white/[0.08] bg-[#181B21] p-6 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[2px] bg-[#111317]">
                {battle.winner === 'player' ? (
                  <Trophy className="h-6 w-6 text-[#C8A97E]" />
                ) : (
                  <Skull className="h-6 w-6 text-[#C76D6D]" />
                )}
              </div>
              <h2 className="font-display text-[22px] font-bold text-[#ECEEF2]">
                {battle.winner === 'player' ? 'Victory · Astral Break!' : 'Defeat · Party Wiped'}
              </h2>
              <p className="mt-1.5 text-[13px] tabular-nums text-[#8E96A4]">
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
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-[#22262F] px-4 py-2 font-display text-[13px] font-bold text-[#ECEEF2]"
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
