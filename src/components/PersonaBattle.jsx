import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Crosshair,
  HeartPulse,
  HelpCircle,
  Layers,
  Play,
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
  confirmRushFormation,
  createRushBreakState,
  playRushCard,
  resolveEnemyStep,
  resolveRushCardActor,
  startEnemyRushTurn,
  swapRushFormationSlots,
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

function getSideViewCoords(side, slot) {
  const isFront = slot < 2;
  const x = side === 'player' ? (isFront ? 29 : 13) : isFront ? 71 : 87;
  const y = isFront
    ? slot === 0
      ? 35
      : 66
    : slot === 2
      ? 22
      : slot === 3
        ? 50
        : 78;
  return { x, y };
}

export default function PersonaBattle({
  playerCharIds = [],
  ownedCharacterIds = [],
  aiDifficulty = 'normal',
  playerProfile = null,
  onOpenGuide,
  onMatchRecorded,
  onBackToMenu,
}) {
  const effectiveOwnedIds =
    ownedCharacterIds.length > 0
      ? ownedCharacterIds
      : playerProfile?.ownedCharacters || [];

  const [battle, setBattle] = useState(() =>
    createRushBreakState(
      playerCharIds,
      aiDifficulty,
      playerProfile?.equippedSkins || {},
      effectiveOwnedIds
    )
  );
  const [setupSwapSlot, setSetupSwapSlot] = useState(null);
  const [selectedCardUid, setSelectedCardUid] = useState(null);
  const [hoveredCardUid, setHoveredCardUid] = useState(null);
  const [actingUid, setActingUid] = useState(null);
  const [focusDuel, setFocusDuel] = useState(null); // { attackerUid, targetUids }
  const [meleeLungeUid, setMeleeLungeUid] = useState(null);
  const [hitUid, setHitUid] = useState(null);
  const [projectile, setProjectile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [bannerFlash, setBannerFlash] = useState('');
  const [actionFeed, setActionFeed] = useState(
    'Setup Formasi 5v5 · Tap 2 unit di kiri untuk tukar Baris Depan & Belakang'
  );
  const [turnTransition, setTurnTransition] = useState(null); // { label, side }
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

  const isSetup = battle.phase === 'SETUP';
  const isPlayerTurn = battle.phase === 'ACTIVE' && battle.activeSide === 'player';
  const selectedCard = battle.hand.find((c) => c.uid === selectedCardUid) || null;
  const hoveredCard = battle.hand.find((c) => c.uid === hoveredCardUid) || null;
  const previewCard = selectedCard || hoveredCard;
  const readyCaster =
    isPlayerTurn && !isBusy && previewCard
      ? resolveRushCardActor(battle, previewCard)
      : null;
  const needsEnemyTarget = Boolean(
    isPlayerTurn && selectedCard && selectedCard.targetRule === 'enemy'
  );
  const instantReadyToConfirm = Boolean(
    isPlayerTurn && selectedCard && selectedCard.targetRule === 'instant'
  );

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

  const triggerTurnTransition = (label, side) => {
    setTurnTransition({ label, side });
    window.setTimeout(() => {
      setTurnTransition((curr) => (curr?.label === label ? null : curr));
    }, 700);
  };

  /**
   * Animasi 2D Side-View dengan fokus Attacker <-> Target & redupkan unit lain:
   * - 'melee': unit meluncur maju ke tengah mendekati target lalu memukul & kembali
   * - 'ranged': unit diam di tempat dan meluncurkan proyektil cahaya ke target
   */
  const playUnitAttackMotion = async (animMeta, token, onImpact = null) => {
    if (!animMeta || !animMeta.attackerUid) {
      onImpact?.();
      return;
    }
    const { attackerUid, attackerSide, attackType, targetUids, cardCategory, elementColor } =
      animMeta;

    setActingUid(attackerUid);
    setFocusDuel({
      attackerUid,
      targetUids: Array.isArray(targetUids) ? targetUids : [],
    });

    if (cardCategory !== 'attack' && cardCategory !== 'ultimate') {
      onImpact?.();
      await sleep(220);
      if (runTokenRef.current === token) {
        setActingUid(null);
        setFocusDuel(null);
      }
      return;
    }

    const firstTargetUid = targetUids?.[0] || null;
    const targetUnit =
      battleRef.current.enemyUnits.find((u) => u.uid === firstTargetUid) ||
      battleRef.current.playerUnits.find((u) => u.uid === firstTargetUid) ||
      null;
    const attackerUnit =
      battleRef.current.playerUnits.find((u) => u.uid === attackerUid) ||
      battleRef.current.enemyUnits.find((u) => u.uid === attackerUid) ||
      null;

    if (attackType === 'melee') {
      setMeleeLungeUid(attackerUid);
      await sleep(170);
      if (runTokenRef.current !== token) return;
      if (firstTargetUid) setHitUid(firstTargetUid);
      onImpact?.();
      await sleep(170);
      if (runTokenRef.current !== token) return;
      setMeleeLungeUid(null);
    } else if (attackerUnit && targetUnit) {
      const from = getSideViewCoords(attackerSide, attackerUnit.slot);
      const to = getSideViewCoords(targetUnit.side, targetUnit.slot);
      const angleDeg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
      const projId = `proj-${Date.now()}`;

      setProjectile({
        id: projId,
        x: from.x,
        y: from.y,
        angleDeg,
        color: elementColor || (attackerSide === 'player' ? '#0184FF' : '#C76D6D'),
      });
      await sleep(24);
      if (runTokenRef.current !== token) return;
      setProjectile({
        id: projId,
        x: to.x,
        y: to.y,
        angleDeg,
        color: elementColor || (attackerSide === 'player' ? '#0184FF' : '#C76D6D'),
      });
      await sleep(225);
      if (runTokenRef.current !== token) return;
      setProjectile(null);
      if (firstTargetUid) setHitUid(firstTargetUid);
      onImpact?.();
    } else {
      onImpact?.();
    }

    await sleep(180);
    if (runTokenRef.current !== token) return;
    setHitUid(null);
    setActingUid(null);
    setFocusDuel(null);
  };

  const handleSetupUnitTap = (slotIdx) => {
    if (!isSetup || isBusy) return;
    playSfx('tab_switch');
    if (setupSwapSlot === null) {
      setSetupSwapSlot(slotIdx);
      return;
    }
    if (setupSwapSlot === slotIdx) {
      setSetupSwapSlot(null);
      return;
    }
    setBattle((prev) => swapRushFormationSlots(prev, setupSwapSlot, slotIdx));
    playSfx('card_pick');
    setSetupSwapSlot(null);
  };

  const handleConfirmSetup = () => {
    if (!isSetup) return;
    playSfx('card_drop');
    setSetupSwapSlot(null);
    setBattle((prev) => confirmRushFormation(prev));
    setActionFeed('Ronde 1 dimulai (3 AP) — Pilih kartu dari kotak DECK');
    triggerTurnTransition('GILIRAN KAMU', 'player');
  };

  const executeCardPlay = async (card, targetEnemyUid = null) => {
    if (!card || !isPlayerTurn || isBusy) return;
    if (!card.isUltimate && battleRef.current.playerAp < card.cost) {
      triggerBanner(`Butuh ${card.cost} AP!`);
      playSfx('tab_switch');
      return;
    }

    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setIsBusy(true);
    const token = ++runTokenRef.current;

    if (card.isUltimate) {
      const caster = resolveRushCardActor(battleRef.current, card);
      if (caster) {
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

    await playUnitAttackMotion(res.animMeta, token, () => {
      playSfx(res.sfx || 'card_drop');
      if (res.actionFeed) setActionFeed(res.actionFeed);
      if (res.triggeredBreak) {
        triggerBanner('BREAK!! STUN 1 GILIRAN · RUSH +1 AP & +1 KARTU!');
        triggerHeavyHaptic();
      }
      spawnPopups(res.events);
      setBattle(res.state);
    });
    if (runTokenRef.current !== token) return;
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
      triggerBanner('Pilih kartu serangan dari kotak DECK terlebih dahulu.');
      playSfx('tab_switch');
      return;
    }
    executeCardPlay(selectedCard, enemy.uid);
  };

  const handleEndTurn = async () => {
    if (!isPlayerTurn || isBusy) return;
    playSfx('tab_switch');
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setIsBusy(true);

    const token = ++runTokenRef.current;
    let working = startEnemyRushTurn(battleRef.current);
    setBattle(working);
    setActionFeed('Giliran Tim Pemain berakhir — Tim Musuh bergerak');
    triggerTurnTransition('GILIRAN MUSUH', 'ai');
    await sleep(520);
    if (runTokenRef.current !== token) return;

    const enemyOrder = working.enemyUnits.filter((u) => u.alive).map((u) => u.uid);

    for (const enemyUid of enemyOrder) {
      if (runTokenRef.current !== token) return;
      if (working.phase === 'FINISHED') break;

      setActingUid(enemyUid);
      await sleep(160);
      if (runTokenRef.current !== token) return;

      const stepRes = resolveEnemyStep(working, enemyUid);
      if (stepRes.animMeta && !stepRes.skipped) {
        await playUnitAttackMotion(stepRes.animMeta, token, () => {
          working = stepRes.state;
          playSfx(stepRes.sfx || 'attack_slash');
          if (stepRes.actionFeed) setActionFeed(stepRes.actionFeed);
          spawnPopups(stepRes.events);
          setBattle(working);
        });
        if (runTokenRef.current !== token) return;
      } else {
        working = stepRes.state;
        playSfx(stepRes.sfx || 'attack_slash');
        if (stepRes.actionFeed) setActionFeed(stepRes.actionFeed);
        spawnPopups(stepRes.events);
        setBattle(working);
      }

      await sleep(stepRes.skipped ? 220 : 240);
    }

    if (runTokenRef.current !== token) return;
    setActingUid(null);
    setFocusDuel(null);

    if (working.phase !== 'FINISHED') {
      working = advanceToNextPlayerRound(working);
      playSfx('card_pick');
      setBattle(working);
      setActionFeed(`Ronde ${working.round} dimulai (${working.playerAp} AP) · Giliran Tim Pemain`);
      triggerTurnTransition('GILIRAN KAMU', 'player');
    }
    setIsBusy(false);
  };

  const handleRestart = () => {
    runTokenRef.current += 1;
    recordedMatchRef.current = false;
    setUltimateCutIn(null);
    setSetupSwapSlot(null);
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setActingUid(null);
    setFocusDuel(null);
    setMeleeLungeUid(null);
    setHitUid(null);
    setProjectile(null);
    setIsBusy(false);
    setPopupsByUnit({});
    setBannerFlash('');
    setTurnTransition(null);
    setActionFeed('Setup Formasi 5v5 · Tap 2 unit di kiri untuk tukar Baris Depan & Belakang');
    setBattle(
      createRushBreakState(
        playerCharIds,
        aiDifficulty,
        playerProfile?.equippedSkins || {},
        effectiveOwnedIds
      )
    );
  };

  const renderPopupStack = (popups) => {
    if (!popups || popups.length === 0) return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 -top-5 z-40 flex flex-col items-center gap-0.5">
        {popups.map((p) => (
          <span
            key={p.id}
            className={`animate-float-up rounded-[2px] px-1.5 py-0.5 font-display text-[10px] font-bold shadow-md ${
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

  const renderSideUnitCard = (unit, side, slotIdx) => {
    if (!unit) return null;
    const isPlayer = side === 'player';
    const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
    const ultPct = Math.max(0, Math.min(100, unit.ultimateGauge || 0));
    const isFocusAttacker = Boolean(focusDuel && focusDuel.attackerUid === unit.uid);
    const isFocusTarget = Boolean(
      focusDuel && Array.isArray(focusDuel.targetUids) && focusDuel.targetUids.includes(unit.uid)
    );
    const isDimmedForDuel = Boolean(
      focusDuel && !isFocusAttacker && !isFocusTarget && unit.alive
    );
    const isReadyCaster = Boolean(
      !focusDuel && isPlayer && readyCaster && readyCaster.uid === unit.uid && unit.alive
    );
    const isActing = actingUid === unit.uid && unit.alive;
    const isLunging = meleeLungeUid === unit.uid;
    const isHit = hitUid === unit.uid;
    const isSwapSelected = isSetup && isPlayer && setupSwapSlot === slotIdx;
    const targetable = !isPlayer && needsEnemyTarget && unit.alive;
    const popups = popupsByUnit[unit.uid] || [];

    const lungeClass = isLunging
      ? isPlayer
        ? 'translate-x-12 sm:translate-x-24 scale-105 z-30'
        : '-translate-x-12 sm:-translate-x-24 scale-105 z-30'
      : isFocusAttacker
        ? 'scale-[1.04] z-30'
        : isReadyCaster
          ? '-translate-y-2 z-20'
          : '';

    return (
      <button
        key={unit.uid}
        type="button"
        disabled={!unit.alive && !isSetup ? true : isPlayer && !isSetup}
        onClick={() => {
          if (isSetup && isPlayer) {
            handleSetupUnitTap(slotIdx);
          } else if (!isPlayer) {
            handleEnemyClick(unit);
          }
        }}
        className={`relative flex w-24 aspect-[3/4] flex-col justify-between overflow-visible rounded-[2px] border p-1 text-left transition-all duration-150 sm:w-28 md:w-32 lg:w-36 lg:p-1.5 xl:w-40 [@media(max-height:800px)]:aspect-auto [@media(max-height:800px)]:h-[124px] [@media(max-height:660px)]:h-[96px] [@media(max-height:520px)]:h-[64px] [@media(max-height:520px)]:w-[74px] [@media(max-height:520px)]:p-0.5 ${lungeClass} ${
          isHit ? 'animate-unit-hit' : ''
        } ${isDimmedForDuel ? 'opacity-45 brightness-75' : ''} ${
          !unit.alive
            ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 opacity-35 grayscale'
            : isFocusAttacker
              ? 'border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
              : isFocusTarget
                ? 'border-[#E05252] bg-[var(--bg-surface)] ring-2 ring-[#E05252]'
                : isSwapSelected
                  ? 'cursor-pointer border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
                  : isReadyCaster
                    ? 'border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
                    : targetable
                      ? 'cursor-pointer border-[#C76D6D] bg-[var(--bg-surface)] ring-2 ring-[#C76D6D]'
                      : isActing
                        ? 'border-[#C8A97E] bg-[var(--bg-surface)] ring-2 ring-[#C8A97E]'
                        : isPlayer && isSetup
                          ? 'cursor-pointer border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#0184FF]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/95'
        } ${
          unit.alive
            ? isPlayer
              ? 'border-r-2 border-r-[#0184FF]'
              : 'border-l-2 border-l-[#C76D6D]'
            : ''
        }`}
      >
        {renderPopupStack(popups)}

        {/* Badge SIAP di atas unit penyerang saat kartu di-hover/dipilih */}
        {isReadyCaster && (
          <span className="pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 rounded-[2px] bg-[#0184FF] px-2 py-0.5 font-display text-[9px] font-bold tracking-wider text-white shadow-sm">
            SIAP
          </span>
        )}

        {/* Top Strip: Break Meter (Enemy) atau Melee/Ranged + Ult (Player) */}
        {!isPlayer ? (
          <div className="flex shrink-0 items-center justify-between gap-1">
            {unit.isBroken && unit.alive ? (
              <span className="w-full rounded-[2px] bg-[#C8A97E] px-1 py-0 text-center font-display text-[9px] font-bold text-[#111317]">
                BREAK! +40%
              </span>
            ) : (
              <>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: unit.maxBreakPips }).map((_, idx) => (
                    <span
                      key={`brk-${unit.uid}-${idx}`}
                      className={`h-2 w-1.5 rounded-[1px] border sm:h-2.5 sm:w-2 [@media(max-height:520px)]:h-1.5 [@media(max-height:520px)]:w-1 ${
                        idx < unit.breakPips
                          ? 'border-white/80 bg-[#ECEEF2]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-45'
                      }`}
                    />
                  ))}
                </div>
                <span className="inline-flex items-center gap-0.5 font-display text-[10.5px] font-bold tabular-nums text-[var(--text-primary)] [@media(max-height:520px)]:text-[8.5px]">
                  <Shield className="h-2.5 w-2.5 text-[#ECEEF2]" />
                  {unit.breakPips}
                </span>
              </>
            )}
          </div>
        ) : (
          <div className="flex shrink-0 items-center justify-between gap-1">
            <span className="rounded-[2px] bg-[var(--bg-elevated)] px-1 py-0 text-[8px] font-bold uppercase text-[var(--text-secondary)] [@media(max-height:520px)]:text-[7px]">
              {unit.attackType}
            </span>
            {ultPct >= 100 && unit.alive ? (
              <span className="rounded-[2px] bg-[#C8A97E] px-1 py-0 text-[8px] font-bold text-[#111317]">
                ULT
              </span>
            ) : (
              <span className="text-[8.5px] font-bold tabular-nums text-[#5B8FB9] [@media(max-height:520px)]:text-[7.5px]">
                {ultPct}%
              </span>
            )}
          </div>
        )}

        {/* Portrait */}
        <div className="relative my-0.5 min-h-0 flex-1 overflow-hidden rounded-[2px] bg-[var(--bg-canvas)]">
          <CharacterArt
            src={unit.portrait}
            fallbackSrc={unit.fallbackPortrait}
            alt={unit.name}
            name={unit.name}
            ambientColor={unit.ambientColor}
            className="h-full w-full object-cover object-top"
          />

          {isHit && <div className="pointer-events-none absolute inset-0 bg-white/45" />}

          {unit.stunned && unit.alive && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
              <span className="-rotate-6 rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-display text-[9px] font-bold text-[#111317]">
                STUNNED
              </span>
            </div>
          )}

          {targetable && (
            <span className="pointer-events-none absolute left-1/2 top-1 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-[2px] bg-[#C76D6D] px-1.5 py-0 text-[8.5px] font-bold text-white">
              <Crosshair className="h-2.5 w-2.5" />
              SERANG
            </span>
          )}

          {unit.shield > 0 && unit.alive && (
            <span className="pointer-events-none absolute bottom-0.5 left-0.5 rounded-[1px] bg-[#181B21]/90 px-1 py-0 text-[8px] font-bold tabular-nums text-[#5B8FB9]">
              +{unit.shield} SHD
            </span>
          )}

          {isSwapSelected && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#0184FF] py-0.5 text-center text-[8px] font-bold text-white">
              PINDAH
            </span>
          )}
        </div>

        {/* Name + HP Bar */}
        <div className="shrink-0 space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate font-display text-[10.5px] font-bold text-[var(--text-primary)] [@media(max-height:520px)]:text-[8.5px]">
              {unit.name.split(' ')[0]}
            </span>
            <span
              className={`text-[9.5px] font-bold tabular-nums [@media(max-height:520px)]:text-[8px] ${
                isPlayer ? 'text-[#6BA384]' : 'text-[#C76D6D]'
              }`}
            >
              {unit.hp}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-[1px] bg-[var(--bg-elevated)]">
            <div
              className={`h-full transition-all duration-300 ${
                isPlayer ? 'bg-[#6BA384]' : hpPct > 30 ? 'bg-[#C76D6D]' : 'bg-[#E05252]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>
      </button>
    );
  };

  // Formasi 5v5: 2 Depan [0, 1] + 3 Belakang [2, 3, 4]
  const playerFrontIndices = [0, 1].filter((i) => battle.playerUnits[i]);
  const playerBackIndices = [2, 3, 4].filter((i) => battle.playerUnits[i]);
  const enemyFrontIndices = [0, 1].filter((i) => battle.enemyUnits[i]);
  const enemyBackIndices = [2, 3, 4].filter((i) => battle.enemyUnits[i]);

  return (
    <div className="safe-area-shell relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none">
      {/* Atmosferik Spotlight + Garis Lantai & Grid Taktis */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 22% 48%, color-mix(in srgb, #0184FF 13%, transparent) 0%, transparent 46%)',
            'radial-gradient(circle at 78% 48%, color-mix(in srgb, #C76D6D 13%, transparent) 0%, transparent 46%)',
          ].join(', '),
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 700"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--text-primary)] opacity-[0.06]"
      >
        <line x1="600" y1="50" x2="600" y2="540" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
        <line x1="70" y1="500" x2="1130" y2="500" stroke="currentColor" strokeWidth="1" />
        <line x1="170" y1="140" x2="50" y2="540" stroke="currentColor" strokeWidth="1" />
        <line x1="1030" y1="140" x2="1150" y2="540" stroke="currentColor" strokeWidth="1" />
        <circle cx="600" cy="310" r="150" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* ================================================================
          1. HEADER ATAS DENGAN TAB TENGAH MENONJOL "RUSH BREAK"
         ================================================================ */}
      <header className="relative z-20 flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 backdrop-blur-sm sm:h-10 sm:px-4 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:px-2">
        {/* Kiri: Status Ronde & Giliran Tim */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <span className="rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-bold tabular-nums">
            R{battle.round}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-0.5 font-display text-[10.5px] font-bold tracking-wide ${
              isSetup
                ? 'bg-[#C8A97E] text-[#111317]'
                : isPlayerTurn
                  ? 'bg-[#0184FF] text-white'
                  : 'bg-[#C76D6D] text-white'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSetup ? 'bg-[#111317]' : 'bg-white'
              }`}
            />
            {isSetup ? 'SETUP 5v5' : isPlayerTurn ? 'GILIRAN KAMU' : 'GILIRAN MUSUH'}
          </span>
        </div>

        {/* Tengah: Tab Menonjol RUSH BREAK */}
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2">
          <div className="flex items-center gap-1.5 rounded-b-[4px] border border-t-0 border-[#C8A97E]/50 bg-[var(--bg-elevated)] px-4 py-1 shadow-sm [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-0.5">
            <Zap className="h-3 w-3 text-[#C8A97E]" />
            <span className="font-display text-[11.5px] font-bold tracking-wider text-[var(--text-primary)] sm:text-[12.5px] [@media(max-height:520px)]:text-[10.5px]">
              RUSH BREAK
            </span>
          </div>
        </div>

        {/* Kanan: AP, Deck, Codex, Log, Sound, Exit */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--text-secondary)] sm:inline">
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
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:w-6"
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
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2 text-[10px] font-semibold tabular-nums [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:px-1.5"
          >
            <ScrollText className="h-3 w-3 text-[#5B8FB9]" />
            <span>{battle.logs.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            aria-label="Toggle Sound"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:w-6"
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
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2 text-[10px] font-semibold text-[#C76D6D] hover:opacity-85 [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:px-1.5"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* ================================================================
          2. ARENA 2D SIDE-VIEW 5v5 (3 BELAKANG + 2 DEPAN PER KUBU)
         ================================================================ */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-between gap-2 px-3 py-1 sm:px-6 lg:px-10 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-0.5">
        {/* Banner Notice di Atas Tengah */}
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center">
          {bannerFlash ? (
            <div className="rounded-[2px] bg-[#C8A97E] px-3 py-0.5 font-display text-[11px] font-bold text-[#111317] shadow-md">
              {bannerFlash}
            </div>
          ) : needsEnemyTarget ? (
            <div className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#C76D6D] px-3 py-0.5 font-display text-[11px] font-bold text-white shadow-sm">
              <Crosshair className="h-3 w-3" />
              <span>Tap musuh di kanan untuk {selectedCard?.name}</span>
            </div>
          ) : null}
        </div>

        {/* SISI KIRI (TIM PEMAIN 5 UNIT: 3 BELAKANG KIRI + 2 DEPAN AGAK MAJU) */}
        <section className="flex items-center gap-2.5 sm:gap-4 lg:gap-6 [@media(max-height:520px)]:gap-1.5">
          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-semibold text-[var(--text-secondary)]">
              Belakang (3)
            </span>
            <div className="flex flex-col gap-1.5 lg:gap-2 [@media(max-height:520px)]:gap-1">
              {playerBackIndices.map((slotIdx) =>
                renderSideUnitCard(battle.playerUnits[slotIdx], 'player', slotIdx)
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-bold text-[#0184FF]">
              Depan (2)
            </span>
            <div className="flex flex-col gap-2 lg:gap-3 [@media(max-height:520px)]:gap-1.5">
              {playerFrontIndices.map((slotIdx) =>
                renderSideUnitCard(battle.playerUnits[slotIdx], 'player', slotIdx)
              )}
            </div>
          </div>
        </section>

        {/* TENGAH: INFO SETUP FORMASI RINGKAS (Tanpa duplikasi tombol MULAI DUEL) */}
        <section className="flex min-w-0 flex-1 flex-col items-center justify-center px-2">
          {isSetup && (
            <div className="pointer-events-none flex max-w-[250px] flex-col items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-3 text-center shadow-md [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:p-2">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0184FF]">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Setup Formasi 5v5</span>
              </div>
              <p className="text-[10.5px] leading-snug text-[var(--text-secondary)] [@media(max-height:520px)]:text-[9.5px]">
                Tap 2 unit di kiri untuk tukar posisi Baris Depan (2) &amp; Belakang (3), lalu tekan{' '}
                <strong className="text-[var(--text-primary)]">MULAI DUEL</strong> di kanan bawah.
              </p>
            </div>
          )}
        </section>

        {/* SISI KANAN (TIM MUSUH 5 UNIT: 2 DEPAN AGAK MAJU + 3 BELAKANG KANAN) */}
        <section className="flex items-center gap-2.5 sm:gap-4 lg:gap-6 [@media(max-height:520px)]:gap-1.5">
          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-bold text-[#C76D6D]">
              Depan (2)
            </span>
            <div className="flex flex-col gap-2 lg:gap-3 [@media(max-height:520px)]:gap-1.5">
              {enemyFrontIndices.map((slotIdx) =>
                renderSideUnitCard(battle.enemyUnits[slotIdx], 'enemy', slotIdx)
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-semibold text-[var(--text-secondary)]">
              Belakang (3)
            </span>
            <div className="flex flex-col gap-1.5 lg:gap-2 [@media(max-height:520px)]:gap-1">
              {enemyBackIndices.map((slotIdx) =>
                renderSideUnitCard(battle.enemyUnits[slotIdx], 'enemy', slotIdx)
              )}
            </div>
          </div>
        </section>

        {/* Banner Transisi Giliran Tim (~700ms) di Tengah Arena */}
        {turnTransition && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-50 -translate-y-1/2">
            <div
              className={`animate-tactical-enter mx-auto flex w-full max-w-xl items-center justify-center border-y bg-[var(--bg-surface)]/95 py-2.5 text-center shadow-xl backdrop-blur-sm ${
                turnTransition.side === 'player'
                  ? 'border-[#0184FF] text-[#0184FF]'
                  : 'border-[#C76D6D] text-[#C76D6D]'
              }`}
            >
              <span className="font-display text-[20px] font-bold tracking-[0.2em] sm:text-[26px]">
                {turnTransition.label}
              </span>
            </div>
          </div>
        )}

        {/* 2D RANGED PROJECTILE LAYER */}
        {projectile && (
          <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
            <div
              style={{
                left: `${projectile.x}%`,
                top: `${projectile.y}%`,
                transform: `translate(-50%, -50%) rotate(${projectile.angleDeg}deg)`,
                backgroundColor: projectile.color,
              }}
              className="shadow-md absolute h-2 w-10 rounded-full transition-all duration-[220ms] ease-out"
            >
              <span className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white" />
            </div>
          </div>
        )}
      </main>

      {/* ================================================================
          3. BAR BAWAH + MINI ACTION FEED + KOTAK TIMBUL "DECK" + END TURN
         ================================================================ */}
      <footer className="relative z-20 flex shrink-0 items-end justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 pb-2 pt-1.5 sm:px-5 sm:pb-2.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1">
        {/* Mini Action Feed (1 Baris Transparan Tepat di Atas Kotak DECK) */}
        <div className="pointer-events-none absolute -top-[86px] left-1/2 z-30 flex w-[92%] max-w-[660px] -translate-x-1/2 justify-center [@media(max-height:460px)]:-top-[64px]">
          <div className="truncate rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] backdrop-blur-sm [@media(max-height:460px)]:px-2 [@media(max-height:460px)]:py-0.5 [@media(max-height:460px)]:text-[9.5px]">
            {actionFeed}
          </div>
        </div>

        {/* Konfirmasi Kartu Instant Mengambang */}
        {instantReadyToConfirm && selectedCard && (
          <div className="pointer-events-auto absolute -top-[122px] left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 shadow-lg [@media(max-height:460px)]:-top-[94px]">
            <span className="text-[11px] font-semibold">
              Aktifkan <strong>{selectedCard.name}</strong>?
            </span>
            <button
              type="button"
              onClick={() => executeCardPlay(selectedCard, null)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[#0184FF] px-2.5 py-0.5 text-[10.5px] font-bold text-white"
            >
              <Check className="h-3 w-3" />
              Pakai
            </button>
            <button
              type="button"
              onClick={() => setSelectedCardUid(null)}
              className="cursor-pointer rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)]"
            >
              Batal
            </button>
          </div>
        )}

        {/* Info Ringkas Kiri (Desktop Lebar) */}
        <div className="hidden min-w-[132px] flex-col gap-0.5 xl:flex">
          <span className="text-[11.5px] font-bold text-[var(--text-primary)]">
            {isSetup ? 'Formasi 5v5' : 'Rush Break Deck'}
          </span>
          <span className="text-[10.5px] text-[var(--text-secondary)]">
            {isSetup
              ? '3 Belakang · 2 Depan'
              : needsEnemyTarget
                ? 'Tap musuh di kanan.'
                : `Sisa Deck: ${battle.drawPile.length} kartu`}
          </span>
        </div>

        {/* Tengah: KOTAK TIMBUL BESAR "DECK" (Meja Kartu Fisik Terpisah dari Lantai Arena) */}
        <div className="relative z-20 -mt-10 flex h-[155px] w-[65%] min-w-0 max-w-[780px] shrink-0 flex-col items-center justify-center rounded-t-[4px] border border-[#5B8FB9]/55 bg-[var(--bg-surface)] px-3 pb-2 pt-3 shadow-[0_-10px_30px_rgba(0,0,0,0.45)] md:w-[48%] md:min-w-[460px] lg:h-[180px] lg:px-4 [@media(max-height:460px)]:-mt-5 [@media(max-height:460px)]:h-[126px] [@media(max-height:460px)]:px-2 [@media(max-height:460px)]:py-1.5">
          {/* Tab Label DECK */}
          <div className="absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-[2px] border border-[#5B8FB9]/50 bg-[var(--bg-elevated)] px-3.5 py-0.5 shadow-sm">
            <span className="font-display text-[10.5px] font-bold tracking-widest text-[var(--text-primary)]">
              DECK
            </span>
            <span className="text-[10px] font-bold tabular-nums text-[#0184FF]">
              {battle.hand.length}
            </span>
          </div>

          {isSetup ? (
            <div className="flex w-full items-center justify-center gap-2.5 overflow-visible">
              {battle.hand.map((card, idx) => (
                <div
                  key={`setup-preview-${card.uid}`}
                  style={{
                    transform: `rotate(${(idx - (battle.hand.length - 1) / 2) * 2.5}deg)`,
                  }}
                  className="flex h-[120px] w-[92px] shrink-0 flex-col justify-between rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 opacity-85 lg:h-[144px] lg:w-[112px] [@media(max-height:460px)]:h-[94px] [@media(max-height:460px)]:w-[76px] [@media(max-height:460px)]:p-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-[2px] bg-[#0184FF] px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-white">
                      {card.cost}
                    </span>
                    <span className="text-[8px] font-bold tracking-wider text-[var(--text-secondary)]">
                      READY
                    </span>
                  </div>
                  <div className="my-auto text-center">
                    <Layers className="mx-auto mb-1 h-4 w-4 text-[#5B8FB9]" />
                    <p className="font-display text-[10.5px] font-bold leading-tight text-[var(--text-primary)] lg:text-[11.5px]">
                      {card.name}
                    </p>
                  </div>
                  <p className="text-center text-[8.5px] text-[var(--text-secondary)]">
                    R1 Hand Slot
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex w-full items-end justify-center overflow-visible">
              {battle.hand.map((card, idx) => {
                const meta = CARD_VISUAL_META[card.category] || CARD_VISUAL_META.attack;
                const IconComp = meta.icon;
                const cardActor = resolveRushCardActor(battle, card);
                const isSelected = selectedCardUid === card.uid;
                const affordable =
                  isPlayerTurn && !isBusy && (card.isUltimate || battle.playerAp >= card.cost);
                const total = battle.hand.length;
                const mid = (total - 1) / 2;
                const offset = idx - mid;
                const rotateDeg = total > 1 ? offset * 2.1 : 0;
                const liftY = total > 1 ? Math.abs(offset) * 2.2 : 0;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={!affordable}
                    onMouseEnter={() => {
                      if (affordable) playMenuHover();
                      setHoveredCardUid(card.uid);
                    }}
                    onMouseLeave={() => {
                      setHoveredCardUid((curr) => (curr === card.uid ? null : curr));
                    }}
                    onClick={() => handleCardClick(card)}
                    style={{
                      transform: isSelected
                        ? 'translate3d(0, -14px, 0) scale(1.06)'
                        : `translate3d(0, ${liftY}px, 0) rotate(${rotateDeg}deg)`,
                    }}
                    className={`relative -ml-1.5 flex h-[135px] w-[105px] shrink-0 flex-col justify-between rounded-[2px] border p-2 text-left transition-all duration-150 first:ml-0 lg:h-[155px] lg:w-[125px] lg:p-2.5 [@media(max-height:460px)]:-ml-1 [@media(max-height:460px)]:h-[104px] [@media(max-height:460px)]:w-[86px] [@media(max-height:460px)]:p-1.5 ${
                      card.isUltimate
                        ? 'border-[#C8A97E] bg-[#C8A97E]/15'
                        : 'bg-[var(--bg-canvas)] ' + meta.accentBorder
                    } ${
                      isSelected
                        ? 'z-30 ring-2 ring-[#0184FF]'
                        : affordable
                          ? 'cursor-pointer hover:z-20 hover:-translate-y-2'
                          : 'cursor-not-allowed opacity-45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex h-4 min-w-[20px] items-center justify-center rounded-[2px] px-1 text-[10px] font-bold tabular-nums lg:text-[11px] ${
                          card.isUltimate
                            ? 'bg-[#C8A97E] text-[#111317]'
                            : 'bg-[#0184FF] text-white'
                        }`}
                      >
                        {card.cost}
                      </span>
                      <span
                        className={`rounded-[2px] border px-1 py-0 text-[8px] font-bold leading-tight ${meta.badgeBg}`}
                      >
                        {meta.tagText}
                      </span>
                    </div>

                    <div className="my-0.5 flex items-center gap-1">
                      <IconComp
                        className={`h-3.5 w-3.5 shrink-0 [@media(max-height:460px)]:h-3 [@media(max-height:460px)]:w-3 ${
                          card.isUltimate ? 'text-[#C8A97E]' : 'text-[var(--text-primary)]'
                        }`}
                      />
                      <span className="truncate font-display text-[11px] font-bold leading-tight text-[var(--text-primary)] lg:text-[12px] [@media(max-height:460px)]:text-[9.5px]">
                        {card.name}
                      </span>
                    </div>

                    <p className="text-[9px] font-medium leading-snug text-[var(--text-secondary)] lg:text-[10px] [@media(max-height:460px)]:text-[8px] [@media(max-height:460px)]:leading-tight">
                      {card.shortEffect}
                    </p>

                    {/* Mini Owner Reference Strip (Unit Penyerang) */}
                    {cardActor && (
                      <div className="mt-1 flex items-center gap-1 border-t border-[var(--border-subtle)] pt-1">
                        <div className="h-4 w-4 shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-elevated)]">
                          <CharacterArt
                            src={cardActor.portrait}
                            fallbackSrc={cardActor.fallbackPortrait}
                            alt={cardActor.name}
                            name={cardActor.name}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <span className="truncate text-[9px] font-semibold text-[#0184FF]">
                          {cardActor.name.split(' ')[0]}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pojok Kanan Bawah: Indikator Sisa AP + END TURN Tegas */}
        <div className="flex shrink-0 items-center gap-2">
          {!isSetup && (
            <div className="flex flex-col items-end gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1">
              <div className="flex items-center gap-1 text-[11px] font-bold tabular-nums [@media(max-height:520px)]:text-[10px]">
                <Zap className="h-3.5 w-3.5 text-[#C8A97E]" />
                <span>
                  {battle.playerAp}/{battle.roundMaxAp} AP
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: Math.max(battle.roundMaxAp, battle.playerAp) }).map(
                  (_, i) => (
                    <span
                      key={`dock-ap-${i}`}
                      className={`h-1.5 w-2.5 rounded-[1px] ${
                        i < battle.playerAp ? 'bg-[#0184FF]' : 'bg-[var(--border-subtle)]'
                      }`}
                    />
                  )
                )}
              </div>
            </div>
          )}

          {isSetup ? (
            <button
              type="button"
              onClick={handleConfirmSetup}
              className="flex h-[54px] -skew-x-6 cursor-pointer items-center justify-center rounded-[2px] bg-[#0184FF] px-4 font-display text-[12.5px] font-bold text-white transition hover:brightness-110 active:scale-[0.97] sm:h-[62px] [@media(max-height:520px)]:h-[44px]"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5">
                <Play className="h-3.5 w-3.5" />
                MULAI DUEL
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onClick={handleEndTurn}
              className="flex h-[54px] -skew-x-6 cursor-pointer flex-col items-center justify-center rounded-[2px] bg-[var(--cta-bg)] px-3.5 text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:h-[62px] sm:px-5 [@media(max-height:520px)]:h-[44px] [@media(max-height:520px)]:px-3"
            >
              <span className="skew-x-6 font-display text-[12.5px] font-bold tracking-wide sm:text-[13.5px] [@media(max-height:520px)]:text-[11px]">
                END TURN
              </span>
              <span className="skew-x-6 text-[9px] opacity-75">
                {isPlayerTurn ? 'Akhiri giliran' : 'Musuh beraksi'}
              </span>
            </button>
          )}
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
                <h3 className="font-display text-[17px] font-bold">Log Rush Break</h3>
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
