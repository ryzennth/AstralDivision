import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Swords,
  Zap,
  RotateCcw,
  Users,
  Layers,
  Trophy,
  Skull,
  X,
  Shuffle,
  Volume2,
  VolumeX,
  ScrollText,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import CharacterCard from './CharacterCard.jsx';
import ActionCard from './ActionCard.jsx';
import UltimateOverlay from './UltimateOverlay.jsx';
import { recordPlayerMatchResult } from '../lib/supabase.js';
import {
  isSoundMuted,
  toggleSoundMuted,
  playMenuHover,
  playCardHover,
  playCardSelect,
  playCardDrop,
  playBuff,
  playDebuff,
  playChaos,
  playHit,
  playUltimate,
} from '../utils/soundFx.js';
import {
  buildClashQueue,
  createDuelState,
  executeHostAuthoritativeAction,
  getEffectiveApCost,
  playCard,
  activateUltimate,
  planAiAction,
  resolveSingleClashActor,
  resolveEndTurnPhase,
  findUnit,
  getAliveUnits,
} from '../engine/cardDuelEngine.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Pemetaan perspektif tampilan lokal berdasarkan isHost (Host-Authoritative Perspective Flipping).
 */
function getPerspectiveView(state, isPvp, isHost) {
  if (!isPvp) {
    return {
      bottomTeam: state.player.units,
      topTeam: state.ai.units,
      hand: state.player.hand,
      ap: state.player.ap,
      maxAp: state.player.maxAp,
      oppHandCount: state.ai.hand.length,
      oppAp: state.ai.ap,
      oppMaxAp: state.ai.maxAp,
      activeTurn: 'HOST',
      isMyTurn: state.phase === 'PLAYER_ACTION',
      mySide: 'player',
      oppSide: 'ai',
      localRole: 'HOST',
    };
  }

  const hostTeam = state.hostTeam || state.player.units;
  const guestTeam = state.guestTeam || state.ai.units;
  const hostHand = state.hostHand || state.player.hand;
  const guestHand = state.guestHand || state.ai.hand;
  const hostAp = state.hostAp ?? state.player.ap;
  const hostMaxAp = state.hostMaxAp ?? state.player.maxAp;
  const guestAp = state.guestAp ?? state.ai.ap;
  const guestMaxAp = state.guestMaxAp ?? state.ai.maxAp;
  const activeTurn =
    state.activeTurn || (state.pvpTurnSide === 'ai' ? 'GUEST' : 'HOST');

  return isHost
    ? {
        bottomTeam: hostTeam,
        topTeam: guestTeam,
        hand: hostHand,
        ap: hostAp,
        maxAp: hostMaxAp,
        oppHandCount: guestHand.length,
        oppAp: guestAp,
        oppMaxAp: guestMaxAp,
        activeTurn,
        isMyTurn: state.phase === 'PLAYER_ACTION' && activeTurn === 'HOST',
        mySide: 'player',
        oppSide: 'ai',
        localRole: 'HOST',
      }
    : {
        bottomTeam: guestTeam,
        topTeam: hostTeam,
        hand: guestHand,
        ap: guestAp,
        maxAp: guestMaxAp,
        oppHandCount: hostHand.length,
        oppAp: hostAp,
        oppMaxAp: hostMaxAp,
        activeTurn,
        isMyTurn: state.phase === 'PLAYER_ACTION' && activeTurn === 'GUEST',
        mySide: 'ai',
        oppSide: 'player',
        localRole: 'GUEST',
      };
}

