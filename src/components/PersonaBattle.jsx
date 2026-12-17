import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Clock,
  Crosshair,
  HelpCircle,
  Layers,
  Play,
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
import {
  advanceToNextPlayerRound,
  advanceToPvpPlayerTurn,
  applyRemoteRushAction,
  applyRemoteRushSetupReady,
  buildCharacterDeckCards,
  confirmLocalPvpSetupReady,
  confirmRushFormation,
  createRushBreakPvpState,
  createRushBreakState,
  executeCharacterDeckCard,
  performAiNightmareSwap,
  performRushSwapCard,
  resolveEnemyStep,
  selectPlayerActor,
  startEnemyRushTurn,
  startPvpOpponentTurn,
  swapRushFormationSlots,
} from '../engine/personaBattleEngine.js';
import { DUEL_REWARD_AI_SHARDS, DUEL_REWARD_PVP_SHARDS } from '../engine/gachaEngine.js';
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

function getCardVisualMeta(card, unit) {
  if (card.kind === 'ULTIMATE') {
    return {
      icon: Sparkles,
      badgeBg: card.ready
        ? 'bg-[#C8A97E] text-[#111317] border-[#C8A97E]'
        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
      accentBorder: card.ready ? 'border-[#C8A97E]' : 'border-[var(--border-subtle)]',
      tagText: card.ready ? 'ULT READY' : `ULT ${unit?.ultimateGauge || 0}%`,
    };
  }
  if (card.kind === 'SWAP') {
    return {
      icon: Repeat,
      badgeBg: 'bg-[#6BA384] text-[#111317] border-[#6BA384]',
      accentBorder: 'border-[#6BA384]',
      tagText: '1 MORE!',
    };
  }
  if (card.kind === 'BASIC') {
    const basicIcon =
      unit?.roleClass === 'executor'
        ? Skull
        : unit?.roleClass === 'vanguard'
          ? Shield
          : unit?.roleClass === 'tactician'
            ? Crosshair
            : unit?.roleClass === 'support'
              ? Sparkles
              : Swords;
    return {
      icon: basicIcon,
      badgeBg: 'bg-[#6BA384]/15 text-[#6BA384] border-[#6BA384]/40',
      accentBorder: 'border-[#6BA384]/45',
      tagText: 'BASIC · +1 AE',
    };
  }
  return {
    icon: Layers,
    badgeBg: 'bg-[#0184FF]/15 text-[#0184FF] border-[#0184FF]/40',
    accentBorder: 'border-[#0184FF]/50',
    tagText: 'SKILL',
  };
}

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
  mode = 'solo',
  pvpRole = 'host',
  roomCode = '',
  opponentName = 'Lawan',
  playerCharIds = [],
  opponentCharIds = [],
  opponentSkins = {},
  ownedCharacterIds = [],
  aiDifficulty = 'normal',
  playerProfile = null,
  opponentReconnecting = false,
  opponentLeft = false,
  onSendPvpEvent,
  onRegisterPvpHandler,
  onOpenGuide,
  onMatchRecorded,
  onBackToMenu,
}) {
  const isPvp = mode === 'pvp';
  const effectiveOwnedIds =
    ownedCharacterIds.length > 0
      ? ownedCharacterIds
      : playerProfile?.ownedCharacters || [];

  const [battle, setBattle] = useState(() =>
    isPvp
      ? createRushBreakPvpState({
          localIds: playerCharIds,
          opponentIds: opponentCharIds,
          localRole: pvpRole,
          localName: playerProfile?.username || 'Kamu',
          opponentName,
          localSkins: playerProfile?.equippedSkins || {},
          opponentSkins,
          localOwnedIds: effectiveOwnedIds,
        })
      : createRushBreakState(
          playerCharIds,
          aiDifficulty,
          playerProfile?.equippedSkins || {},
          effectiveOwnedIds
        )
  );
  const [setupSwapSlot, setSetupSwapSlot] = useState(null);
  const [selectedCardKind, setSelectedCardKind] = useState(null); // 'BASIC' | 'SKILL' | 'ULTIMATE'
  const [swapMode, setSwapMode] = useState(false);
  const [actingUid, setActingUid] = useState(null);
  const [focusDuel, setFocusDuel] = useState(null); // { attackerUid, targetUids }
  const [meleeLungeUid, setMeleeLungeUid] = useState(null);
  const [hitUid, setHitUid] = useState(null);
  const [projectile, setProjectile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(45);
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [bannerFlash, setBannerFlash] = useState('');
  const [actionFeed, setActionFeed] = useState(
    isPvp
      ? `PvP Rush Break 5v5 vs ${opponentName} · Atur formasi lalu tekan Mulai Duel`
      : 'Setup Formasi 5v5 · Tap 2 unit di kiri untuk tukar Baris Depan & Belakang'
  );
  const [turnTransition, setTurnTransition] = useState(null);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const runTokenRef = useRef(0);
  const recordedMatchRef = useRef(false);
  const pvpQueueRef = useRef(Promise.resolve());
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
  const activeActor =
    battle.playerUnits.find((u) => u.uid === battle.selectedActorUid && u.alive) ||
    battle.playerUnits.find((u) => u.alive && !u.hasActed) ||
    null;
  const isOneMoreForActor = Boolean(
    activeActor && battle.oneMoreUid && battle.oneMoreUid === activeActor.uid
  );
  const actorDeck = activeActor
    ? buildCharacterDeckCards(activeActor, isOneMoreForActor)
    : [];
  const selectedCard = actorDeck.find((c) => c.kind === selectedCardKind) || null;
  const needsEnemyTarget = Boolean(
    isPlayerTurn && !swapMode && selectedCard && selectedCard.targetRule === 'enemy'
  );
  const instantReadyToConfirm = Boolean(
    isPlayerTurn && !swapMode && selectedCard && selectedCard.targetRule === 'instant'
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
      mode: isPvp ? 'pvp' : 'solo',
      aiDifficulty: isPvp ? 'pvp' : battle.aiDifficulty,
      usedOgChar: true,
      ultimatesUsed: 0,
      opponentName: isPvp ? opponentName : `Rush Break (${battle.aiDifficulty})`,
      rounds: battle.round,
      playerTeamIds: battle.playerUnits.map((u) => u.id),
    }).then((result) => {
      const updatedPlayer = result?.player || (result?.id && result?.username ? result : null);
      if (updatedPlayer) onMatchRecorded?.(updatedPlayer);
    });
  }, [
    battle.phase,
    battle.winner,
    battle.aiDifficulty,
    battle.round,
    battle.playerUnits,
    isPvp,
    opponentName,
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

    if (
      cardCategory !== 'attack' &&
      cardCategory !== 'aoe_attack' &&
      cardCategory !== 'ultimate'
    ) {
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

  const runEnemyTurnSequence = async (startingState, token) => {
    setIsBusy(true);
    let working = startEnemyRushTurn(startingState);
    setBattle(working);
    setActionFeed('Giliran Tim Pemain berakhir — Tim Musuh bergerak');
    triggerTurnTransition('GILIRAN MUSUH', 'ai');
    await sleep(560);
    if (runTokenRef.current !== token) return;

    const enemyOrder = working.enemyUnits.filter((u) => u.alive).map((u) => u.uid);

    for (const enemyUid of enemyOrder) {
      if (runTokenRef.current !== token) return;
      if (working.phase === 'FINISHED') break;

      setActingUid(enemyUid);
      await sleep(160);
      if (runTokenRef.current !== token) return;

      const stepRes = resolveEnemyStep(working, enemyUid);
      if (stepRes.isUltimate && stepRes.actor && !stepRes.skipped) {
        setUltimateCutIn({
          character: stepRes.actor,
          actorLabel:
            working.aiDifficulty === 'nightmare' ? 'NIGHTMARE ULTIMATE' : 'ENEMY ULTIMATE',
          key: `rb-ai-ult-${Date.now()}`,
        });
        playSfx('ultimate_cutin');
        triggerHeavyHaptic();
        await sleep(2200);
        if (runTokenRef.current !== token) return;
        setUltimateCutIn(null);
      }

      if (stepRes.animMeta && !stepRes.skipped) {
        await playUnitAttackMotion(stepRes.animMeta, token, () => {
          working = stepRes.state;
          playSfx(stepRes.sfx || 'attack_slash');
          if (stepRes.actionFeed) setActionFeed(stepRes.actionFeed);
          if (stepRes.executedUids?.length > 0) {
            triggerBanner('EXECUTION INSTINCT — EXECUTE! INSTANT KO!');
            triggerHeavyHaptic();
          }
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

      // Nightmare AI: 1 MORE! -> Swap Card ke rekan AI ber-ATK tertinggi (+20% DMG)
      if (
        stepRes.triggeredBreak &&
        working.aiDifficulty === 'nightmare' &&
        working.phase !== 'FINISHED' &&
        working.enemyOneMoreUid === enemyUid
      ) {
        await sleep(260);
        if (runTokenRef.current !== token) return;
        const swapRes = performAiNightmareSwap(working, enemyUid);
        if (swapRes.ok) {
          working = swapRes.state;
          playSfx('card_pick');
          triggerBanner(swapRes.actionFeed);
          if (swapRes.actionFeed) setActionFeed(swapRes.actionFeed);
          spawnPopups(swapRes.events);
          setBattle(working);
          await sleep(320);
          if (runTokenRef.current !== token) return;

          const followRes = resolveEnemyStep(working, swapRes.recipientUid, {
            isOneMoreFollowUp: true,
          });
          if (followRes.isUltimate && followRes.actor && !followRes.skipped) {
            setUltimateCutIn({
              character: followRes.actor,
              actorLabel: 'NIGHTMARE ULTIMATE',
              key: `rb-ai-ult-f-${Date.now()}`,
            });
            playSfx('ultimate_cutin');
            triggerHeavyHaptic();
            await sleep(2200);
            if (runTokenRef.current !== token) return;
            setUltimateCutIn(null);
          }
          if (followRes.animMeta && !followRes.skipped) {
            await playUnitAttackMotion(followRes.animMeta, token, () => {
              working = followRes.state;
              playSfx(followRes.sfx || 'attack_slash');
              if (followRes.actionFeed) setActionFeed(followRes.actionFeed);
              spawnPopups(followRes.events);
              setBattle(working);
            });
            if (runTokenRef.current !== token) return;
          }
        }
      }

      await sleep(stepRes.skipped ? 220 : 250);
    }

    if (runTokenRef.current !== token) return;
    setActingUid(null);
    setFocusDuel(null);

    if (working.phase !== 'FINISHED') {
      working = advanceToNextPlayerRound(working);
      playSfx('card_pick');
      setBattle(working);
      setActionFeed(
        `Ronde ${working.round} (+2 AE → ${working.playerAe}/${working.maxAe} AE) · Pilih unit untuk beraksi`
      );
      triggerTurnTransition('GILIRAN KAMU', 'player');
    }
    setIsBusy(false);
  };

  const handleSetupUnitTap = (slotIdx) => {
    if (!isSetup || isBusy || (isPvp && battle.localSetupReady)) return;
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
    if (isPvp && battle.localSetupReady) return;
    playSfx('card_drop');
    setSetupSwapSlot(null);
    if (isPvp) {
      const next = confirmLocalPvpSetupReady(battleRef.current);
      setBattle(next);
      onSendPvpEvent?.('rb_setup_ready', {
        slotCharIds: next.playerUnits.map((u) => u.id),
      });
      if (next.phase === 'ACTIVE') {
        setTurnSecondsLeft(45);
        const myFirst = next.activeSide === 'player';
        setActionFeed(
          myFirst
            ? `Ronde 1 dimulai (${next.playerAe}/${next.maxAe} AE) — Giliranmu dahulu!`
            : `Ronde 1 dimulai — Menunggu giliran ${opponentName}`
        );
        triggerTurnTransition(myFirst ? 'GILIRAN KAMU' : 'GILIRAN LAWAN', myFirst ? 'player' : 'ai');
      } else {
        setActionFeed(`Formasi terkunci — menunggu ${opponentName} menekan Mulai Duel...`);
      }
      return;
    }
    setBattle((prev) => confirmRushFormation(prev));
    setActionFeed('Ronde 1 dimulai (3/6 AE) — Bebas pilih unit & mainkan kartu');
    triggerTurnTransition('GILIRAN KAMU', 'player');
  };

  const handlePlayerUnitClick = (unit) => {
    if (isSetup) {
      handleSetupUnitTap(unit.slot);
      return;
    }
    if (!isPlayerTurn || isBusy || !unit.alive) return;

    if (swapMode && battle.oneMoreUid) {
      if (unit.uid === battle.oneMoreUid) {
        setSwapMode(false);
        return;
      }
      const senderUnit = battle.playerUnits.find((u) => u.uid === battle.oneMoreUid);
      const res = performRushSwapCard(battle, unit.uid);
      if (!res.ok) {
        triggerBanner(res.error);
        return;
      }
      playSfx('card_pick');
      setSwapMode(false);
      setSelectedCardKind(null);
      if (res.actionFeed) setActionFeed(res.actionFeed);
      spawnPopups(res.events);
      triggerBanner(`SWAP → ${unit.name.split(' ')[0]} (+20% DMG/SHD)!`);
      setBattle(res.state);
      if (isPvp) {
        onSendPvpEvent?.('rb_play_action', {
          actorId: senderUnit?.id || null,
          actorUid: senderUnit?.uid || battle.oneMoreUid,
          actionType: 'swap',
          targetId: unit.id,
          targetUid: unit.uid,
          recipientUid: unit.uid,
          aeAfter: res.state.playerAe,
        });
      }
      return;
    }

    if (battle.oneMoreUid && unit.uid !== battle.oneMoreUid) {
      triggerBanner('1 MORE! aktif — selesaikan aksi atau pakai Swap Card!');
      playSfx('tab_switch');
      return;
    }

    if (unit.hasActed && battle.oneMoreUid !== unit.uid) {
      triggerBanner(`${unit.name.split(' ')[0]} sudah beraksi ronde ini.`);
      playSfx('tab_switch');
      return;
    }

    playSfx('tab_switch');
    setSelectedCardKind(null);
    setBattle((prev) => selectPlayerActor(prev, unit.uid));
  };

  const executeCardPlay = async (card, targetEnemyUid = null) => {
    if (!card || !activeActor || !isPlayerTurn || isBusy) return;
    if (card.kind === 'ULTIMATE' && (activeActor.ultimateGauge || 0) < 100) {
      triggerBanner('Ultimate Gauge belum 100%!');
      playSfx('tab_switch');
      return;
    }
    if (card.cost > 0 && battleRef.current.playerAe < card.cost) {
      triggerBanner(`AE tidak cukup! Butuh ${card.cost} AE (pakai Basic Attack +1 AE).`);
      playSfx('tab_switch');
      return;
    }

    setSelectedCardKind(null);
    setSwapMode(false);
    setIsBusy(true);
    const token = ++runTokenRef.current;

    if (card.kind === 'ULTIMATE') {
      setUltimateCutIn({
        character: activeActor,
        actorLabel: 'RUSH BREAK ULTIMATE',
        key: `rb-ult-${Date.now()}`,
      });
      playSfx('ultimate_cutin');
      triggerHeavyHaptic();
      await sleep(2200);
      if (runTokenRef.current !== token) return;
      setUltimateCutIn(null);
    }

    const res = executeCharacterDeckCard(
      battleRef.current,
      activeActor.uid,
      card.kind,
      targetEnemyUid
    );
    if (!res.ok) {
      setIsBusy(false);
      triggerBanner(res.error || 'Aksi gagal.');
      return;
    }

    if (isPvp) {
      const targetUnitObj = res.resolvedTargetUid
        ? battleRef.current.enemyUnits.find((u) => u.uid === res.resolvedTargetUid)
        : null;
      onSendPvpEvent?.('rb_play_action', {
        actorId: activeActor.id,
        actorUid: activeActor.uid,
        actionType: card.kind.toLowerCase(),
        targetId: targetUnitObj?.id || null,
        targetUid: res.resolvedTargetUid || null,
        aeAfter: res.state.playerAe,
        triggeredBreak: res.triggeredBreak,
        executedUids: res.executedUids || [],
      });
      setTurnSecondsLeft(45);
    }

    let latestState = res.state;
    await playUnitAttackMotion(res.animMeta, token, () => {
      playSfx(res.sfx || 'card_drop');
      if (res.actionFeed) setActionFeed(res.actionFeed);
      if (res.executedUids?.length > 0) {
        triggerBanner('EXECUTION INSTINCT — EXECUTE! INSTANT KO!');
        triggerHeavyHaptic();
      } else if (res.triggeredBreak) {
        triggerBanner('BREAK!! STUN 1 GILIRAN · 1 MORE! (Swap Card Terbuka)');
        triggerHeavyHaptic();
      }
      spawnPopups(res.events);
      setBattle(res.state);
    });
    if (runTokenRef.current !== token) return;

    if (res.allPlayerActed) {
      await sleep(320);
      if (runTokenRef.current !== token) return;
      if (isPvp) {
        const incrementRound = latestState.pvpRole === 'guest';
        const nextOpp = startPvpOpponentTurn(latestState, incrementRound);
        setBattle(nextOpp);
        setTurnSecondsLeft(45);
        setActionFeed(`Semua unit selesai — Giliran ${opponentName}`);
        triggerTurnTransition('GILIRAN LAWAN', 'ai');
        onSendPvpEvent?.('rb_end_turn', { incrementRound });
        setIsBusy(false);
        return;
      }
      await runEnemyTurnSequence(latestState, token);
      return;
    }

    setIsBusy(false);
  };

  const handleCardClick = (card) => {
    if (!isPlayerTurn || isBusy || !activeActor) return;
    if (card.kind === 'ULTIMATE' && !card.ready) {
      triggerBanner(`Ultimate ${activeActor.name.split(' ')[0]} baru ${activeActor.ultimateGauge}%!`);
      playSfx('tab_switch');
      return;
    }
    if (card.cost > 0 && battle.playerAe < card.cost) {
      triggerBanner(`AE kurang! Butuh ${card.cost} AE (pakai Basic Attack untuk +1 AE).`);
      playSfx('tab_switch');
      return;
    }

    if (card.kind === 'SWAP') {
      playSfx('tab_switch');
      setSelectedCardKind(null);
      setSwapMode((prev) => !prev);
      return;
    }

    setSwapMode(false);
    if (selectedCardKind === card.kind) {
      if (card.targetRule === 'instant') {
        executeCardPlay(card, null);
      } else {
        playSfx('tab_switch');
        setSelectedCardKind(null);
      }
      return;
    }

    playSfx('card_pick');
    setSelectedCardKind(card.kind);
  };

  const handleEnemyClick = (enemy) => {
    if (!enemy?.alive || !isPlayerTurn || isBusy) return;
    if (!selectedCard || selectedCard.targetRule !== 'enemy') {
      triggerBanner('Pilih Basic Attack atau Skill dari kotak DECK dahulu.');
      playSfx('tab_switch');
      return;
    }
    executeCardPlay(selectedCard, enemy.uid);
  };

  const handleEndTurn = async (autoTimeout = false) => {
    const curr = battleRef.current;
    if (curr.phase !== 'ACTIVE' || curr.activeSide !== 'player') return;
    if (!autoTimeout && isBusy) return;
    playSfx('tab_switch');
    setSelectedCardKind(null);
    setSwapMode(false);
    if (isPvp) {
      const incrementRound = curr.pvpRole === 'guest';
      const nextOpp = startPvpOpponentTurn(curr, incrementRound);
      setBattle(nextOpp);
      setTurnSecondsLeft(45);
      setActionFeed(
        autoTimeout
          ? `Waktu habis (45d) — Giliran beralih ke ${opponentName}`
          : `Giliran berakhir — menunggu aksi ${opponentName}`
      );
      triggerTurnTransition('GILIRAN LAWAN', 'ai');
      onSendPvpEvent?.('rb_end_turn', { incrementRound });
      return;
    }
    const token = ++runTokenRef.current;
    await runEnemyTurnSequence(curr, token);
  };

  // Sinkronisasi PvP Realtime: rb_setup_ready, rb_play_action, rb_end_turn
  useEffect(() => {
    if (!isPvp || !onRegisterPvpHandler) return undefined;
    const handler = (msg) => {
      const { type, payload } = msg || {};
      if (!type) return;

      if (type === 'rb_setup_ready') {
        const next = applyRemoteRushSetupReady(battleRef.current, payload?.slotCharIds);
        setBattle(next);
        if (next.phase === 'ACTIVE') {
          setTurnSecondsLeft(45);
          const myFirst = next.activeSide === 'player';
          setActionFeed(
            myFirst
              ? `Ronde 1 dimulai (${next.playerAe}/${next.maxAe} AE) — Giliranmu dahulu!`
              : `Ronde 1 dimulai — Menunggu giliran ${opponentName}`
          );
          triggerTurnTransition(myFirst ? 'GILIRAN KAMU' : 'GILIRAN LAWAN', myFirst ? 'player' : 'ai');
        } else {
          setActionFeed(`${opponentName} siap! Tekan Mulai Duel untuk masuk Ronde 1.`);
        }
        return;
      }

      if (type === 'rb_play_action' || type === 'rb_end_turn') {
        pvpQueueRef.current = pvpQueueRef.current.then(async () => {
          const token = runTokenRef.current;
          if (type === 'rb_play_action') {
            const preRes = applyRemoteRushAction(battleRef.current, payload);
            if (!preRes.ok) return;

            if (preRes.isUltimate && preRes.actor) {
              setUltimateCutIn({
                character: preRes.actor,
                actorLabel: `${opponentName.toUpperCase()} ULTIMATE`,
                key: `rb-pvp-ult-${Date.now()}`,
              });
              playSfx('ultimate_cutin');
              triggerHeavyHaptic();
              await sleep(2200);
              if (runTokenRef.current !== token) return;
              setUltimateCutIn(null);
            }

            if (preRes.isSwap || !preRes.animMeta) {
              playSfx(preRes.sfx || 'card_pick');
              if (preRes.actionFeed) setActionFeed(preRes.actionFeed);
              spawnPopups(preRes.events);
              triggerBanner(preRes.actionFeed);
              setBattle(preRes.state);
              setTurnSecondsLeft(45);
            } else {
              setIsBusy(true);
              await playUnitAttackMotion(preRes.animMeta, token, () => {
                playSfx(preRes.sfx || 'attack_slash');
                if (preRes.actionFeed) setActionFeed(preRes.actionFeed);
                if (preRes.executedUids?.length > 0) {
                  triggerBanner('EXECUTION INSTINCT — EXECUTE! INSTANT KO!');
                  triggerHeavyHaptic();
                } else if (preRes.triggeredBreak) {
                  triggerBanner(`${opponentName} memicu BREAK!! 1 MORE!`);
                  triggerHeavyHaptic();
                }
                spawnPopups(preRes.events);
                setBattle(preRes.state);
              });
              if (runTokenRef.current !== token) return;
              setIsBusy(false);
              setTurnSecondsLeft(45);
            }
          } else if (type === 'rb_end_turn') {
            const nextPlayerState = advanceToPvpPlayerTurn(battleRef.current, payload);
            playSfx('card_pick');
            setBattle(nextPlayerState);
            setTurnSecondsLeft(45);
            setActionFeed(
              payload?.incrementRound
                ? `Ronde ${nextPlayerState.round} (+2 AE → ${nextPlayerState.playerAe}/${nextPlayerState.maxAe} AE) · Giliranmu!`
                : `Giliranmu dimulai (${nextPlayerState.playerAe}/${nextPlayerState.maxAe} AE)!`
            );
            triggerTurnTransition('GILIRAN KAMU', 'player');
          }
        }).catch((err) => {
          console.error('[RushBreak PvP] Error memproses aksi lawan:', err);
          setIsBusy(false);
        });
      }
    };

    onRegisterPvpHandler(handler);
    return () => {
      onRegisterPvpHandler(null);
    };
  }, [isPvp, opponentName, onRegisterPvpHandler]);

  // Turn Timer 45 detik di mode PvP (auto End Turn jika habis pada giliran pemain)
  useEffect(() => {
    if (!isPvp || battle.phase !== 'ACTIVE') return undefined;
    const timer = window.setInterval(() => {
      setTurnSecondsLeft((prev) => {
        if (prev <= 1) {
          if (battleRef.current.activeSide === 'player' && !isBusy) {
            handleEndTurn(true);
          }
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPvp, battle.phase, battle.activeSide, isBusy]);

  // Tangani disconnect lawan di PvP -> layar kemenangan bersih
  useEffect(() => {
    if (!isPvp || !opponentLeft) return;
    setUltimateCutIn(null);
    setIsBusy(false);
    setBattle((prev) => {
      if (prev.phase === 'FINISHED') return prev;
      return {
        ...prev,
        phase: 'FINISHED',
        winner: 'player',
        victoryReason: 'disconnect',
        logs: [
          ...prev.logs,
          {
            id: `disc-${Date.now()}`,
            round: prev.round,
            tone: 'system',
            text: `${opponentName} terputus dari arena — Kemenangan PvP diberikan!`,
          },
        ],
      };
    });
  }, [isPvp, opponentLeft, opponentName]);

  const handleRestart = () => {
    runTokenRef.current += 1;
    recordedMatchRef.current = false;
    setUltimateCutIn(null);
    setSetupSwapSlot(null);
    setSelectedCardKind(null);
    setSwapMode(false);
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
              p.type === 'execute'
                ? 'border border-[#FCA5A5] bg-[#991B1B] text-white'
                : p.type === 'weak'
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
    const shieldPct = Math.max(
      0,
      Math.min(100, Math.round(((unit.shield || 0) / Math.max(1, unit.maxHp)) * 100))
    );
    const ultPct = Math.max(0, Math.min(100, unit.ultimateGauge || 0));
    const hpColorClass =
      hpPct > 55 ? 'bg-[#6BA384]' : hpPct > 25 ? 'bg-[#D9A441]' : 'bg-[#E05252]';
    const hpTextClass =
      hpPct > 55 ? 'text-[#6BA384]' : hpPct > 25 ? 'text-[#D9A441]' : 'text-[#E57373]';
    const isFocusAttacker = Boolean(focusDuel && focusDuel.attackerUid === unit.uid);
    const isFocusTarget = Boolean(
      focusDuel && Array.isArray(focusDuel.targetUids) && focusDuel.targetUids.includes(unit.uid)
    );
    const isDimmedForDuel = Boolean(
      focusDuel && !isFocusAttacker && !isFocusTarget && unit.alive
    );
    const isSelectedActor = Boolean(
      !focusDuel && isPlayerTurn && isPlayer && activeActor?.uid === unit.uid && unit.alive
    );
    const isSwapCandidate = Boolean(
      isPlayer &&
        swapMode &&
        battle.oneMoreUid &&
        unit.alive &&
        unit.uid !== battle.oneMoreUid
    );
    const isDone = Boolean(
      isPlayer && battle.phase === 'ACTIVE' && unit.alive && unit.hasActed && battle.oneMoreUid !== unit.uid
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
        : isSelectedActor
          ? '-translate-y-1.5 z-20'
          : '';

    const isBackline = slotIdx >= 2;
    const totalBreakPips = Math.max(1, unit.maxBreakPips || 4);

    return (
      <button
        key={unit.uid}
        type="button"
        disabled={!unit.alive}
        onClick={() => {
          if (isPlayer) handlePlayerUnitClick(unit);
          else handleEnemyClick(unit);
        }}
        className={`relative flex overflow-visible rounded-[2px] border p-1 text-left transition-all duration-150 ${
          isPlayer ? 'flex-row' : 'flex-row-reverse'
        } w-28 h-[112px] sm:w-32 sm:h-[124px] md:w-36 md:h-[136px] lg:w-40 lg:h-[146px] lg:p-1.5 xl:w-44 xl:h-[158px] [@media(min-height:661px)_and_(max-height:800px)]:w-32 [@media(min-height:661px)_and_(max-height:800px)]:h-[116px] [@media(min-height:521px)_and_(max-height:660px)]:w-28 [@media(min-height:521px)_and_(max-height:660px)]:h-[90px] ${
          isBackline
            ? '[@media(max-height:520px)]:h-[72px] [@media(max-height:520px)]:w-[86px] [@media(max-height:520px)]:p-0.5'
            : '[@media(max-height:520px)]:h-[84px] [@media(max-height:520px)]:w-[92px] [@media(max-height:520px)]:p-0.5'
        } gap-1 [@media(max-height:520px)]:gap-0.5 ${lungeClass} ${
          isHit ? 'animate-unit-hit' : ''
        } ${
          !unit.alive
            ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 opacity-35 grayscale'
            : isDimmedForDuel
              ? 'opacity-45 brightness-75 border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              : isFocusAttacker
                ? 'border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
                : isFocusTarget
                  ? 'border-[#E05252] bg-[var(--bg-surface)] ring-2 ring-[#E05252]'
                  : isSwapCandidate
                    ? 'cursor-pointer border-[#6BA384] bg-[var(--bg-surface)] ring-2 ring-[#6BA384]'
                    : isSwapSelected
                      ? 'cursor-pointer border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
                      : isSelectedActor
                        ? 'cursor-pointer border-[#0184FF] bg-[var(--bg-surface)] ring-2 ring-[#0184FF]'
                        : targetable
                          ? 'cursor-pointer border-[#C76D6D] bg-[var(--bg-surface)] ring-2 ring-[#C76D6D]'
                          : isActing
                            ? 'border-[#C8A97E] bg-[var(--bg-surface)] ring-2 ring-[#C8A97E]'
                            : unit.isBroken && unit.alive
                              ? 'border-[#C8A97E] bg-[var(--bg-surface)] ring-1 ring-[#C8A97E]/85'
                              : unit.breakPips === 1 && unit.alive
                                ? `${isDone ? 'opacity-75' : ''} ${
                                    isPlayer ? 'cursor-pointer ' : ''
                                  }border-[#F97316] bg-[var(--bg-surface)] ring-1 ring-[#F97316]/85`
                                : isDone
                                  ? 'opacity-60 border-[var(--border-subtle)] bg-[var(--bg-surface)]/85'
                                  : isPlayer
                                    ? 'cursor-pointer border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#0184FF]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/95'
        }`}
      >
        {renderPopupStack(popups)}

        {/* Badge ACTIVE / 1 MORE! / SWAP / BREAK! / DANGER / DONE */}
        {isSelectedActor && (
          <span
            className={`pointer-events-none absolute -top-2 left-1/2 z-30 -translate-x-1/2 rounded-[2px] px-1.5 py-0 font-display text-[8px] font-bold tracking-wider shadow-sm [@media(max-height:520px)]:text-[7px] ${
              battle.oneMoreUid === unit.uid
                ? 'bg-[#C8A97E] text-[#111317]'
                : 'bg-[#0184FF] text-white'
            }`}
          >
            {battle.oneMoreUid === unit.uid ? '1 MORE!' : 'ACTIVE'}
          </span>
        )}
        {!isSelectedActor && isSwapCandidate && (
          <span className="pointer-events-none absolute -top-2 left-1/2 z-30 -translate-x-1/2 rounded-[2px] bg-[#6BA384] px-1.5 py-0 font-display text-[8px] font-bold text-[#111317] [@media(max-height:520px)]:text-[7px]">
            SWAP +20%
          </span>
        )}
        {!isSelectedActor && !isSwapCandidate && unit.alive && unit.isBroken && (
          <span className="pointer-events-none absolute -top-2 left-1/2 z-30 -translate-x-1/2 rounded-[2px] bg-[#C8A97E] px-1.5 py-0 font-display text-[8px] font-bold tracking-wide text-[#111317] [@media(max-height:520px)]:text-[7px]">
            BREAK!
          </span>
        )}
        {!isSelectedActor && !isSwapCandidate && unit.alive && !unit.isBroken && unit.breakPips === 1 && (
          <span className="pointer-events-none absolute -top-2 left-1/2 z-30 -translate-x-1/2 rounded-[2px] bg-[#991B1B] px-1.5 py-0 font-display text-[8px] font-bold tracking-wide text-white [@media(max-height:520px)]:text-[7px]">
            DANGER
          </span>
        )}
        {isDone && !isSelectedActor && !isSwapCandidate && !unit.isBroken && unit.breakPips !== 1 && (
          <span className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded-[2px] bg-[var(--bg-elevated)] px-1.5 py-0 font-display text-[7.5px] font-bold text-[var(--text-secondary)] [@media(max-height:520px)]:text-[6.5px]">
            DONE
          </span>
        )}

        {/* Kolom Potret + Nama & HP Singkat di Sudut Bawah */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-[2px] bg-[var(--bg-canvas)]">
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
              <span className="-rotate-6 rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-display text-[8.5px] font-bold text-[#111317] [@media(max-height:520px)]:text-[7px]">
                BREAK · STUN
              </span>
            </div>
          )}

          {/* Badge Ult % / Swap (Tim Pemain) atau SERANG (Musuh Targetable) di sudut atas luar */}
          {isPlayer && unit.alive && (
            unit.swapBuffPct > 0 ? (
              <span className="pointer-events-none absolute left-0.5 top-0.5 rounded-[2px] bg-[#6BA384] px-1 py-0 text-[7.5px] font-bold tabular-nums text-[#111317] [@media(max-height:520px)]:text-[6.5px]">
                +{unit.swapBuffPct}%
              </span>
            ) : ultPct >= 100 ? (
              <span className="pointer-events-none absolute left-0.5 top-0.5 rounded-[2px] bg-[#C8A97E] px-1 py-0 text-[7.5px] font-bold text-[#111317] [@media(max-height:520px)]:text-[6.5px]">
                ULT
              </span>
            ) : (
              <span className="pointer-events-none absolute left-0.5 top-0.5 rounded-[2px] bg-[#111317]/85 px-1 py-0 text-[7.5px] font-bold tabular-nums text-[#8AB4E8] [@media(max-height:520px)]:text-[6.5px]">
                {ultPct}%
              </span>
            )
          )}

          {targetable && (
            <span className="pointer-events-none absolute right-0.5 top-0.5 inline-flex items-center gap-0.5 rounded-[2px] bg-[#C76D6D] px-1 py-0 text-[7.5px] font-bold text-white [@media(max-height:520px)]:text-[6.5px]">
              <Crosshair className="h-2.5 w-2.5 [@media(max-height:520px)]:h-2 [@media(max-height:520px)]:w-2" />
              SERANG
            </span>
          )}

          {unit.shield > 0 && unit.alive && (
            <span className="pointer-events-none absolute bottom-[17px] left-0.5 rounded-[1px] bg-[#111317]/90 px-1 py-0 text-[7.5px] font-bold tabular-nums text-[#38BDF8] sm:bottom-[19px] [@media(max-height:520px)]:bottom-[14px] [@media(max-height:520px)]:text-[6.5px]">
              +{unit.shield}
            </span>
          )}

          {isSwapSelected && (
            <span className="pointer-events-none absolute inset-x-0 bottom-[16px] bg-[#0184FF] py-0 text-center text-[7.5px] font-bold text-white sm:bottom-[18px] [@media(max-height:520px)]:bottom-[13px] [@media(max-height:520px)]:text-[6.5px]">
              PINDAH
            </span>
          )}

          {/* Overlay Bawah Ringkas: Nama Pendek & Angka HP */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-[#111317]/88 px-1 py-[1px] sm:px-1.5 sm:py-0.5">
            <span className="min-w-0 truncate font-display text-[9.5px] font-bold leading-tight text-[#ECEEF2] sm:text-[10.5px] [@media(max-height:520px)]:text-[8px]">
              {unit.name.split(' ')[0]}
            </span>
            <span
              className={`shrink-0 text-[9px] font-bold leading-tight tabular-nums sm:text-[10px] [@media(max-height:520px)]:text-[7.5px] ${hpTextClass}`}
            >
              {unit.hp}
            </span>
          </div>
        </div>

        {/* Strip Indikator Vertikal (HP · Shield · Break Pips) menghadap tengah arena */}
        <div
          className={`flex h-full shrink-0 items-stretch gap-[2px] ${
            isPlayer ? 'flex-row' : 'flex-row-reverse'
          } ${
            unit.shield > 0 && unit.alive
              ? 'w-[18px] sm:w-[21px] [@media(max-height:520px)]:w-[16px]'
              : 'w-[13px] sm:w-[16px] [@media(max-height:520px)]:w-[12px]'
          }`}
        >
          {/* 1. HP Bar Vertikal (bawah -> atas) */}
          <div className="flex h-full w-[4px] flex-col justify-end overflow-hidden rounded-[1px] bg-[var(--bg-elevated)] sm:w-[5px] [@media(max-height:520px)]:w-[3.5px]">
            <div
              className={`w-full transition-all duration-300 ${hpColorClass}`}
              style={{ height: `${hpPct}%` }}
            />
          </div>

          {/* 2. Shield Bar Vertikal (muncul saat shield > 0) */}
          {unit.shield > 0 && unit.alive && (
            <div className="flex h-full w-[3px] flex-col justify-end overflow-hidden rounded-[1px] bg-[#38BDF8]/20 sm:w-[4px] [@media(max-height:520px)]:w-[3px]">
              <div
                className="w-full bg-[#38BDF8] transition-all duration-300"
                style={{ height: `${shieldPct}%` }}
              />
            </div>
          )}

          {/* 3. Break Pips Vertikal (atas -> bawah) */}
          <div className="flex h-full min-w-0 flex-1 flex-col justify-between gap-[2px]">
            {Array.from({ length: totalBreakPips }).map((_, idx) => {
              const intact = unit.alive && !unit.isBroken && idx < unit.breakPips;
              const isDanger = unit.alive && !unit.isBroken && unit.breakPips === 1;
              const isWarn = unit.alive && !unit.isBroken && unit.breakPips === 2;
              return (
                <span
                  key={`vbrk-${unit.uid}-${idx}`}
                  className={`w-full flex-1 rounded-[1px] border transition-colors ${
                    !unit.alive
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-25'
                      : unit.isBroken
                        ? 'border-dashed border-[#E05252]/65 bg-[#991B1B]/25'
                        : intact
                          ? isDanger
                            ? 'animate-pulse border-[#FB923C] bg-[#F97316]'
                            : isWarn
                              ? 'border-[#C8A97E] bg-[#C8A97E]'
                              : 'border-[#ECEEF2]/90 bg-[#ECEEF2]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-30'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </button>
    );
  };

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
          1. HEADER ATAS: TURN STATUS (KIRI) | RUSH BREAK (TENGAH) | AE ORBS + UTIL (KANAN)
         ================================================================ */}
      <header className="relative z-20 flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 backdrop-blur-sm sm:h-10 sm:px-4 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:px-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <span className="rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-bold tabular-nums">
            R{battle.round}
          </span>
          {battle.aiDifficulty === 'nightmare' && (
            <span className="rounded-[2px] border border-[#C76D6D]/60 bg-[#991B1B] px-2 py-0.5 font-display text-[10px] font-bold tracking-wider text-white">
              NIGHTMARE
            </span>
          )}
          {isPvp && (
            <span className="hidden rounded-[2px] border border-[#0184FF]/40 bg-[#0184FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#0184FF] sm:inline-flex">
              PvP · {roomCode || 'LIVE'}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-0.5 font-display text-[10.5px] font-bold tracking-wide ${
              isSetup
                ? 'bg-[#C8A97E] text-[#111317]'
                : isPlayerTurn
                  ? 'bg-[#0184FF] text-white'
                  : 'bg-[#C76D6D] text-white'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isSetup ? 'bg-[#111317]' : 'bg-white'}`} />
            {isSetup
              ? isPvp && battle.localSetupReady
                ? 'MENUNGGU LAWAN'
                : 'SETUP 5v5'
              : isPlayerTurn
                ? 'GILIRAN KAMU'
                : isPvp
                  ? `GILIRAN ${opponentName.toUpperCase()}`
                  : 'GILIRAN MUSUH'}
          </span>
          {isPvp && battle.phase === 'ACTIVE' && (
            <span
              className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                turnSecondsLeft <= 10
                  ? 'bg-[#991B1B] text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              <Clock className="h-3 w-3" />
              {turnSecondsLeft}s
            </span>
          )}
        </div>

        {/* Tab Menonjol RUSH BREAK */}
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2">
          <div className="flex items-center gap-1.5 rounded-b-[4px] border border-t-0 border-[#C8A97E]/50 bg-[var(--bg-elevated)] px-4 py-1 shadow-sm [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-0.5">
            <Zap className="h-3 w-3 text-[#C8A97E]" />
            <span className="font-display text-[11.5px] font-bold tracking-wider text-[var(--text-primary)] sm:text-[12.5px] [@media(max-height:520px)]:text-[10.5px]">
              RUSH BREAK
            </span>
          </div>
        </div>

        {/* Kanan: Team AE Bar + Orbs + Codex, Log, Mute, Exit */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10.5px] font-bold tabular-nums">
            <Zap className="h-3 w-3 text-[#0184FF]" />
            <span>
              {battle.playerAe}/{battle.maxAe} AE
            </span>
            <span className="hidden items-center gap-0.5 sm:inline-flex">
              {Array.from({ length: battle.maxAe }).map((_, idx) => (
                <span
                  key={`hdr-ae-${idx}`}
                  className={`h-2 w-2 rounded-full border ${
                    idx < battle.playerAe
                      ? 'border-[#0184FF] bg-[#0184FF]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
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

      {isPvp && opponentReconnecting && !opponentLeft && battle.phase !== 'FINISHED' && (
        <div className="pointer-events-none absolute left-1/2 top-11 z-40 -translate-x-1/2 rounded-[2px] border border-[#C8A97E] bg-[#181B21]/95 px-3 py-1 text-[11px] font-semibold text-[#C8A97E] shadow-lg">
          Koneksi {opponentName} terganggu — mencoba menyambung ulang...
        </div>
      )}

      {/* ================================================================
          2. ARENA 2D SIDE-VIEW 5v5
         ================================================================ */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-between gap-2 px-3 py-1 sm:px-6 lg:px-10 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-0.5">
        {/* Banner Notice di Atas Tengah */}
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center">
          {bannerFlash ? (
            <div className="rounded-[2px] bg-[#C8A97E] px-3 py-0.5 font-display text-[11px] font-bold text-[#111317] shadow-md">
              {bannerFlash}
            </div>
          ) : swapMode ? (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-[2px] bg-[#6BA384] px-3 py-0.5 font-display text-[11px] font-bold text-[#111317] shadow-sm">
              <Repeat className="h-3 w-3" />
              <span>Ketuk rekan tim di kiri untuk oper 1 MORE! (+20% DMG/SHD)</span>
              <button
                type="button"
                onClick={() => setSwapMode(false)}
                className="cursor-pointer rounded-[2px] bg-black/15 px-1.5 py-0 text-[10px]"
              >
                Batal
              </button>
            </div>
          ) : needsEnemyTarget ? (
            <div className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#C76D6D] px-3 py-0.5 font-display text-[11px] font-bold text-white shadow-sm">
              <Crosshair className="h-3 w-3" />
              <span>
                {activeActor?.name.split(' ')[0]} · Tap musuh di kanan untuk {selectedCard?.name}
              </span>
            </div>
          ) : null}
        </div>

        {/* SISI KIRI (TIM PEMAIN: 3 BELAKANG KIRI + 2 DEPAN) */}
        <section className="flex items-center gap-2.5 sm:gap-4 lg:gap-6 [@media(max-height:520px)]:gap-1.5">
          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-semibold text-[var(--text-secondary)] [@media(max-height:520px)]:text-[8px] [@media(max-height:520px)]:leading-none">
              Belakang (3)
            </span>
            <div className="flex flex-col gap-1.5 lg:gap-2 [@media(max-height:520px)]:gap-1">
              {playerBackIndices.map((slotIdx) =>
                renderSideUnitCard(battle.playerUnits[slotIdx], 'player', slotIdx)
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-bold text-[#0184FF] [@media(max-height:520px)]:text-[8px] [@media(max-height:520px)]:leading-none">
              Depan (2)
            </span>
            <div className="flex flex-col gap-2 lg:gap-3 [@media(max-height:520px)]:gap-1.5">
              {playerFrontIndices.map((slotIdx) =>
                renderSideUnitCard(battle.playerUnits[slotIdx], 'player', slotIdx)
              )}
            </div>
          </div>
        </section>

        {/* TENGAH: INFO SETUP FORMASI RINGKAS */}
        <section className="flex min-w-0 flex-1 flex-col items-center justify-center px-2">
          {isSetup && (
            <div className="pointer-events-none flex max-w-[250px] flex-col items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-3 text-center shadow-md [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:p-2">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0184FF]">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Setup Formasi 5v5</span>
              </div>
              <p className="text-[10.5px] leading-snug text-[var(--text-secondary)] [@media(max-height:520px)]:text-[9.5px]">
                Tap 2 unit di kiri untuk tukar posisi Depan (2) &amp; Belakang (3), lalu tekan{' '}
                <strong className="text-[var(--text-primary)]">MULAI DUEL</strong> di kanan bawah.
              </p>
            </div>
          )}
        </section>

        {/* SISI KANAN (TIM MUSUH: 2 DEPAN + 3 BELAKANG) */}
        <section className="flex items-center gap-2.5 sm:gap-4 lg:gap-6 [@media(max-height:520px)]:gap-1.5">
          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-bold text-[#C76D6D] [@media(max-height:520px)]:text-[8px] [@media(max-height:520px)]:leading-none">
              Depan (2)
            </span>
            <div className="flex flex-col gap-2 lg:gap-3 [@media(max-height:520px)]:gap-1.5">
              {enemyFrontIndices.map((slotIdx) =>
                renderSideUnitCard(battle.enemyUnits[slotIdx], 'enemy', slotIdx)
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 [@media(max-height:520px)]:gap-0.5">
            <span className="text-[9.5px] font-semibold text-[var(--text-secondary)] [@media(max-height:520px)]:text-[8px] [@media(max-height:520px)]:leading-none">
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
          3. BAR BAWAH RAMPING + MINI ACTION FEED + KOTAK TIMBUL "DECK" TERPUSAT
         ================================================================ */}
      <footer className="relative z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 sm:px-5 lg:h-14 [@media(max-height:520px)]:h-10 [@media(max-height:520px)]:px-2">
        {/* Mini Action Feed 1 Baris (Disembunyikan saat fase Setup agar tidak duplikat dengan kartu Setup di tengah arena) */}
        {!isSetup && (
          <div className="pointer-events-none absolute bottom-[106px] left-1/2 z-30 flex w-[90%] max-w-[620px] -translate-x-1/2 justify-center sm:bottom-[120px] lg:bottom-[175px] [@media(max-height:520px)]:bottom-[94px]">
            <div className="truncate rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1 text-[10px] font-medium text-[var(--text-primary)] backdrop-blur-sm [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[9.5px]">
              {actionFeed}
            </div>
          </div>
        )}

        {/* Konfirmasi Kartu Instant Mengambang */}
        {instantReadyToConfirm && selectedCard && (
          <div className="pointer-events-auto absolute bottom-[136px] left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 shadow-lg sm:bottom-[150px] lg:bottom-[206px] [@media(max-height:520px)]:bottom-[122px]">
            <span className="text-[11px] font-semibold">
              {activeActor?.name.split(' ')[0]} · Aktifkan <strong>{selectedCard.name}</strong>?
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
              onClick={() => setSelectedCardKind(null)}
              className="cursor-pointer rounded-[2px] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)]"
            >
              Batal
            </button>
          </div>
        )}

        {/* Info Unit Aktif Kiri (Terlihat rapi tanpa menggeser DECK) */}
        <div className="hidden min-w-0 max-w-[160px] flex-col gap-0.5 md:flex">
          <span className="truncate text-[11px] font-bold text-[var(--text-primary)]">
            {isSetup
              ? 'Formasi 5v5'
              : activeActor
                ? `Unit: ${activeActor.name.split(' ')[0]}`
                : 'Semua Unit Selesai'}
          </span>
          <span className="truncate text-[10px] text-[var(--text-secondary)]">
            {isSetup
              ? '2 Depan · 3 Belakang'
              : isOneMoreForActor
                ? '1 MORE! Aksi / Swap'
                : 'Tap unit untuk ganti'}
          </span>
        </div>

        {/* Tengah: KOTAK TIMBUL "DECK" TERKUNCI TEPAT DI TENGAH BAWAH */}
        <div className="absolute bottom-0 left-1/2 z-20 flex h-[96px] w-[60%] min-w-[270px] max-w-[430px] -translate-x-1/2 flex-col items-center justify-center rounded-t-[4px] border border-b-0 border-[#5B8FB9]/55 bg-[var(--bg-surface)] px-1.5 pb-1 pt-2 shadow-[0_-10px_30px_rgba(0,0,0,0.45)] sm:h-[110px] sm:w-[54%] sm:max-w-[520px] sm:px-2.5 lg:h-[165px] lg:w-[540px] lg:max-w-[620px] lg:px-4 lg:pb-2 lg:pt-3 [@media(max-height:520px)]:h-[88px] [@media(max-height:520px)]:w-[385px] [@media(max-height:520px)]:min-w-0 [@media(max-height:520px)]:max-w-[400px]">
          {/* Tab Label DECK */}
          <div className="absolute -top-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-[2px] border border-[#5B8FB9]/50 bg-[var(--bg-elevated)] px-2.5 py-0 shadow-sm lg:-top-3 lg:px-3 lg:py-0.5">
            <span className="font-display text-[9.5px] font-bold tracking-widest text-[var(--text-primary)] lg:text-[10px]">
              {activeActor && !isSetup
                ? `DECK · ${activeActor.name.split(' ')[0].toUpperCase()}`
                : 'DECK'}
            </span>
          </div>

          {isSetup ? (
            <div className="flex w-full items-center justify-center gap-1.5 overflow-visible px-0.5 sm:gap-2">
              {(activeActor ? buildCharacterDeckCards(activeActor, false) : []).map((card) => (
                <div
                  key={`setup-preview-${card.kind}`}
                  className="flex h-[76px] flex-1 min-w-0 max-w-[118px] flex-col justify-between overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1 opacity-90 sm:h-[88px] sm:p-1.5 lg:h-[132px] lg:p-2 [@media(max-height:520px)]:h-[70px] [@media(max-height:520px)]:p-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-[2px] bg-[#0184FF] px-1 py-0 text-[8.5px] font-bold tabular-nums text-white lg:text-[9px]">
                      {card.cost} AE
                    </span>
                    <span className="truncate text-[7px] font-bold tracking-wider text-[var(--text-secondary)]">
                      {card.kind}
                    </span>
                  </div>
                  <p className="truncate font-display text-[9.5px] font-bold leading-tight text-[var(--text-primary)] lg:text-[11.5px]">
                    {card.name}
                  </p>
                  <p className="line-clamp-2 text-[7.5px] leading-[1.15] text-[var(--text-secondary)] sm:text-[8px] lg:line-clamp-3 lg:text-[9.5px]">
                    {card.shortEffect}
                  </p>
                </div>
              ))}
            </div>
          ) : !activeActor ? (
            <div className="flex items-center justify-center text-center text-[11px] font-semibold text-[var(--text-secondary)]">
              {isPvp && !isPlayerTurn
                ? `Giliran ${opponentName} sedang berjalan...`
                : 'Semua unit tim telah selesai beraksi — Giliran Musuh!'}
            </div>
          ) : (
            <div className="flex w-full items-end justify-center gap-1.5 overflow-visible px-0.5 sm:gap-2">
              {actorDeck.map((card) => {
                const meta = getCardVisualMeta(card, activeActor);
                const IconComp = meta.icon;
                const isSelected =
                  selectedCardKind === card.kind || (card.kind === 'SWAP' && swapMode);
                const ultReady = card.kind !== 'ULTIMATE' || card.ready;
                const aeEnough = card.cost <= 0 || battle.playerAe >= card.cost;
                const usable = isPlayerTurn && !isBusy && ultReady && aeEnough;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={!usable}
                    onMouseEnter={() => {
                      if (usable) playMenuHover();
                    }}
                    onClick={() => handleCardClick(card)}
                    style={{
                      transform: isSelected ? 'translate3d(0, -8px, 0) scale(1.04)' : 'none',
                    }}
                    className={`relative flex h-[78px] flex-1 min-w-0 max-w-[126px] flex-col justify-between overflow-hidden rounded-[2px] border p-1 text-left transition-all duration-150 sm:h-[90px] sm:p-1.5 lg:h-[140px] lg:p-2 [@media(max-height:520px)]:h-[70px] [@media(max-height:520px)]:p-1 ${
                      card.kind === 'ULTIMATE' && card.ready
                        ? 'border-[#C8A97E] bg-[#C8A97E]/15'
                        : card.kind === 'SWAP'
                          ? 'border-[#6BA384] bg-[#6BA384]/15'
                          : 'bg-[var(--bg-canvas)] ' + meta.accentBorder
                    } ${
                      isSelected
                        ? 'z-30 ring-2 ring-[#0184FF]'
                        : usable
                          ? 'cursor-pointer hover:z-20 hover:-translate-y-1.5'
                          : 'cursor-not-allowed opacity-45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex h-3.5 shrink-0 items-center justify-center rounded-[2px] px-1 text-[8px] font-bold tabular-nums lg:h-4 lg:text-[9.5px] ${
                          card.kind === 'BASIC'
                            ? 'bg-[#6BA384] text-[#111317]'
                            : card.kind === 'SWAP'
                              ? 'bg-[#6BA384] text-[#111317]'
                              : card.kind === 'ULTIMATE'
                                ? 'bg-[#C8A97E] text-[#111317]'
                                : 'bg-[#0184FF] text-white'
                        }`}
                      >
                        {card.kind === 'BASIC' ? '+1 AE' : `${card.cost} AE`}
                      </span>
                      <span
                        className={`truncate rounded-[2px] border px-1 py-0 text-[6.5px] font-bold leading-tight lg:text-[7.5px] ${meta.badgeBg}`}
                      >
                        {meta.tagText}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <IconComp
                        className={`h-2.5 w-2.5 shrink-0 lg:h-3.5 lg:w-3.5 ${
                          card.kind === 'ULTIMATE' ? 'text-[#C8A97E]' : 'text-[var(--text-primary)]'
                        }`}
                      />
                      <span className="truncate font-display text-[9.5px] font-bold leading-tight text-[var(--text-primary)] sm:text-[10px] lg:text-[12px]">
                        {card.name}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-[7.5px] font-medium leading-[1.15] text-[var(--text-secondary)] sm:text-[8px] lg:line-clamp-3 lg:text-[10px]">
                      {card.shortEffect}
                    </p>

                    {/* Mini Owner Strip */}
                    <div className="hidden items-center gap-1 border-t border-[var(--border-subtle)] pt-1 lg:flex">
                      <div className="h-4 w-4 shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-elevated)]">
                        <CharacterArt
                          src={activeActor.portrait}
                          fallbackSrc={activeActor.fallbackPortrait}
                          alt={activeActor.name}
                          name={activeActor.name}
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <span className="truncate text-[9px] font-semibold text-[#0184FF]">
                        {activeActor.name.split(' ')[0]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pojok Kanan Bawah: Tombol Tegas END TURN / MULAI DUEL (Tanpa Duplikasi AE) */}
        <div className="ml-auto flex shrink-0 items-center">
          {isSetup ? (
            <button
              type="button"
              disabled={isPvp && battle.localSetupReady}
              onClick={handleConfirmSetup}
              className="flex h-9 -skew-x-6 cursor-pointer items-center justify-center rounded-[2px] bg-[#0184FF] px-3.5 font-display text-[11.5px] font-bold text-white transition hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 sm:h-10 sm:px-5 sm:text-[12.5px]"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5">
                <Play className="h-3.5 w-3.5" />
                {isPvp && battle.localSetupReady ? 'MENUNGGU...' : 'MULAI DUEL'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onClick={() => handleEndTurn(false)}
              className="flex h-9 -skew-x-6 cursor-pointer flex-col items-center justify-center rounded-[2px] bg-[var(--cta-bg)] px-3 text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:h-10 sm:px-5"
            >
              <span className="skew-x-6 font-display text-[11.5px] font-bold tracking-wide sm:text-[13px]">
                END TURN
              </span>
              <span className="hidden skew-x-6 text-[8.5px] opacity-75 sm:block">
                {isPlayerTurn
                  ? isPvp
                    ? `Akhiri (${turnSecondsLeft}s)`
                    : 'Akhiri giliran'
                  : isPvp
                    ? `${opponentName} beraksi`
                    : 'Musuh beraksi'}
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
                {battle.victoryReason === 'disconnect'
                  ? 'Lawan Terputus · Victory!'
                  : battle.winner === 'player'
                    ? 'Victory · Rush Break!'
                    : 'Defeat · Party Wiped'}
              </h2>
              <p className="mt-1.5 text-[13px] tabular-nums text-[var(--text-secondary)]">
                {battle.victoryReason === 'disconnect'
                  ? `${opponentName} meninggalkan arena pada Ronde ${battle.round}.`
                  : `Selesai pada Ronde ${battle.round}.`}
                {battle.winner === 'player' && (
                  <span className="mt-1 block font-bold text-[#C8A97E]">
                    +{isPvp ? DUEL_REWARD_PVP_SHARDS : DUEL_REWARD_AI_SHARDS} Astral Shard
                  </span>
                )}
              </p>
              <div className="mt-5 flex justify-center gap-2.5">
                {!isPvp && (
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-[#0184FF] px-4 py-2 font-display text-[13px] font-bold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Main Lagi
                  </button>
                )}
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
