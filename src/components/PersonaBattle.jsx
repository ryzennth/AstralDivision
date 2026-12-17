import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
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
  const [selectedCommand, setSelectedCommand] = useState('SKILL'); // 'ATTACK' | 'SKILL' | 'ULTIMATE' | null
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

  // Default target ke musuh hidup pertama (prioritas yang lemah terhadap skill jika SKILL dipilih)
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
  }, [battle.phase, battle.winner, battle.aiDifficulty, battle.round, battle.playerUnits, playerProfile?.id, onMatchRecorded]);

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
      triggerBanner('AP tidak cukup! Pakai Attack atau Guard (+1 AP)');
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
    triggerBanner(`BATON PASS → ${battle.playerUnits.find((u) => u.uid === recipientUid)?.name.split(' ')[0]}!`);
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

  const renderUnitTile = (unit, isEnemy) => {
    const el = ELEMENTS[unit.element] || ELEMENTS.PUR;
    const weakEl = ELEMENTS[unit.weaknessElement] || ELEMENTS.ABY;
    const isActing = battle.activeUid === unit.uid && unit.alive;
    const isSelectedTarget = isEnemy && selectedTargetUid === unit.uid && unit.alive;
    const isBatonTarget =
      !isEnemy &&
      batonMode &&
      batonCandidates.some((c) => c.uid === unit.uid);
    const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
    const popups = popupsByUnit[unit.uid] || [];

    const matchesActiveWeakness =
      isEnemy &&
      unit.alive &&
      activeActor &&
      activeActor.side === 'player' &&
      activeActor.element === unit.weaknessElement;

    return (
      <button
        key={unit.uid}
        type="button"
        disabled={!unit.alive || (!isEnemy && !isBatonTarget)}
        onClick={() => {
          if (!unit.alive) return;
          if (isBatonTarget) {
            handleBatonPassClick(unit.uid);
            return;
          }
          if (isEnemy && isPlayerTurn && !isBusy) {
            playSfx('tab_switch');
            setSelectedTargetUid(unit.uid);
          }
        }}
        className={`relative flex flex-col justify-between overflow-visible rounded-[2px] border p-1.5 text-left transition [@media(max-height:500px)]:p-1 ${
          !unit.alive
            ? 'border-white/[0.06] bg-[#121316]/75 opacity-45 grayscale cursor-not-allowed'
            : isBatonTarget
              ? 'cursor-pointer border-[#6BA384] bg-[#22262F] ring-1 ring-[#6BA384]'
              : isSelectedTarget
                ? 'cursor-pointer border-[#C76D6D] bg-[#22262F] ring-1 ring-[#C76D6D]'
                : isActing
                  ? 'border-[#0184FF] bg-[#22262F] ring-1 ring-[#0184FF]'
                  : 'border-white/[0.08] bg-[#181B21] hover:border-white/25'
        }`}
      >
        {/* Floating Damage / WEAK Popups */}
        {popups.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 -top-2 z-30 flex flex-col items-center gap-0.5">
            {popups.map((p) => (
              <span
                key={p.id}
                className={`animate-float-up rounded-[2px] px-1.5 py-0.5 font-display text-[10px] font-bold shadow-lg ${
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
        )}

        {/* Portrait + Badges */}
        <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[2px] bg-[#111317] [@media(max-height:500px)]:aspect-[16/10]">
          <CharacterArt
            src={unit.portrait}
            fallbackSrc={unit.fallbackPortrait}
            alt={unit.name}
            name={unit.name}
            ambientColor={unit.ambientColor}
            className="h-full w-full object-cover object-top"
          />

          <div className="pointer-events-none absolute left-1 top-1 flex flex-wrap gap-0.5">
            <span className={`rounded-[2px] border px-1 py-0 text-[8px] font-bold ${el.badgeClass}`}>
              {unit.element}
            </span>
            {isEnemy && (
              <span
                title={`Kelemahan: ${weakEl.name}`}
                className={`rounded-[2px] px-1 py-0 text-[8px] font-bold ${
                  matchesActiveWeakness
                    ? 'bg-[#C8A97E] text-[#111317]'
                    : 'bg-black/80 text-[#ECEEF2]'
                }`}
              >
                WK:{unit.weaknessElement}
              </span>
            )}
          </div>

          {unit.isDown && unit.alive && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55">
              <span className="-rotate-6 rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#111317]">
                DOWN!
              </span>
            </div>
          )}

          {unit.guarding && unit.alive && (
            <span className="pointer-events-none absolute bottom-1 right-1 rounded-[2px] bg-[#6BA384] px-1 py-0.5 text-[8px] font-bold text-[#111317]">
              GUARD
            </span>
          )}

          {unit.batonPassStacks > 0 && !isEnemy && unit.alive && (
            <span className="pointer-events-none absolute right-1 top-1 rounded-[2px] bg-[#0184FF] px-1 py-0.5 text-[8px] font-bold text-white">
              +{unit.batonPassStacks * 20}%
            </span>
          )}
        </div>

        {/* Name + HP + Shield/Ult */}
        <div className="mt-1 space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate font-display text-[11px] font-bold text-[#ECEEF2] [@media(max-height:500px)]:text-[10px]">
              {unit.name.split(' ')[0]}
            </span>
            <span className="text-[9.5px] font-bold tabular-nums text-[#6BA384]">
              {unit.hp}
            </span>
          </div>

          <div className="relative h-1.5 w-full overflow-hidden rounded-[2px] bg-[#111317]">
            <div
              className={`h-full transition-all duration-300 ${
                hpPct > 50 ? 'bg-[#6BA384]' : hpPct > 25 ? 'bg-[#C8A97E]' : 'bg-[#C76D6D]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          {!isEnemy && (
            <div className="flex items-center justify-between text-[8.5px] tabular-nums text-[#9499A6]">
              <span>ULT {unit.ultimateGauge}%</span>
              {unit.shield > 0 && (
                <span className="font-bold text-[#5B8FB9]">+{unit.shield} SHD</span>
              )}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="cyber-duel-bg safe-area-shell relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#111317] p-1.5 text-[#ECEEF2] select-none sm:p-2.5 [@media(max-height:500px)]:p-1">
      {/* Compact Top Bar (h-9 on mobile landscape) */}
      <header className="mb-1.5 flex h-9 shrink-0 items-center justify-between gap-1.5 rounded-[2px] border border-white/[0.08] bg-[#181B21] px-2.5 lg:h-10 [@media(max-height:500px)]:mb-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="rounded-[2px] bg-[#0184FF] px-1.5 py-0.5 font-display text-[10px] font-bold text-white">
            ASTRAL BREAK
          </span>
          <span className="rounded-[2px] bg-[#111317] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#ECEEF2]">
            R{battle.round}
          </span>

          {/* Dynamic SPD Turn Order Portraits */}
          <div className="hidden min-w-0 items-center gap-1 sm:flex">
            {turnOrder.slice(0, 6).map((u, idx) => (
              <div
                key={`turn-${u.uid}-${idx}`}
                title={`#${idx + 1} ${u.name} (SPD ${u.speed})`}
                className={`relative h-6 w-6 shrink-0 overflow-hidden rounded-[2px] border ${
                  idx === 0
                    ? 'border-[#C8A97E] ring-1 ring-[#C8A97E]'
                    : u.side === 'player'
                      ? 'border-[#0184FF]/65'
                      : 'border-[#C76D6D]/65'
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

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#111317] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#0184FF]">
            <Zap className="h-3 w-3 text-[#C8A97E]" />
            {battle.playerAp}/{battle.maxAp} AP
          </span>

          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                onOpenGuide();
              }}
              aria-label="Codex"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317] text-[#5B8FB9] hover:text-white"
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
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[#111317] px-2 text-[10px] font-semibold tabular-nums text-[#ECEEF2]"
          >
            <ScrollText className="h-3 w-3 text-[#5B8FB9]" />
            <span>{battle.logs.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            aria-label="Toggle Sound"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317] text-[#9499A6]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-[#C76D6D]" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-[#111317] px-2 text-[10px] font-bold text-[#C76D6D] hover:bg-[#22262F]"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Split Arena: Left Squads (Enemies + Allies) | Right Skewed Command Wheel */}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-2 md:grid-cols-[1.45fr_1fr] lg:grid-cols-[1.6fr_1fr]">
        {/* Left: Enemies (Top) & Player Party (Bottom) */}
        <section className="flex min-h-0 flex-col justify-between gap-1.5 overflow-hidden">
          <div className="rounded-[2px] border border-white/[0.08] bg-[#181B21]/75 p-1.5 [@media(max-height:500px)]:p-1">
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[#9499A6]">
              <span>Enemy Party (Tap untuk pilih target)</span>
              <span className="tabular-nums text-[#C76D6D]">Enemy AP {battle.enemyAp}/{battle.maxAp}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {battle.enemyUnits.map((u) => renderUnitTile(u, true))}
            </div>
          </div>

          {bannerFlash && (
            <div className="shrink-0 rounded-[2px] bg-[#C8A97E] px-3 py-1 text-center font-display text-[12px] font-bold text-[#111317]">
              {bannerFlash}
            </div>
          )}

          <div className="rounded-[2px] border border-white/[0.08] bg-[#181B21]/75 p-1.5 [@media(max-height:500px)]:p-1">
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[#9499A6]">
              <span>{batonMode ? 'Ketuk Rekan Tim untuk Baton Pass!' : 'Your Party'}</span>
              {batonMode && (
                <button
                  type="button"
                  onClick={() => setBatonMode(false)}
                  className="cursor-pointer font-bold text-[#C76D6D]"
                >
                  Batal Pass
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {battle.playerUnits.map((u) => renderUnitTile(u, false))}
            </div>
          </div>
        </section>

        {/* Right: Active Actor + 4 Skewed Persona Action Commands + 1 MORE / ALL-OUT ATTACK */}
        <section className="flex min-h-0 flex-col justify-between gap-2 rounded-[2px] border border-white/[0.08] bg-[#181B21] p-2.5 sm:p-3.5 [@media(max-height:500px)]:p-2">
          {activeActor ? (
            <div className="flex items-center gap-2.5 rounded-[2px] bg-[#111317] p-2">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[2px] [@media(max-height:500px)]:h-9 [@media(max-height:500px)]:w-9">
                <CharacterArt
                  src={activeActor.portrait}
                  fallbackSrc={activeActor.fallbackPortrait}
                  alt={activeActor.name}
                  name={activeActor.name}
                  ambientColor={activeActor.ambientColor}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-[14px] font-bold text-white">
                    {activeActor.name}
                  </span>
                  <ClassBadge character={{ roleClass: activeActor.roleClass }} size="xs" />
                  <span className={`rounded-[2px] border px-1 py-0 text-[9px] font-bold ${ELEMENTS[activeActor.element]?.badgeClass}`}>
                    {activeActor.element}
                  </span>
                </div>
                <p className="truncate text-[11.5px] text-[#8E96A4]">
                  {isPlayerTurn
                    ? battle.oneMoreActive
                      ? '1 MORE! Aktif — Pilih aksi atau Baton Pass!'
                      : `Target: ${battle.enemyUnits.find((e) => e.uid === selectedTargetUid)?.name || '-'}`
                    : 'Enemy sedang mengambil tindakan...'}
                </p>
              </div>
            </div>
          ) : null}

          {/* ALL-OUT ATTACK FINISHER BUTTON */}
          {allOutReady && (
            <button
              type="button"
              onClick={handleAllOutAttack}
              className="flex w-full -skew-x-6 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[#C8A97E] py-2.5 font-display text-[14px] font-bold text-[#111317] shadow-lg transition hover:brightness-105 active:scale-[0.98]"
            >
              <span className="inline-flex skew-x-6 items-center gap-2">
                <Sparkles className="h-4 w-4" />
                ALL-OUT ATTACK!! (Semua Musuh DOWN)
              </span>
            </button>
          )}

          {/* 4 Action Command Buttons (Thumb-Ready Skewed Deck) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onMouseEnter={playMenuHover}
              onClick={() => {
                setSelectedCommand('ATTACK');
                handleExecutePlayerCommand('ATTACK');
              }}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#ECEEF2] px-3 py-2.5 text-[#111317] transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 [@media(max-height:500px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[13px] font-bold">
                <Swords className="h-4 w-4" />
                Attack
              </span>
              <span className="skew-x-6 text-[10.5px] font-bold">+1 AP</span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy || battle.playerAp < 1}
              onMouseEnter={playMenuHover}
              onClick={() => {
                setSelectedCommand('SKILL');
                handleExecutePlayerCommand('SKILL');
              }}
              className={`flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#0184FF] px-3 py-2.5 text-white transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 [@media(max-height:500px)]:py-1.5 ${
                selectedCommand === 'SKILL' ? 'ring-1 ring-white/50' : ''
              }`}
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[13px] font-bold">
                <Flame className="h-4 w-4" />
                Skill
              </span>
              <span className="skew-x-6 text-[10.5px] font-bold">1 AP</span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy}
              onMouseEnter={playMenuHover}
              onClick={() => handleExecutePlayerCommand('GUARD')}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#22262F] px-3 py-2.5 text-[#6BA384] ring-1 ring-[#6BA384]/40 transition hover:bg-[#2a303b] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 [@media(max-height:500px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[13px] font-bold">
                <Shield className="h-4 w-4" />
                Guard
              </span>
              <span className="skew-x-6 text-[10.5px] font-bold">-50% · +1 AP</span>
            </button>

            <button
              type="button"
              disabled={!isPlayerTurn || isBusy || (activeActor?.ultimateGauge || 0) < 100}
              onMouseEnter={playMenuHover}
              onClick={() => handleExecutePlayerCommand('ULTIMATE')}
              className="flex -skew-x-6 cursor-pointer items-center justify-between rounded-[2px] bg-[#C8A97E] px-3 py-2.5 text-[#111317] transition hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-[#22262F] disabled:text-[#8E96A4] disabled:opacity-50 [@media(max-height:500px)]:py-1.5"
            >
              <span className="inline-flex skew-x-6 items-center gap-1.5 font-display text-[13px] font-bold">
                <Sparkles className="h-4 w-4" />
                Ultimate
              </span>
              <span className="skew-x-6 text-[10.5px] font-bold tabular-nums">
                {activeActor?.ultimateGauge || 0}%
              </span>
            </button>
          </div>

          {/* 1 MORE! Baton Pass Button + Hint */}
          <div className="flex items-center justify-between gap-2">
            {battle.oneMoreActive && isPlayerTurn && batonCandidates.length > 0 ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  playSfx('tab_switch');
                  setBatonMode((b) => !b);
                }}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] bg-[#6BA384] py-2 font-display text-[12.5px] font-bold text-[#111317] transition hover:opacity-90 active:scale-[0.97]"
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>{batonMode ? 'Pilih Rekan Tim di Kiri' : 'Baton Pass (+20% Buff)'}</span>
              </button>
            ) : (
              <p className="text-[11px] leading-snug text-[#8E96A4]">
                Serang kelemahan (<strong className="text-[#C8A97E]">WK</strong>) memakai{' '}
                <strong className="text-[#0184FF]">Skill</strong> untuk memicu{' '}
                <strong>DOWN!</strong>, <strong>1 MORE!</strong>, dan{' '}
                <strong>All-Out Attack</strong>.
              </p>
            )}
          </div>
        </section>
      </main>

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
