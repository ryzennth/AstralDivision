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
} from 'lucide-react';
import CharacterCard from './CharacterCard.jsx';
import ActionCard from './ActionCard.jsx';
import UltimateOverlay from './UltimateOverlay.jsx';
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

export default function DuelTable({ playerCharIds, onBackToDraft }) {
  const [gameState, setGameState] = useState(() => createDuelState(playerCharIds));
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
  const [aiShowcase, setAiShowcase] = useState(null);
  const [lungingUid, setLungingUid] = useState(null);
  const [hitUids, setHitUids] = useState([]);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [clashLabel, setClashLabel] = useState(null);

  const runTokenRef = useRef(0);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
    };
  }, []);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const isPlayerBusy =
    gameState.phase !== 'PLAYER_ACTION' ||
    gameState.winner !== null ||
    Boolean(ultimateOverlayChar);

  const activeCard =
    draggingCard ||
    gameState.player.hand.find((c) => c.instanceId === selectedCardId) ||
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

  const spawnFloatingPopups = (events) => {
    if (!events || events.length === 0) return;
    const additions = {};

    events.forEach((ev) => {
      const targetUid = ev.targetUid || ev.toUid;
      if (!targetUid) return;

      let text = '';
      let tone = 'damage';

      if (ev.type === 'damage') {
        if (ev.damage > 0) {
          text = `-${ev.damage}`;
          tone = 'damage';
        } else if (ev.shieldAbsorbed > 0) {
          text = `Block -${ev.shieldAbsorbed}`;
          tone = 'shield';
        }
      } else if (ev.type === 'heal' && ev.amount > 0) {
        text = `+${ev.amount} HP`;
        tone = 'heal';
      } else if (ev.type === 'shield' && ev.amount > 0) {
        text = `+${ev.amount} Shield`;
        tone = 'shield';
      } else if (ev.type === 'buff') {
        text = ev.label || 'BUFF';
        tone = 'buff';
      } else if (ev.type === 'debuff' || ev.type === 'reflect') {
        text = ev.label || 'DEBUFF';
        tone = 'chaos';
      } else if (ev.type === 'chaos') {
        text = ev.label || 'CHAOS!';
        tone = 'chaos';
      }

      if (!text) return;
      if (!additions[targetUid]) additions[targetUid] = [];
      additions[targetUid].push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        tone,
      });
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

  const handlePlayCard = (cardInstanceId, targets = {}) => {
    if (isPlayerBusy) return;
    const card = gameState.player.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card) return;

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

    const res = playCard(gameState, 'player', cardInstanceId, targets);
    if (!res.ok) return;

    playCardDrop();
    if (card.category === 'BUFF') playBuff();
    else if (card.category === 'DEBUFF') playDebuff();
    else if (card.category === 'CHAOS') playChaos();

    setGameState(res.state);
    setSelectedCardId(null);
    setDraggingCard(null);
    setPendingSoulSwap(null);
    spawnFloatingPopups(res.events);

    if (res.chaosBanner) {
      showChaosDramaticBanner(res.chaosBanner);
    }
  };

  const handleDropOnChaosZone = (e) => {
    e.preventDefault();
    setIsChaosZoneOver(false);
    if (isPlayerBusy) return;
    const cardInstanceId = e.dataTransfer.getData('text/plain');
    const card = gameState.player.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card || card.category !== 'CHAOS') return;
    handlePlayCard(cardInstanceId);
  };

  const handleClickChaosZone = () => {
    if (isPlayerBusy || !selectedCardId) return;
    const card = gameState.player.hand.find((c) => c.instanceId === selectedCardId);
    if (!card || card.category !== 'CHAOS') return;
    handlePlayCard(selectedCardId);
  };

  const executePlayerUltimateWithCutin = async (casterUnit, targetUid) => {
    const token = runTokenRef.current;
    setUltimateOverlayChar(casterUnit);
    playUltimate();
    await sleep(1400);
    if (runTokenRef.current !== token) return;
    setUltimateOverlayChar(null);

    const res = activateUltimate(stateRef.current, casterUnit.uid, targetUid);
    if (res.ok) {
      setGameState(res.state);
      spawnFloatingPopups(res.events);
      triggerScreenShake();
    }
  };

  const handleUnitCardClick = (unit) => {
    if (isPlayerBusy) return;

    // 1. Mode pilih target Soul Swap
    if (pendingSoulSwap) {
      if (!pendingSoulSwap.allyUid && unit.side === 'player') {
        playCardSelect();
        setPendingSoulSwap((prev) => ({ ...prev, allyUid: unit.uid }));
        return;
      }
      if (pendingSoulSwap.allyUid && unit.side === 'ai') {
        handlePlayCard(pendingSoulSwap.cardInstanceId, {
          allyUid: pendingSoulSwap.allyUid,
          enemyUid: unit.uid,
        });
        return;
      }
      return;
    }

    // 2. Mode pilih target Ultimate single/two enemy
    if (pendingUltimateCaster && unit.side === 'ai') {
      const caster = pendingUltimateCaster;
      setPendingUltimateCaster(null);
      executePlayerUltimateWithCutin(caster, unit.uid);
      return;
    }

    // 3. Mode Click-to-Target kartu Buff / Debuff
    if (!selectedCardId) return;
    const card = gameState.player.hand.find((c) => c.instanceId === selectedCardId);
    if (!card) return;

    if (card.category === 'BUFF' && unit.side === 'player') {
      handlePlayCard(card.instanceId, { targetUid: unit.uid });
    } else if (card.category === 'DEBUFF' && unit.side === 'ai') {
      handlePlayCard(card.instanceId, { targetUid: unit.uid });
    }
  };

  const handleDropCardOnUnit = (cardInstanceId, unit) => {
    if (isPlayerBusy) return;
    const card = gameState.player.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card) return;
    if (card.category === 'BUFF' && unit.side === 'player') {
      handlePlayCard(cardInstanceId, { targetUid: unit.uid });
    } else if (card.category === 'DEBUFF' && unit.side === 'ai') {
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

  const handleExecuteTurnAndClash = async () => {
    if (isPlayerBusy) return;
    const token = ++runTokenRef.current;

    setSelectedCardId(null);
    setPendingUltimateCaster(null);
    setPendingSoulSwap(null);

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

        const res = activateUltimate(working, action.casterUid, action.targetUid);
        if (!res.ok) break;
        working = res.state;
        setAiShowcase({
          kind: 'ULTIMATE',
          title: `${caster?.name}: ${caster?.ultimate.name}`,
          desc: caster?.ultimate.desc,
        });
        setGameState(working);
        spawnFloatingPopups(res.events);
        triggerScreenShake();
        await sleep(950);
        if (runTokenRef.current !== token) return;
      } else if (action.type === 'CARD') {
        const cardObj = working.ai.hand.find(
          (c) => c.instanceId === action.cardInstanceId
        );
        const res = playCard(working, 'ai', action.cardInstanceId, action.targets);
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
        spawnFloatingPopups(res.events);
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

      const clashRes = resolveSingleClashActor(working, actorUid);
      working = clashRes.state;

      if (!clashRes.skipped) {
        playHit();
        setLungingUid(actorUid);
        setClashLabel(`${actorBefore.name} (SPD ${actorBefore.speed}) menyerang!`);
      } else {
        setClashLabel(`${actorBefore.name} terhenti oleh segel!`);
      }

      setGameState(working);
      spawnFloatingPopups(clashRes.events);

      await sleep(clashRes.skipped ? 460 : 640);
      if (runTokenRef.current !== token) return;
      setLungingUid(null);
    }

    setClashLabel(null);

    // 3. End-Turn Resolution (Spirit Sickness, cooldown durasi, refill tangan & AP)
    if (working.phase !== 'FINISHED') {
      const endRes = resolveEndTurnPhase(working);
      working = endRes.state;
      setGameState(working);
      spawnFloatingPopups(endRes.events);
    }
  };

  const handleRematch = () => {
    runTokenRef.current += 1;
    setSelectedCardId(null);
    setPendingUltimateCaster(null);
    setPendingSoulSwap(null);
    setUltimateOverlayChar(null);
    setChaosBanner(null);
    setAiShowcase(null);
    setClashLabel(null);
    setGameState(createDuelState(playerCharIds));
  };

  const handleQuickRandomSoulSwap = () => {
    if (!pendingSoulSwap) return;
    const aliveAllies = getAliveUnits(gameState.player);
    const aliveEnemies = getAliveUnits(gameState.ai);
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
    getAliveUnits(gameState.player).some((u) => u.id === 'hannah') &&
    !gameState.player.usedFirstBuffDiscount;

  return (
    <div
      className={`relative min-h-[100dvh] flex flex-col bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.13),_transparent_45%),radial-gradient(ellipse_at_bottom,_rgba(56,189,248,0.13),_transparent_50%),#05060b] px-1.5 py-1.5 text-slate-100 sm:px-3 sm:py-2.5 md:px-5 md:py-4 ${
        screenShaking ? 'animate-screen-shake' : ''
      }`}
    >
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
              {gameState.winner === 'player' ? (
                <Trophy className="h-7 w-7 text-amber-300" />
              ) : (
                <Skull className="h-7 w-7 text-rose-400" />
              )}
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">
              {gameState.winner === 'player'
                ? 'VICTORY — ASTRAL SUPREMACY!'
                : gameState.winner === 'ai'
                  ? 'DEFEAT — SQUAD WIPED'
                  : 'DOUBLE KO — DRAW'}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Duel berakhir pada Ronde {gameState.turn}.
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
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={onBackToDraft}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-slate-700"
              >
                <Users className="h-4 w-4" />
                Ganti Squad (Draft)
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-1.5 md:gap-3">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-[10px] md:gap-2 md:px-4 md:py-2 md:text-xs">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="font-black tracking-wider text-fuchsia-300">
              <span className="sm:hidden">ASTRAL</span>
              <span className="hidden sm:inline">ASTRAL DIVISION</span>
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300 md:px-2">
              R{gameState.turn}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Layers className="h-3 w-3 text-cyan-400 md:h-3.5 md:w-3.5" />
              <span className="hidden sm:inline">Shared Deck:</span>
              <strong className="text-slate-200">{gameState.deck.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            <span
              className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider md:px-2.5 md:text-[11px] ${
                gameState.phase === 'PLAYER_ACTION'
                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                  : gameState.phase === 'AI_ACTION'
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
              }`}
            >
              {gameState.phase === 'PLAYER_ACTION'
                ? 'Giliranmu'
                : gameState.phase === 'AI_ACTION'
                  ? 'AI Turn...'
                  : gameState.phase === 'CLASH'
                    ? 'Clash!'
                    : 'Selesai'}
            </span>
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
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={onBackToDraft}
              className="touch-manipulation cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 hover:text-white md:px-2.5 md:text-[11px]"
            >
              Draft
            </button>
          </div>
        </div>

        {/* BARIS ATAS: 4 Kartu Karakter AI */}
        <section aria-label="AI Squad">
          <div className="mb-0.5 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-rose-300/90 md:mb-1 md:text-[11px]">
            <span>AI Squad (Hand: {gameState.ai.hand.length})</span>
            <span className="font-mono text-slate-400">AI AP: {gameState.ai.ap}/{gameState.ai.maxAp}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 md:gap-2.5">
            {gameState.ai.units.map((unit) => {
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

        {/* TENGAH MEJA: Chaos Drop Zone + Battle Log + AP + Tombol Execute Clash */}
        <section className="grid gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/65 p-2 backdrop-blur-md md:gap-3 md:rounded-2xl md:p-3 lg:grid-cols-12">
          {/* Chaos Drop Zone (5 cols) */}
          <div className="lg:col-span-5">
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
              className={`relative flex h-full min-h-[54px] touch-manipulation flex-col items-center justify-center rounded-lg border-2 border-dashed p-1.5 text-center transition-all md:min-h-[124px] md:rounded-xl md:p-3 ${
                isDragOverChaos(isChaosZoneOver, isChaosActive, isPlayerBusy)
              }`}
            >
              {aiShowcase ? (
                <div className="w-full space-y-0.5 rounded-lg border border-rose-500/40 bg-rose-950/50 p-1.5 md:space-y-1 md:p-3">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-rose-300 md:text-[10px]">
                    AI MEMAINKAN {aiShowcase.kind}
                  </p>
                  <p className="text-xs font-black text-white md:text-base">{aiShowcase.title}</p>
                  <p className="line-clamp-2 text-[10px] text-slate-300 md:line-clamp-none md:text-xs">{aiShowcase.desc}</p>
                </div>
              ) : clashLabel ? (
                <div className="flex items-center gap-2 md:block md:space-y-1">
                  <Swords className="mx-auto h-4 w-4 animate-pulse text-amber-300 md:h-6 md:w-6" />
                  <p className="text-xs font-extrabold text-amber-200 md:text-sm">{clashLabel}</p>
                </div>
              ) : pendingSoulSwap ? (
                <div className="w-full space-y-1.5 rounded-lg border border-fuchsia-400/50 bg-fuchsia-950/40 p-2 md:space-y-2 md:p-2.5">
                  <p className="text-[11px] font-bold text-fuchsia-200 md:text-xs">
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
                <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-amber-400/60 bg-amber-950/35 p-2 md:flex-col md:p-2.5">
                  <p className="text-[11px] font-bold text-amber-200 md:text-xs">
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
                  className="inline-flex touch-manipulation cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-600 via-purple-500 to-cyan-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[0_0_24px_rgba(217,70,239,0.6)] transition hover:brightness-110 active:scale-95 md:px-5 md:py-2.5 md:text-sm"
                >
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Activate Chaos: {activeCard?.name}
                </button>
              ) : (
                <div className="flex items-center gap-2 md:flex-col md:gap-0.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-fuchsia-400/70 md:mb-1 md:h-5 md:w-5" />
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-fuchsia-200 md:text-xs md:tracking-[0.2em]">
                      Chaos Drop Zone
                    </p>
                    <p className="hidden text-[11px] text-slate-400 md:mt-1 md:block">
                      Drag atau tap kartu lalu tap target (Sekutu / Lawan / Chaos Zone).
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Battle Log Singkat (4 cols) */}
          <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-950/80 p-1.5 md:rounded-xl md:p-2.5 lg:col-span-4">
            <div className="mb-0.5 hidden items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400 md:mb-1.5 md:flex">
              <span>Battle Telemetry</span>
              <span>Log Terakhir</span>
            </div>
            <div className="h-10 space-y-0.5 overflow-y-auto pr-1 text-[9.5px] leading-tight md:h-24 md:space-y-1 md:text-[11px] md:leading-snug">
              {gameState.logs.slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded px-1.5 py-0.5 ${
                    entry.tone === 'chaos'
                      ? 'bg-fuchsia-500/15 text-fuchsia-200'
                      : entry.tone === 'ultimate'
                        ? 'bg-amber-500/15 text-amber-200'
                        : entry.tone === 'buff'
                          ? 'text-sky-300'
                          : entry.tone === 'debuff'
                            ? 'text-rose-300'
                            : entry.tone === 'clash'
                              ? 'text-slate-200'
                              : 'text-slate-400'
                  }`}
                >
                  <span className="mr-1 font-mono text-[10px] text-slate-500">
                    [R{entry.turn}]
                  </span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>

          {/* AP Indicator + Execute Clash Button (3 cols) */}
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 p-2 md:rounded-xl md:p-3 lg:col-span-3 lg:flex-col lg:items-stretch">
            <div className="flex items-center gap-2 lg:justify-between">
              <div>
                <div className="hidden text-[10px] font-bold uppercase tracking-widest text-slate-400 md:block">
                  Action Points
                </div>
                <div className="flex items-center gap-1 text-sm font-black text-amber-300 md:mt-0.5 md:gap-1.5 md:text-lg">
                  <Zap className="h-3.5 w-3.5 text-amber-400 md:h-4 md:w-4" />
                  AP: {gameState.player.ap}/{gameState.player.maxAp}
                </div>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: gameState.player.maxAp }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-full transition-all md:h-3 md:w-3 ${
                      idx < gameState.player.ap
                        ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]'
                        : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            {hasHannahDiscountAvailable && (
              <p className="hidden text-[10px] font-semibold text-cyan-300 md:block">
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
              className={`flex touch-manipulation items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-black uppercase tracking-wider transition-all md:w-full md:gap-2 md:rounded-xl md:px-4 md:py-3 md:text-xs ${
                isPlayerBusy
                  ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                  : 'cursor-pointer bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.45)] hover:brightness-110 active:scale-[0.98]'
              }`}
            >
              <Swords className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span>Execute Clash</span>
              <span className="hidden md:inline">/ Akhiri Giliran</span>
            </button>
          </div>
        </section>

        {/* BARIS BAWAH: 4 Kartu Karakter Pemain */}
        <section aria-label="Player Squad">
          <div className="mb-0.5 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-sky-300/90 md:mb-1 md:text-[11px]">
            <span>Squad Pemain</span>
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
            {gameState.player.units.map((unit) => {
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
        <section aria-label="Player Hand Fan" className="pt-0.5 pb-1 md:pt-2 md:pb-4">
          <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-widest text-slate-400 md:mb-2 md:text-[11px]">
            <span>Hand ({gameState.player.hand.length})</span>
            <span className="truncate font-normal text-slate-400">
              {selectedCardId
                ? isBuffActive
                  ? 'Tap kartu timmu di atas untuk Buff!'
                  : isDebuffActive
                    ? 'Tap kartu musuh di atas untuk Debuff!'
                    : 'Tap tombol Activate Chaos di tengah!'
                : 'Tap kartu lalu tap target'}
            </span>
          </div>

          <div className="w-full overflow-x-auto pb-1">
            <div className="mx-auto flex min-h-[168px] w-max items-end -space-x-3 px-4 pt-6 pb-2 sm:-space-x-2 md:min-h-[272px] md:-space-x-3 md:pt-8 md:pb-4">
              {gameState.player.hand.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 px-6 py-6 text-xs text-slate-500">
                  Tidak ada kartu tersisa. Tekan Execute Clash!
                </div>
              ) : (
                gameState.player.hand.map((card, idx) => {
                  const effCost = getEffectiveApCost(gameState, 'player', card);
                  const canAfford = gameState.player.ap >= effCost;
                  const isSelected = selectedCardId === card.instanceId;

                  return (
                    <ActionCard
                      key={card.instanceId}
                      card={card}
                      effectiveApCost={effCost}
                      canAfford={canAfford}
                      isSelected={isSelected}
                      index={idx}
                      total={gameState.player.hand.length}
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