export default function DuelTable({
  mode = 'solo',
  playerCharIds,
  initialDuelState = null,
  pvpRole = 'host',
  pvpSession = null,
  pvpOpponentLeft = false,
  playerProfile = null,
  opponentName = 'AI Lawan',
  onRegisterPvpHandler,
  onMatchRecorded,
  onBackToDraft,
  onBackToMenu,
}) {
  const isPvp = mode === 'pvp';
  const isHost = !isPvp || pvpRole === 'host';

  const [gameState, setGameState] = useState(
    () => initialDuelState || createDuelState(playerCharIds)
  );
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [draggingCard, setDraggingCard] = useState(null);
  const [isChaosZoneOver, setIsChaosZoneOver] = useState(false);

  // Pending target states
  const [pendingUltimateCaster, setPendingUltimateCaster] = useState(null);
  const [pendingSoulSwap, setPendingSoulSwap] = useState(null); // { cardInstanceId, allyUid }

  // Visual FX states
  const [screenShaking, setScreenShaking] = useState(false);
  const [chaosBanner, setChaosBanner] = useState(null);
  const [ultimateOverlayChar, setUltimateOverlayChar] = useState(null);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [isAwaitingHost, setIsAwaitingHost] = useState(false);
  const [isHostSending, setIsHostSending] = useState(false);
  const [aiShowcase, setAiShowcase] = useState(null);
  const [lungingUid, setLungingUid] = useState(null);
  const [hitUids, setHitUids] = useState([]);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [clashLabel, setClashLabel] = useState(null);

  const runTokenRef = useRef(0);
  const matchRecordedRef = useRef(false);
  const guestTimeoutRef = useRef(null);
  const hostActionQueueRef = useRef(Promise.resolve());
  const pvpUpdateQueueRef = useRef(Promise.resolve());
  const lastInitialDuelStateRef = useRef(initialDuelState);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      if (guestTimeoutRef.current) clearTimeout(guestTimeoutRef.current);
    };
  }, []);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const authoritativeStateRef = useRef(initialDuelState || gameState);
  const pvpSessionRef = useRef(pvpSession);
  pvpSessionRef.current = pvpSession;
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;
  const isPvpRef = useRef(isPvp);
  isPvpRef.current = isPvp;

  useEffect(() => {
    if (isPvp && initialDuelState && lastInitialDuelStateRef.current !== initialDuelState) {
      lastInitialDuelStateRef.current = initialDuelState;
      runTokenRef.current += 1;
      authoritativeStateRef.current = initialDuelState;
      stateRef.current = initialDuelState;
      setGameState(initialDuelState);
      setIsPlayingSequence(false);
      setIsAwaitingHost(false);
    }
  }, [isPvp, initialDuelState]);

  const view = getPerspectiveView(gameState, isPvp, isHost);
  const { mySide, oppSide, isMyTurn, localRole } = view;

  const isWaitingForOpponent =
    isPvp &&
    gameState.phase === 'PLAYER_ACTION' &&
    !isMyTurn &&
    !isPlayingSequence;

  const isPlayerBusy =
    !isMyTurn ||
    gameState.winner !== null ||
    Boolean(ultimateOverlayChar) ||
    isPlayingSequence ||
    isAwaitingHost ||
    isHostSending;

  const activeCard =
    draggingCard ||
    view.hand.find((c) => c.instanceId === selectedCardId) ||
    null;

  const triggerScreenShake = () => {
    setScreenShaking(false);
    requestAnimationFrame(() => {
      setScreenShaking(true);
      setTimeout(() => setScreenShaking(false), 560);
    });
  };

  const showChaosDramaticBanner = (banner) => {
    if (!banner) return;
    triggerScreenShake();
    setChaosBanner(banner);
    const token = runTokenRef.current;
    setTimeout(() => {
      if (runTokenRef.current === token) {
        setChaosBanner((curr) => (curr === banner ? null : curr));
      }
    }, 2200);
  };

  const spawnFloatingPopups = (events, prevState = null) => {
    if (!events || events.length === 0) return;
    const additions = {};

    const pushPopup = (uid, text, tone) => {
      if (!uid || !text) return;
      if (!additions[uid]) additions[uid] = [];
      additions[uid].push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        tone,
      });
    };

    events.forEach((ev) => {
      const targetUid = ev.targetUid || ev.toUid;
      if (!targetUid) return;

      if (ev.type === 'damage') {
        if (ev.label === 'Malevolent Ego') {
          pushPopup(targetUid, 'MALEVOLENT SLASH', 'passive');
        } else if (ev.label === 'Valkyrie Bastion') {
          pushPopup(targetUid, 'GUARD REDIRECT', 'passive');
        } else if (ev.label === 'Damian Counter') {
          pushPopup(targetUid, 'COUNTER 40%', 'passive');
        } else if (prevState && ev.attackerUid && ev.label !== 'Hollow Purple') {
          const prevTarget = findUnit(prevState, targetUid);
          const prevAttacker = findUnit(prevState, ev.attackerUid);
          if (
            prevTarget?.id === 'mahoraga' &&
            prevAttacker?.element &&
            prevTarget.adaptedElements?.includes(prevAttacker.element)
          ) {
            pushPopup(targetUid, 'ADAPTED -50%', 'passive');
          }
        }

        if (ev.damage > 0) {
          pushPopup(targetUid, `-${ev.damage}`, 'damage');
        } else if (ev.shieldAbsorbed > 0) {
          pushPopup(targetUid, `BLOCK -${ev.shieldAbsorbed}`, 'shield');
        }
      } else if (ev.type === 'heal' && ev.amount > 0) {
        pushPopup(targetUid, `+${ev.amount} HP`, 'heal');
      } else if (ev.type === 'shield' && ev.amount > 0) {
        pushPopup(targetUid, `+${ev.amount} SHIELD`, 'shield');
      } else if (ev.type === 'buff') {
        const raw = ev.label || 'BUFF';
        if (raw === 'Infinity Block!') {
          pushPopup(targetUid, 'INFINITY BLOCK', 'passive');
        } else if (raw === 'Adapted Immune!') {
          pushPopup(targetUid, 'ADAPTED IMMUNE', 'passive');
        } else if (raw.startsWith('Adapt ')) {
          pushPopup(targetUid, `ADAPTED ${raw.slice(6)}`, 'passive');
        } else {
          pushPopup(targetUid, raw.toUpperCase(), 'buff');
        }
      } else if (ev.type === 'debuff' || ev.type === 'reflect') {
        const raw = ev.label || 'DEBUFF';
        const isPassiveReflect =
          raw === 'Keeper of Seals!' || raw === 'Mirror Ward!';
        pushPopup(
          targetUid,
          raw.toUpperCase().replace('!', ''),
          isPassiveReflect ? 'passive' : 'chaos'
        );
      } else if (ev.type === 'chaos') {
        pushPopup(targetUid, (ev.label || 'CHAOS!').toUpperCase(), 'chaos');
      }
    });

    if (Object.keys(additions).length === 0) return;

    setPopupsByUnit((prev) => {
      const merged = { ...prev };
      for (const [uid, items] of Object.entries(additions)) {
        merged[uid] = [...(merged[uid] || []), ...items];
      }
      return merged;
    });

    const hitIds = events
      .filter((e) => e.type === 'damage' && e.targetUid)
      .map((e) => e.targetUid);
    if (hitIds.length > 0) {
      setHitUids(hitIds);
      setTimeout(() => setHitUids([]), 380);
    }

    setTimeout(() => {
      setPopupsByUnit((prev) => {
        const cleaned = { ...prev };
        for (const [uid, items] of Object.entries(additions)) {
          const idsToRemove = new Set(items.map((i) => i.id));
          cleaned[uid] = (cleaned[uid] || []).filter((p) => !idsToRemove.has(p.id));
        }
        return cleaned;
      });
    }, 1050);
  };

  const applyPvpStateUpdate = async (nextState, animation) => {
    const prevState = stateRef.current;

    if (animation?.kind === 'SYNC_ONLY') {
      stateRef.current = nextState;
      setGameState(nextState);
      setIsPlayingSequence(false);
      return;
    }

    if (!animation || animation.kind === 'REMATCH') {
      runTokenRef.current += 1;
      matchRecordedRef.current = false;
      setSelectedCardId(null);
      setPendingUltimateCaster(null);
      setPendingSoulSwap(null);
      setUltimateOverlayChar(null);
      setChaosBanner(null);
      setAiShowcase(null);
      setClashLabel(null);
      setIsPlayingSequence(false);
      stateRef.current = nextState;
      setGameState(nextState);
      return;
    }

    if (animation.kind === 'CARD') {
      if (animation.actorRole === localRole) {
        playCardDrop();
      } else {
        setAiShowcase({
          kind: animation.cardCategory,
          title: animation.cardName,
          desc: animation.cardDesc,
        });
        setTimeout(() => setAiShowcase(null), 1300);
      }

      if (animation.cardCategory === 'BUFF') playBuff();
      else if (animation.cardCategory === 'DEBUFF') playDebuff();
      else if (animation.cardCategory === 'CHAOS') playChaos();

      stateRef.current = nextState;
      setGameState(nextState);
      spawnFloatingPopups(animation.events, prevState);

      if (animation.chaosBanner) {
        showChaosDramaticBanner(animation.chaosBanner);
      }
      return;
    }

    if (animation.kind === 'ULTIMATE') {
      const token = ++runTokenRef.current;
      setIsPlayingSequence(true);
      setUltimateOverlayChar(animation.casterUnit);
      playUltimate();
      await sleep(1400);
      if (runTokenRef.current !== token) return;
      setUltimateOverlayChar(null);
      stateRef.current = nextState;
      setGameState(nextState);
      spawnFloatingPopups(animation.events, prevState);
      triggerScreenShake();
      setIsPlayingSequence(false);
      return;
    }

    if (animation.kind === 'PASS_TURN') {
      playCardSelect();
      stateRef.current = nextState;
      setGameState(nextState);
      return;
    }

    if (animation.kind === 'CLASH_AND_END_TURN') {
      const token = ++runTokenRef.current;
      setIsPlayingSequence(true);
      let stepPrev = prevState;

      for (const step of animation.clashSteps || []) {
        if (runTokenRef.current !== token) return;
        if (!step.skipped) {
          playHit();
          setLungingUid(step.actorUid);
          setClashLabel(`${step.actorName} (SPD ${step.actorSpeed}) menyerang!`);
        } else {
          setClashLabel(`${step.actorName} terhenti oleh segel!`);
        }

        const stepState = {
          ...stepPrev,
          phase: 'CLASH',
          hostTeam: step.hostTeam,
          guestTeam: step.guestTeam,
          player: { ...stepPrev.player, units: step.hostTeam },
          ai: { ...stepPrev.ai, units: step.guestTeam },
        };
        stateRef.current = stepState;
        setGameState(stepState);
        spawnFloatingPopups(step.events, stepPrev);
        stepPrev = stepState;

        await sleep(step.skipped ? 460 : 640);
        if (runTokenRef.current !== token) return;
        setLungingUid(null);
      }

      setClashLabel(null);
      stateRef.current = nextState;
      setGameState(nextState);
      spawnFloatingPopups(animation.endTurnEvents || [], stepPrev);
      setIsPlayingSequence(false);
    }
  };

  const applyPvpStateUpdateRef = useRef(applyPvpStateUpdate);
  applyPvpStateUpdateRef.current = applyPvpStateUpdate;

  const enqueuePvpStateUpdate = (nextState, animation) => {
    if (!nextState) return Promise.resolve();
    authoritativeStateRef.current = nextState;
    if (!animation || animation.kind === 'REMATCH') {
      runTokenRef.current += 1;
    }
    const nextPromise = pvpUpdateQueueRef.current
      .catch(() => {})
      .then(() => applyPvpStateUpdateRef.current?.(nextState, animation));
    pvpUpdateQueueRef.current = nextPromise;
    return nextPromise;
  };

  const executeAndBroadcastHostAction = (actorRole, action) => {
    const run = async () => {
      const session = pvpSessionRef.current;
      const currentState = authoritativeStateRef.current;
      if (!session || !currentState) return;

      const res = executeHostAuthoritativeAction(currentState, actorRole, action);
      if (!res.ok) {
        if (actorRole === 'GUEST') {
          await session.send('STATE_UPDATE', {
            state: currentState,
            animation: { kind: 'SYNC_ONLY' },
          });
        }
        return;
      }

      authoritativeStateRef.current = res.nextState;
      await session.send('STATE_UPDATE', {
        state: res.nextState,
        animation: res.animation,
      });
      await enqueuePvpStateUpdate(res.nextState, res.animation);
    };

    const nextPromise = hostActionQueueRef.current.catch(() => {}).then(run);
    hostActionQueueRef.current = nextPromise;
    return nextPromise;
  };

  const executeAndBroadcastHostActionRef = useRef(executeAndBroadcastHostAction);
  executeAndBroadcastHostActionRef.current = executeAndBroadcastHostAction;

  const dispatchPvpAction = async (action) => {
    const session = pvpSessionRef.current;
    if (!isPvpRef.current || !session) return;

    if (isHostRef.current) {
      setIsHostSending(true);
      try {
        await executeAndBroadcastHostActionRef.current?.('HOST', action);
      } finally {
        setIsHostSending(false);
      }
    } else {
      setIsAwaitingHost(true);
      if (guestTimeoutRef.current) clearTimeout(guestTimeoutRef.current);
      guestTimeoutRef.current = setTimeout(() => {
        setIsAwaitingHost(false);
      }, 6000);
      await session.send('GUEST_ACTION', action);
    }
  };

  const latestPvpHandlerRef = useRef(null);
  latestPvpHandlerRef.current = async (msg) => {
    const { type, payload } = msg || {};

    if (isHostRef.current && type === 'GUEST_ACTION') {
      await executeAndBroadcastHostActionRef.current?.('GUEST', payload);
      return;
    }

    if (!isHostRef.current && type === 'STATE_UPDATE') {
      if (guestTimeoutRef.current) {
        clearTimeout(guestTimeoutRef.current);
        guestTimeoutRef.current = null;
      }
      setIsAwaitingHost(false);
      if (payload?.state) {
        await enqueuePvpStateUpdate(payload.state, payload.animation);
      }
    }
  };

  useEffect(() => {
    if (!isPvp || !onRegisterPvpHandler) return undefined;
    const cleanup = onRegisterPvpHandler((msg) => latestPvpHandlerRef.current?.(msg));
    return cleanup;
  }, [isPvp, onRegisterPvpHandler]);

  const handlePlayCard = (cardInstanceId, targets = {}) => {
    if (isPlayerBusy) return;
    const cardIndex = view.hand.findIndex((c) => c.instanceId === cardInstanceId);
    if (cardIndex === -1) return;
    const card = view.hand[cardIndex];

    // Jika Soul Swap dikirim ke Chaos Zone tanpa pair lengkap, masuk mode pilih 2 unit
    if (
      card.effectKey === 'swap_hp_percent' &&
      (!targets.allyUid || !targets.enemyUid)
    ) {
      setPendingSoulSwap({ cardInstanceId, allyUid: null });
      setSelectedCardId(null);
      setDraggingCard(null);
      return;
    }

    setSelectedCardId(null);
    setDraggingCard(null);
    setPendingSoulSwap(null);

    if (isPvp) {
      dispatchPvpAction({
        type: 'PLAY_CARD',
        cardIndex,
        cardInstanceId,
        targetId: targets.targetUid || null,
        targets,
      });
      return;
    }

    const prevState = stateRef.current;
    const res = playCard(prevState, mySide, cardInstanceId, targets);
    if (!res.ok) return;

    playCardDrop();
    if (card.category === 'BUFF') playBuff();
    else if (card.category === 'DEBUFF') playDebuff();
    else if (card.category === 'CHAOS') playChaos();

    setGameState(res.state);
    spawnFloatingPopups(res.events, prevState);

    if (res.chaosBanner) {
      showChaosDramaticBanner(res.chaosBanner);
    }
  };

  const handleDropOnChaosZone = (e) => {
    e.preventDefault();
    setIsChaosZoneOver(false);
    if (isPlayerBusy) return;
    const cardInstanceId = e.dataTransfer.getData('text/plain');
    const card = view.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card || card.category !== 'CHAOS') return;
    handlePlayCard(cardInstanceId);
  };

  const handleClickChaosZone = () => {
    if (isPlayerBusy || !selectedCardId) return;
    const card = view.hand.find((c) => c.instanceId === selectedCardId);
    if (!card || card.category !== 'CHAOS') return;
    handlePlayCard(selectedCardId);
  };

  const executePlayerUltimateWithCutin = async (casterUnit, targetUid) => {
    if (isPvp) {
      dispatchPvpAction({
        type: 'USE_ULTIMATE',
        casterUid: casterUnit.uid,
        targetId: targetUid || null,
      });
      return;
    }

    const token = runTokenRef.current;
    const prevState = stateRef.current;
    const res = activateUltimate(prevState, casterUnit.uid, targetUid);
    if (!res.ok) return;

    setUltimateOverlayChar(casterUnit);
    playUltimate();
    await sleep(1400);
    if (runTokenRef.current !== token) return;
    setUltimateOverlayChar(null);

    setGameState(res.state);
    spawnFloatingPopups(res.events, prevState);
    triggerScreenShake();
  };

  const handleUnitCardClick = (unit) => {
    if (isPlayerBusy) return;

    // 1. Mode pilih target Soul Swap
    if (pendingSoulSwap) {
      if (!pendingSoulSwap.allyUid && unit.side === mySide) {
        playCardSelect();
        setPendingSoulSwap((prev) => ({ ...prev, allyUid: unit.uid }));
        return;
      }
      if (pendingSoulSwap.allyUid && unit.side === oppSide) {
        handlePlayCard(pendingSoulSwap.cardInstanceId, {
          allyUid: pendingSoulSwap.allyUid,
          enemyUid: unit.uid,
        });
        return;
      }
      return;
    }

    // 2. Mode pilih target Ultimate single/two enemy
    if (pendingUltimateCaster && unit.side === oppSide) {
      const caster = pendingUltimateCaster;
      setPendingUltimateCaster(null);
      executePlayerUltimateWithCutin(caster, unit.uid);
      return;
    }

    // 3. Mode Click-to-Target kartu Buff / Debuff
    if (!selectedCardId) return;
    const card = view.hand.find((c) => c.instanceId === selectedCardId);
    if (!card) return;

    if (card.category === 'BUFF' && unit.side === mySide) {
      handlePlayCard(card.instanceId, { targetUid: unit.uid });
    } else if (card.category === 'DEBUFF' && unit.side === oppSide) {
      handlePlayCard(card.instanceId, { targetUid: unit.uid });
    }
  };

  const handleDropCardOnUnit = (cardInstanceId, unit) => {
    if (isPlayerBusy) return;
    const card = view.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card) return;
    if (card.category === 'BUFF' && unit.side === mySide) {
      handlePlayCard(cardInstanceId, { targetUid: unit.uid });
    } else if (card.category === 'DEBUFF' && unit.side === oppSide) {
      handlePlayCard(cardInstanceId, { targetUid: unit.uid });
    }
  };

  const handlePlayerUltimateClick = (unit) => {
    if (isPlayerBusy) return;
    setSelectedCardId(null);
    setPendingSoulSwap(null);

    if (
      unit.ultimate.targetType === 'single_enemy' ||
      unit.ultimate.targetType === 'two_enemies'
    ) {
      playCardSelect();
      setPendingUltimateCaster(unit);
      return;
    }

    executePlayerUltimateWithCutin(unit, null);
  };

  useEffect(() => {
    if (
      gameState.phase === 'FINISHED' &&
      !matchRecordedRef.current &&
      playerProfile?.id &&
      gameState.winner &&
      gameState.winner !== 'draw'
    ) {
      matchRecordedRef.current = true;
      const didWin = gameState.winner === mySide;
      recordPlayerMatchResult(playerProfile.id, didWin).then((updated) => {
        if (updated) onMatchRecorded?.(updated);
      });
    }
  }, [gameState.phase, gameState.winner, mySide, playerProfile?.id, onMatchRecorded]);

  const handleExecuteTurnAndClash = async () => {
    if (isPlayerBusy) return;

    setSelectedCardId(null);
    setPendingUltimateCaster(null);
    setPendingSoulSwap(null);

    if (isPvp) {
      playCardSelect();
      await dispatchPvpAction({ type: 'END_TURN' });
      return;
    }

    const token = ++runTokenRef.current;

    // 1. Fase Aksi AI (bertahap agar pemain melihat kartu apa yang dimainkan musuh)
    let working = { ...stateRef.current, phase: 'AI_ACTION' };
    setGameState(working);
    await sleep(380);
    if (runTokenRef.current !== token) return;

    for (let step = 0; step < 6; step += 1) {
      if (working.phase === 'FINISHED') break;
      const action = planAiAction(working);
      if (!action) break;

      if (action.type === 'ULTIMATE') {
        const caster = findUnit(working, action.casterUid);
        setUltimateOverlayChar(caster);
        playUltimate();
        await sleep(1400);
        if (runTokenRef.current !== token) return;
        setUltimateOverlayChar(null);

        const prevWorking = working;
        const res = activateUltimate(prevWorking, action.casterUid, action.targetUid);
        if (!res.ok) break;
        working = res.state;
        setAiShowcase({
          kind: 'ULTIMATE',
          title: `${caster?.name}: ${caster?.ultimate.name}`,
          desc: caster?.ultimate.desc,
        });
        setGameState(working);
        spawnFloatingPopups(res.events, prevWorking);
        triggerScreenShake();
        await sleep(950);
        if (runTokenRef.current !== token) return;
      } else if (action.type === 'CARD') {
        const cardObj = working.ai.hand.find(
          (c) => c.instanceId === action.cardInstanceId
        );
        const prevWorking = working;
        const res = playCard(prevWorking, 'ai', action.cardInstanceId, action.targets);
        if (!res.ok) break;
        working = res.state;
        if (cardObj?.category === 'BUFF') playBuff();
        else if (cardObj?.category === 'DEBUFF') playDebuff();
        else if (cardObj?.category === 'CHAOS') playChaos();

        setAiShowcase({
          kind: cardObj?.category || 'CARD',
          title: cardObj?.name || 'AI Card',
          desc: cardObj?.desc || '',
        });
        setGameState(working);
        spawnFloatingPopups(res.events, prevWorking);
        if (res.chaosBanner) {
          showChaosDramaticBanner(res.chaosBanner);
          await sleep(1450);
        } else {
          await sleep(950);
        }
        if (runTokenRef.current !== token) return;
      }
      setAiShowcase(null);
    }

    setAiShowcase(null);

    if (working.phase === 'FINISHED') {
      setGameState(working);
      return;
    }

    // 2. Fase Clash (berdasarkan Speed tertinggi ke terendah)
    working = { ...working, phase: 'CLASH' };
    setGameState(working);
    const queue = buildClashQueue(working);

    for (const actorUid of queue) {
      if (runTokenRef.current !== token) return;
      if (working.phase === 'FINISHED') break;

      const actorBefore = findUnit(working, actorUid);
      if (!actorBefore || !actorBefore.alive) continue;

      const prevWorking = working;
      const clashRes = resolveSingleClashActor(prevWorking, actorUid);
      working = clashRes.state;

      if (!clashRes.skipped) {
        playHit();
        setLungingUid(actorUid);
        setClashLabel(`${actorBefore.name} (SPD ${actorBefore.speed}) menyerang!`);
      } else {
        setClashLabel(`${actorBefore.name} terhenti oleh segel!`);
      }

      setGameState(working);
      spawnFloatingPopups(clashRes.events, prevWorking);

      await sleep(clashRes.skipped ? 460 : 640);
      if (runTokenRef.current !== token) return;
      setLungingUid(null);
    }

    setClashLabel(null);

    // 3. End-Turn Resolution (Spirit Sickness, cooldown durasi, refill tangan & AP)
    if (working.phase !== 'FINISHED') {
      const prevWorking = working;
      const endRes = resolveEndTurnPhase(prevWorking);
      working = endRes.state;
      setGameState(working);
      spawnFloatingPopups(endRes.events, prevWorking);
    }
  };

  const handleRematch = () => {
    if (isPvp) {
      dispatchPvpAction({ type: 'REMATCH' });
      return;
    }

    runTokenRef.current += 1;
    matchRecordedRef.current = false;
    setSelectedCardId(null);
    setPendingUltimateCaster(null);
    setPendingSoulSwap(null);
    setUltimateOverlayChar(null);
    setChaosBanner(null);
    setAiShowcase(null);
    setClashLabel(null);
    setIsPlayingSequence(false);
    setGameState(createDuelState(playerCharIds));
  };

  const handleQuickRandomSoulSwap = () => {
    if (!pendingSoulSwap) return;
    const aliveAllies = view.bottomTeam.filter((u) => u.alive && u.hp > 0);
    const aliveEnemies = view.topTeam.filter((u) => u.alive && u.hp > 0);
    if (aliveAllies.length === 0 || aliveEnemies.length === 0) return;
    const ally =
      aliveAllies.find((u) => u.uid === pendingSoulSwap.allyUid) ||
      aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const enemy = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
    handlePlayCard(pendingSoulSwap.cardInstanceId, {
      allyUid: ally.uid,
      enemyUid: enemy.uid,
    });
  };

  const isBuffActive = activeCard?.category === 'BUFF';
  const isDebuffActive = activeCard?.category === 'DEBUFF';
  const isChaosActive = activeCard?.category === 'CHAOS';

  const hasHannahDiscountAvailable =
    view.bottomTeam.some((u) => u.alive && u.hp > 0 && u.id === 'hannah') &&
    !gameState[mySide].usedFirstBuffDiscount;

  return (
    <div
      className={`cyber-duel-bg relative min-h-[100dvh] flex flex-col overflow-hidden px-1.5 py-1.5 text-slate-100 sm:px-3 sm:py-2.5 md:px-5 md:py-4 ${
        screenShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Slowly Rotating Geometric Seal Watermark (60s, pure GPU transform) */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[380px] w-[380px] opacity-[0.07] animate-seal-spin md:h-[620px] md:w-[620px]">
        <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
          <circle cx="200" cy="200" r="186" fill="none" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="10 6" />
          <circle cx="200" cy="200" r="154" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="200" cy="200" r="108" fill="none" stroke="#f43f5e" strokeWidth="1" strokeDasharray="4 6" />
          <polygon points="200,20 356,290 44,290" fill="none" stroke="#e879f9" strokeWidth="1.1" />
          <polygon points="200,380 356,110 44,110" fill="none" stroke="#38bdf8" strokeWidth="1.1" />
          <rect x="94" y="94" width="212" height="212" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
        </svg>
      </div>

      {/* Collapsible Battle Log Drawer */}
      {isLogOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-xs" onClick={() => setIsLogOpen(false)}>
          <aside
            onClick={(e) => e.stopPropagation()}
            className="animate-drawer-in flex h-full w-full max-w-sm flex-col border-l border-slate-700/80 bg-[#080b13]/95 p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-400">
                  // BATTLE TELEMETRY
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  Log Pertarungan
                </h3>
              </div>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => setIsLogOpen(false)}
                className="touch-manipulation cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed">
              {gameState.logs.map((entry) => (
                <div
                  key={entry.id}
                  className={`border-l-2 bg-slate-900/60 px-2.5 py-1.5 ${
                    entry.tone === 'chaos'
                      ? 'border-fuchsia-400 text-fuchsia-200'
                      : entry.tone === 'ultimate'
                        ? 'border-amber-400 text-amber-200'
                        : entry.tone === 'buff'
                          ? 'border-sky-400 text-sky-300'
                          : entry.tone === 'debuff'
                            ? 'border-rose-400 text-rose-300'
                            : entry.tone === 'clash'
                              ? 'border-slate-500 text-slate-200'
                              : 'border-slate-700 text-slate-400'
                  }`}
                >
                  <span className="mr-1.5 text-[10px] text-slate-500">[R{entry.turn}]</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
      {/* Fullscreen Ultimate Cut-In Overlay (1.4s) */}
      <UltimateOverlay character={ultimateOverlayChar} />

      {/* Dramatic Chaos Glitch Banner Overlay */}
      {chaosBanner && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="chaos-rainbow-border w-full max-w-xl rounded-2xl p-[2px] shadow-[0_0_60px_rgba(217,70,239,0.55)]">
            <div className="rounded-[14px] bg-slate-950/95 px-6 py-5 text-center backdrop-blur-md">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.35em] text-fuchsia-300">
                ⚡ ABSURD CHAOS EVENT ({chaosBanner.playedBy === 'player' ? 'PEMAIN' : 'AI'}) ⚡
              </p>
              <h2 className="chaos-glitch-text mt-1 text-2xl font-black uppercase tracking-wide text-white sm:text-3xl">
                {chaosBanner.title}
              </h2>
              <p className="mt-2 text-sm font-medium text-cyan-200">
                {chaosBanner.detail}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Overlay */}
      {gameState.phase === 'FINISHED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15">
              {gameState.winner === mySide ? (
                <Trophy className="h-7 w-7 text-amber-300" />
              ) : (
                <Skull className="h-7 w-7 text-rose-400" />
              )}
            </div>
            <h2 className="font-display text-2xl font-black tracking-tight text-white">
              {gameState.winner === mySide
                ? 'VICTORY — ASTRAL SUPREMACY!'
                : gameState.winner === oppSide
                  ? 'DEFEAT — SQUAD WIPED'
                  : 'DOUBLE KO — DRAW'}
            </h2>
            <p className="mt-2 font-mono text-xs text-slate-400">
              Duel berakhir pada Ronde {gameState.turn}.
              {playerProfile && gameState.winner !== 'draw' && (
                <span className="mt-1 block text-cyan-300">
                  Rekor akun {playerProfile.username} diperbarui!
                </span>
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={handleRematch}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                Rematch Squad Sama
              </button>
              {!isPvp && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToDraft}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-slate-700"
                >
                  <Users className="h-4 w-4" />
                  Ganti Squad (Draft)
                </button>
              )}
              {onBackToMenu && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToMenu}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-slate-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Main Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-1.5 md:gap-3">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-slate-800/80 bg-[#090d16]/85 px-2.5 py-1.5 text-[10px] backdrop-blur-md md:gap-2 md:px-4 md:py-2 md:text-xs">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="font-display font-bold tracking-wider text-fuchsia-300">
              <span className="sm:hidden">ASTRAL</span>
              <span className="hidden sm:inline">ASTRAL DIVISION</span>
            </span>
            <span className="rounded-xs bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300 md:px-2">
              R{gameState.turn}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-slate-400">
              <Layers className="h-3 w-3 text-cyan-400 md:h-3.5 md:w-3.5" />
              <span className="hidden sm:inline">Deck:</span>
              <strong className="text-slate-200">{gameState.deck.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            <span
              className={`rounded-xs border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider md:px-2.5 md:text-[10.5px] ${
                isMyTurn
                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                  : isWaitingForOpponent || gameState.phase === 'AI_ACTION'
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
              }`}
            >
              {isMyTurn
                ? 'Giliranmu'
                : isWaitingForOpponent
                  ? 'Menunggu Lawan...'
                  : gameState.phase === 'AI_ACTION'
                    ? 'AI Turn...'
                    : gameState.phase === 'CLASH'
                      ? 'Clash!'
                      : 'Selesai'}
            </span>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setIsLogOpen((prev) => !prev);
              }}
              title="Buka Battle Log"
              className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-slate-800/85 px-1.5 py-1 font-mono text-[10px] font-semibold text-fuchsia-200 transition hover:border-fuchsia-400/60 hover:bg-slate-700 md:px-2 md:text-[11px]"
            >
              <ScrollText className="h-3 w-3 md:h-3.5 md:w-3.5" />
              <span className="hidden sm:inline">Log</span>
              <span className="rounded-xs bg-fuchsia-500/20 px-1 text-[9px] text-fuchsia-300">
                {gameState.logs.length}
              </span>
            </button>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
              className={`inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition md:px-2 md:text-[11px] ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-300 hover:bg-rose-900/60'
                  : 'border-slate-700 bg-slate-800/80 text-cyan-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {muted ? <VolumeX className="h-3 w-3 md:h-3.5 md:w-3.5" /> : <Volume2 className="h-3 w-3 md:h-3.5 md:w-3.5" />}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'SFX'}</span>
            </button>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={handleRematch}
              title="Reset Duel"
              className="touch-manipulation cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 p-1 text-slate-300 hover:bg-slate-700 hover:text-white md:p-1.5"
            >
              <RotateCcw className="h-3 w-3 md:h-3.5 md:w-3.5" />
            </button>
            {!isPvp && (
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={onBackToDraft}
                className="touch-manipulation cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 hover:text-white md:px-2.5 md:text-[11px]"
              >
                Draft
              </button>
            )}
            {onBackToMenu && (
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={onBackToMenu}
                className="touch-manipulation cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 hover:text-white md:px-2.5 md:text-[11px]"
              >
                Menu
              </button>
            )}
          </div>
        </div>

        {isPvp && pvpOpponentLeft && gameState.phase !== 'FINISHED' && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-rose-500/50 bg-rose-950/60 px-3 py-1.5 font-mono text-[11px] text-rose-200">
            <span>Lawan ({opponentName}) terputus dari room PvP.</span>
            {onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                className="cursor-pointer rounded bg-rose-500/30 px-2 py-0.5 font-bold text-white hover:bg-rose-500/50"
              >
                Kembali ke Menu
              </button>
            )}
          </div>
        )}

        {/* BARIS ATAS: 4 Kartu Karakter Lawan / AI */}
        <section aria-label="Opponent Squad">
          <div className="mb-0.5 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-rose-300/90 md:mb-1 md:text-[11px]">
            <span>
              {isPvp ? opponentName : 'AI Squad'} (Hand: {view.oppHandCount})
            </span>
            <span className="font-mono text-slate-400">
              {isPvp ? 'OPP' : 'AI'} AP: {view.oppAp}/{view.oppMaxAp}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 md:gap-2.5">
            {view.topTeam.map((unit) => {
              const targetableForDebuff = !isPlayerBusy && isDebuffActive;
              const targetableForUlt = !isPlayerBusy && Boolean(pendingUltimateCaster);
              const targetableForSwap =
                !isPlayerBusy && Boolean(pendingSoulSwap?.allyUid);

              return (
                <CharacterCard
                  key={unit.uid}
                  unit={unit}
                  isPlayerSide={false}
                  isTargetable={
                    targetableForDebuff || targetableForUlt || targetableForSwap
                  }
                  targetTone={
                    targetableForUlt
                      ? 'ult'
                      : targetableForSwap
                        ? 'chaos'
                        : 'debuff'
                  }
                  isLunging={lungingUid === unit.uid}
                  isHit={hitUids.includes(unit.uid)}
                  floatingPopups={popupsByUnit[unit.uid] || []}
                  onCardClick={handleUnitCardClick}
                  onDropCard={handleDropCardOnUnit}
                />
              );
            })}
          </div>
        </section>

        {/* TENGAH MEJA: Chaos Drop Zone + AP + Tombol Execute Clash (Log dipindah ke Drawer) */}
        <section className="grid gap-1.5 rounded-lg border border-slate-800/90 bg-[#090d16]/75 p-2 backdrop-blur-md md:gap-3 md:rounded-xl md:p-3 lg:grid-cols-12">
          {/* Chaos Drop Zone (7 cols) */}
          <div className="lg:col-span-7">
            <div
              onMouseEnter={() => {
                if (!isPlayerBusy && isChaosActive) playCardHover();
              }}
              onDragOver={(e) => {
                if (isPlayerBusy || !isChaosActive) return;
                e.preventDefault();
                setIsChaosZoneOver(true);
              }}
              onDragLeave={() => setIsChaosZoneOver(false)}
              onDrop={handleDropOnChaosZone}
              onClick={handleClickChaosZone}
              className={`relative flex h-full min-h-[54px] touch-manipulation flex-col items-center justify-center rounded-md border-2 border-dashed p-1.5 text-center transition-all md:min-h-[104px] md:rounded-lg md:p-3 ${
                isDragOverChaos(isChaosZoneOver, isChaosActive, isPlayerBusy)
              }`}
            >
              {aiShowcase ? (
                <div className="w-full space-y-0.5 rounded-md border border-rose-500/40 bg-rose-950/50 p-1.5 md:space-y-1 md:p-3">
                  <p className="font-mono text-[9px] font-extrabold uppercase tracking-[0.2em] text-rose-300 md:text-[10px]">
                    {isPvp ? `${opponentName} MEMAINKAN` : 'AI MEMAINKAN'} {aiShowcase.kind}
                  </p>
                  <p className="font-display text-xs font-bold text-white md:text-base">{aiShowcase.title}</p>
                  <p className="line-clamp-2 text-[10px] text-slate-300 md:line-clamp-none md:text-xs">{aiShowcase.desc}</p>
                </div>
              ) : clashLabel ? (
                <div className="flex items-center gap-2 md:block md:space-y-1">
                  <Swords className="mx-auto h-4 w-4 animate-pulse text-amber-300 md:h-6 md:w-6" />
                  <p className="font-display text-xs font-bold text-amber-200 md:text-sm">{clashLabel}</p>
                </div>
              ) : pendingSoulSwap ? (
                <div className="w-full space-y-1.5 rounded-md border border-fuchsia-400/50 bg-fuchsia-950/40 p-2 md:space-y-2 md:p-2.5">
                  <p className="font-display text-[11px] font-bold text-fuchsia-200 md:text-xs">
                    {!pendingSoulSwap.allyUid
                      ? 'Soul Swap (1/2): Tap 1 Karaktermu di bawah'
                      : 'Soul Swap (2/2): Tap 1 Lawan di atas'}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickRandomSoulSwap();
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded bg-fuchsia-500/30 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-fuchsia-500/50 md:text-[11px]"
                    >
                      <Shuffle className="h-3 w-3" /> Acak Cepat
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingSoulSwap(null);
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 md:text-[11px]"
                    >
                      <X className="h-3 w-3" /> Batal
                    </button>
                  </div>
                </div>
              ) : pendingUltimateCaster ? (
                <div className="flex w-full items-center justify-between gap-2 rounded-md border border-amber-400/60 bg-amber-950/35 p-2 md:flex-col md:p-2.5">
                  <p className="font-display text-[11px] font-bold text-amber-200 md:text-xs">
                    Tap 1 Lawan untuk{' '}
                    <span className="text-white">
                      {pendingUltimateCaster.ultimate.name}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingUltimateCaster(null);
                    }}
                    className="inline-flex shrink-0 touch-manipulation cursor-pointer items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 md:text-[11px]"
                  >
                    <X className="h-3 w-3" /> Batal
                  </button>
                </div>
              ) : isChaosActive ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClickChaosZone();
                  }}
                  className="clip-tag-chamfer inline-flex touch-manipulation cursor-pointer items-center gap-2 bg-gradient-to-r from-fuchsia-600 via-purple-500 to-cyan-500 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(217,70,239,0.6)] transition hover:brightness-110 active:scale-95 md:px-5 md:py-2.5 md:text-sm"
                >
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Activate Chaos: {activeCard?.name}
                </button>
              ) : (
                <div className="flex items-center gap-2 md:flex-col md:gap-0.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-fuchsia-400/70 md:mb-1 md:h-5 md:w-5" />
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-fuchsia-200 md:text-xs md:tracking-[0.22em]">
                      Chaos Drop Zone
                    </p>
                    <p className="hidden font-mono text-[10.5px] text-slate-400 md:mt-1 md:block">
                      Drag atau tap kartu lalu tap target (Sekutu / Lawan / Chaos Zone).
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* AP Indicator + Execute Clash Button (5 cols) */}
          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/85 p-2 md:rounded-lg md:p-3 lg:col-span-5 lg:flex-col lg:justify-between">
            <div className="flex items-center gap-2 lg:justify-between">
              <div>
                <div className="hidden font-mono text-[9.5px] font-bold uppercase tracking-widest text-slate-400 md:block">
                  // ACTION POINTS
                </div>
                <div className="flex items-center gap-1 font-display text-sm font-bold text-amber-300 md:mt-0.5 md:gap-1.5 md:text-lg">
                  <Zap className="h-3.5 w-3.5 text-amber-400 md:h-4 md:w-4" />
                  AP: {view.ap}/{view.maxAp}
                </div>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: view.maxAp }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-full transition-all md:h-3 md:w-3 ${
                      idx < view.ap
                        ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]'
                        : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            {hasHannahDiscountAvailable && (
              <p className="hidden font-mono text-[10px] font-semibold text-cyan-300 md:block">
                ★ Pasif Hannah: Buff pertama giliran ini -1 AP
              </p>
            )}

            <button
              type="button"
              disabled={isPlayerBusy}
              onMouseEnter={() => {
                if (!isPlayerBusy) playMenuHover();
              }}
              onClick={handleExecuteTurnAndClash}
              className={`clip-tag-chamfer flex touch-manipulation items-center justify-center gap-1.5 px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition-transform md:w-full md:gap-2 md:px-4 md:py-2.5 md:text-xs ${
                isPlayerBusy
                  ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                  : 'cursor-pointer bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.45)] hover:brightness-110 active:scale-[0.98]'
              }`}
            >
              <Swords className="h-3.5 w-3.5 md:h-4 md:w-4" />
              {isAwaitingHost ? (
                <span>Awaiting Host...</span>
              ) : isWaitingForOpponent ? (
                <span>Menunggu Lawan...</span>
              ) : isPvp && isHost ? (
                <span>Akhiri Giliran (Lawan)</span>
              ) : (
                <>
                  <span>Execute Clash</span>
                  <span className="hidden md:inline">/ Akhiri Giliran</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* BARIS BAWAH: 4 Kartu Karakter Pemain */}
        <section aria-label="Player Squad">
          <div className="mb-0.5 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-sky-300/90 md:mb-1 md:text-[11px]">
            <span>{playerProfile?.username || 'Squad Pemain'}</span>
            {selectedCardId && (
              <button
                type="button"
                onClick={() => setSelectedCardId(null)}
                className="touch-manipulation cursor-pointer text-[10px] font-semibold text-amber-300 hover:underline md:text-[11px]"
              >
                Batalkan Pilihan
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5 md:gap-2.5">
            {view.bottomTeam.map((unit) => {
              const targetableForBuff =
                !isPlayerBusy && isBuffActive && unit.id !== 'gojo';
              const targetableForSwap =
                !isPlayerBusy &&
                Boolean(pendingSoulSwap && !pendingSoulSwap.allyUid);

              return (
                <CharacterCard
                  key={unit.uid}
                  unit={unit}
                  isPlayerSide
                  isTargetable={targetableForBuff || targetableForSwap}
                  targetTone={targetableForSwap ? 'chaos' : 'buff'}
                  isSelected={pendingSoulSwap?.allyUid === unit.uid}
                  isLunging={lungingUid === unit.uid}
                  isHit={hitUids.includes(unit.uid)}
                  floatingPopups={popupsByUnit[unit.uid] || []}
                  canUseUltimate={!isPlayerBusy}
                  onCardClick={handleUnitCardClick}
                  onUltimateClick={handlePlayerUltimateClick}
                  onDropCard={handleDropCardOnUnit}
                />
              );
            })}
          </div>
        </section>

        {/* TANGAN PEMAIN: Bottom Hand Fan */}
        <section aria-label="Player Hand Fan" className="relative pt-0.5 pb-1 md:pt-2 md:pb-4">
          <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-slate-400 md:mb-2 md:text-[11px]">
            <span>Hand ({view.hand.length})</span>
            <span className="truncate font-normal text-slate-400">
              {isWaitingForOpponent
                ? `MENUNGGU LAWAN (${opponentName})...`
                : selectedCardId
                  ? isBuffActive
                    ? 'Tap kartu timmu di atas untuk Buff!'
                    : isDebuffActive
                      ? 'Tap kartu musuh di atas untuk Debuff!'
                      : 'Tap tombol Activate Chaos di tengah!'
                  : 'Tap kartu lalu tap target'}
            </span>
          </div>

          <div className="relative w-full overflow-x-auto pb-1">
            {isWaitingForOpponent && (
              <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-lg bg-slate-950/65 backdrop-blur-[1px]">
                <span className="clip-tag-chamfer inline-flex items-center gap-2 border border-rose-400/60 bg-rose-950/90 px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-rose-200 shadow-xl">
                  <Lock className="h-3.5 w-3.5" />
                  MENUNGGU LAWAN...
                </span>
              </div>
            )}

            <div className="mx-auto flex min-h-[168px] w-max items-end -space-x-3 px-4 pt-6 pb-2 sm:-space-x-2 md:min-h-[272px] md:-space-x-3 md:pt-8 md:pb-4">
              {view.hand.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 px-6 py-6 text-xs text-slate-500">
                  Tidak ada kartu tersisa pada giliran ini.
                </div>
              ) : (
                view.hand.map((card, idx) => {
                  const effCost = getEffectiveApCost(gameState, view.mySide, card);
                  const canAfford = view.ap >= effCost;
                  const isSelected = selectedCardId === card.instanceId;

                  return (
                    <ActionCard
                      key={card.instanceId}
                      card={card}
                      effectiveApCost={effCost}
                      canAfford={canAfford}
                      isSelected={isSelected}
                      index={idx}
                      total={gameState[mySide].hand.length}
                      disabled={isPlayerBusy}
                      onSelect={(c) => {
                        playCardSelect();
                        setSelectedCardId((prev) =>
                          prev === c.instanceId ? null : c.instanceId
                        );
                      }}
                      onDragStartCard={(c) => {
                        playCardSelect();
                        setDraggingCard(c);
                        setSelectedCardId(c.instanceId);
                      }}
                      onDragEndCard={() => setDraggingCard(null)}
                    />
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function isDragOverChaos(isChaosZoneOver, isChaosActive, isPlayerBusy) {
  if (isPlayerBusy) {
    return 'border-slate-800 bg-slate-950/50';
  }
  if (isChaosZoneOver && isChaosActive) {
    return 'border-cyan-300 bg-fuchsia-950/80 ring-4 ring-fuchsia-400/60 scale-[1.02] cursor-pointer shadow-[0_0_32px_rgba(217,70,239,0.65)]';
  }
  if (isChaosActive) {
    return 'border-fuchsia-400 bg-fuchsia-950/30 cursor-pointer ring-2 ring-fuchsia-400/40 shadow-[0_0_20px_rgba(217,70,239,0.3)]';
  }
  return 'border-slate-700/80 bg-slate-950/60';
}
