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
  Shield,
  Flame,
  Crosshair,
  RefreshCw,
  ArrowDownWideNarrow,
  HelpCircle,
  Ban,
  MessageSquare,
  Send,
} from 'lucide-react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { CARD_CATEGORIES } from '../data/cards.js';
import CharacterArt from './CharacterArt.jsx';
import FloatingCombatText from './FloatingCombatText.jsx';
import UltimateCutIn, { ULTIMATE_CUTIN_DURATION_MS } from './UltimateCutIn.jsx';
import ActionCard, { FannedCardBody } from './ActionCard.jsx';
import { recordPlayerMatchResult } from '../lib/supabase.js';
import { triggerHeavyHaptic } from '../utils/haptics.js';
import {
  isSoundMuted,
  playSfx,
  subscribeSoundMuted,
  toggleSoundMuted,
} from '../lib/sfx.js';
import {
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
  appendClashOrderLog,
  buildClashQueue,
  createDuelState,
  executeHostAuthoritativeAction,
  getAstralFatigueInfo,
  getClashOrderPreview,
  getEffectiveApCost,
  getEffectiveAtk,
  getEffectiveSpeed,
  hasDebuff,
  playCard,
  activateUltimate,
  planAiAction,
  resolveSingleClashActor,
  resolveEndTurnPhase,
  findUnit,
  getAliveUnits,
} from '../engine/cardDuelEngine.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PVP_QUICK_CHATS = [
  'GG!',
  'Nice move!',
  'Hampir saja!',
  'Waktunya Ultimate!',
];

const STATUS_META = {
  overclock: {
    label: '+60% ATK',
    icon: Flame,
    cls: 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
  double_strike: {
    label: '2x Clash',
    icon: Swords,
    cls: 'border-[#5B8FB9]/45 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  },
  mirror_ward: {
    label: 'Mirror',
    icon: RefreshCw,
    cls: 'border-[#5B8FB9]/45 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  },
  mugen_binding: {
    label: 'Bound',
    icon: Lock,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  spatial_lockdown: {
    label: 'Sealed',
    icon: Lock,
    cls: 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
  armor_fracture: {
    label: '+40% Dmg',
    icon: Shield,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  spirit_sickness: {
    label: 'Poison',
    icon: Skull,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  parasite_tether: {
    label: 'Tether',
    icon: Zap,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  taunt_beacon: {
    label: 'Taunt',
    icon: Crosshair,
    cls: 'border-[#C76D6D]/55 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  atk_down: {
    label: '-30% ATK',
    icon: ArrowDownWideNarrow,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  def_down: {
    label: '-35% DEF',
    icon: Shield,
    cls: 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  terminalia: {
    label: 'Terminalia',
    icon: Ban,
    cls: 'border-[#C8A97E]/65 bg-[#121316] text-[#C8A97E]',
  },
  speed_up_pct: {
    label: '+25% SPD',
    icon: Zap,
    cls: 'border-[#6BA384]/45 bg-[#6BA384]/15 text-[#6BA384]',
  },
  atk_up_20: {
    label: '+20% ATK',
    icon: Flame,
    cls: 'border-[#6BA384]/45 bg-[#6BA384]/15 text-[#6BA384]',
  },
  timed_shield: {
    label: 'Covenant SHD',
    icon: Shield,
    cls: 'border-[#5B8FB9]/45 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  },
  debuff_immunity: {
    label: 'Kebal Debuff',
    icon: Shield,
    cls: 'border-[#C8A97E]/55 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
};

function TacticalUnitCard({
  unit,
  side = 'left', // 'left' (Player) | 'right' (Enemy)
  isTargetable = false,
  targetTone = 'buff', // 'buff' | 'debuff' | 'chaos' | 'ult'
  isSelected = false,
  isLunging = false,
  isHit = false,
  floatingPopups = [],
  canUseUltimate = false,
  onCardClick,
  onUltimateClick,
  onDropCard,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const isPlayerSide = side === 'left';
  const el = ELEMENTS[unit.element] || ELEMENTS.LIGHT;
  const portraitSrc = unit.portrait || getCharacterById(unit.id)?.portrait;
  const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (unit.shield / unit.maxHp) * 100));
  const effectiveAtk = getEffectiveAtk(unit);
  const isSealed = hasDebuff(unit, 'spatial_lockdown');
  const isTerminalia = hasDebuff(unit, 'terminalia');
  const ultReady =
    isPlayerSide &&
    unit.alive &&
    unit.ultimateGauge >= 100 &&
    !isSealed &&
    !isTerminalia &&
    canUseUltimate;
  const isUltFull = unit.alive && unit.ultimateGauge >= 100 && !isSealed && !isTerminalia;
  const isAnotherDimension =
    unit.origin === 'Outer Rift' || unit.origin === 'Another Dimension';

  const frameBorderClass = (() => {
    if (!unit.alive) return 'border-white/[0.05] bg-[#121316] opacity-45 grayscale';
    if (isSelected) return 'border-[#C8A97E] bg-[#23262E]';
    if (isDragOver && isTargetable) {
      if (targetTone === 'buff') return 'border-[#6BA384] bg-[#23262E] scale-[1.01]';
      if (targetTone === 'debuff') return 'border-[#C76D6D] bg-[#23262E] scale-[1.01]';
      return 'border-[#C8A97E] bg-[#23262E] scale-[1.01]';
    }
    if (isTargetable) {
      if (targetTone === 'buff') {
        return 'border-[#6BA384]/80 bg-[#23262E] cursor-pointer';
      }
      if (targetTone === 'debuff' || targetTone === 'ult') {
        return 'border-[#C76D6D]/80 bg-[#23262E] cursor-pointer';
      }
      return 'border-[#C8A97E]/80 bg-[#23262E] cursor-pointer';
    }
    if (isUltFull) {
      return 'border-[#C8A97E]/75 bg-[#23262E]';
    }
    if (isAnotherDimension) {
      return 'border-[#C8A97E]/30 bg-[#1A1C21]';
    }
    return 'border-white/[0.08] bg-[#1A1C21]';
  })();

  const lungeClass = isLunging
    ? isPlayerSide
      ? 'animate-lunge-right z-20'
      : 'animate-lunge-left z-20'
    : '';

  const hitClass = isHit ? 'animate-hit-flash' : '';

  const uniqueAdaptedElements = Array.from(new Set(unit.adaptedElements || []));
  const uniqueAdaptedDebuffs = Array.from(new Set(unit.adaptedDebuffs || []));

  const hasStatuses =
    unit.buffs.length > 0 ||
    unit.debuffs.length > 0 ||
    uniqueAdaptedElements.length > 0 ||
    uniqueAdaptedDebuffs.length > 0 ||
    Boolean(unit.lastStandActive);

  return (
    <div className={`relative min-w-0 w-full lg:flex-1 lg:min-h-0 ${lungeClass} ${hitClass}`}>
      <FloatingCombatText popups={floatingPopups} />

      <div
        data-unit-uid={unit.uid}
        data-unit-side={side}
        onMouseEnter={() => {
          if (unit.alive) playCardHover();
        }}
        onClick={() => isTargetable && unit.alive && onCardClick?.(unit)}
        onDragOver={(e) => {
          if (!isTargetable || !unit.alive) return;
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (!isTargetable || !unit.alive) return;
          const cardInstanceId = e.dataTransfer.getData('text/plain');
          if (cardInstanceId && onDropCard) {
            onDropCard(cardInstanceId, unit);
          }
        }}
        title={`${unit.name} — Pasif: ${unit.passiveDesc} | Ult (${unit.ultimate.name}): ${unit.ultimate.desc}`}
        className={`relative z-10 h-full w-full touch-manipulation overflow-hidden rounded-[4px] border transition-transform duration-150 ${frameBorderClass}`}
      >
        <div
          className={`relative flex h-full w-full flex-col justify-between gap-1 p-1.5 text-left sm:items-center sm:gap-2 sm:p-2 lg:items-stretch lg:gap-2 lg:p-2 ${
            isPlayerSide ? 'sm:flex-row sm:text-left' : 'sm:flex-row-reverse sm:text-right'
          }`}
        >

          {isHit && (
            <div className="animate-hit-flash-overlay pointer-events-none absolute inset-0 z-30 bg-[#C76D6D]/35" />
          )}

          {/* 1:1 Portrait */}
          <div className="relative aspect-square w-full max-h-[52px] shrink-0 self-center overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316] sm:h-11 sm:w-11 sm:max-h-none lg:h-full lg:w-auto lg:max-h-[112px] lg:max-w-[92px]">
            <CharacterArt
              src={portraitSrc}
              fallbackSrc={unit.fallbackPortrait || getCharacterById(unit.id)?.portrait}
              alt={unit.name}
              name={unit.name}
              ambientColor={unit.ambientColor}
              className="h-full w-full object-cover object-top"
            />
            {isTerminalia && unit.alive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#121316]/75">
                <span className="rounded-[2px] border border-[#C8A97E]/60 bg-[#1A1C21] px-1 py-0.5 text-[6.5px] font-bold tracking-wider text-[#C8A97E] lg:text-[8px]">
                  TERMINALIA
                </span>
              </div>
            )}
            <span
              className={`pointer-events-none absolute top-0.5 ${
                isPlayerSide ? 'left-0.5' : 'right-0.5'
              } hidden rounded-[2px] border px-1 py-0 text-[6.5px] font-bold lg:inline-flex lg:text-[8px] ${el.badgeClass}`}
            >
              {unit.element}
            </span>
            <span
              className={`pointer-events-none absolute bottom-0.5 ${
                isPlayerSide ? 'left-0.5' : 'right-0.5'
              } hidden rounded-[2px] bg-[#121316]/85 px-1 text-[7px] font-medium tabular-nums text-[#ECEEF2] lg:inline-block`}
            >
              SPD {unit.speed}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-white/[0.08] bg-[#121316]/85 px-1 py-0.5 sm:hidden">
              <div className="truncate font-display text-[8.5px] font-bold leading-tight text-[#ECEEF2]">
                {unit.name.split(' ')[0]}
              </div>
            </div>
            {!unit.alive && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#121316]/85">
                <span className="text-[8px] font-bold tracking-wider text-[#C76D6D] lg:text-[9px]">
                  KO
                </span>
              </div>
            )}
          </div>

          {/* Info & Bars */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-0.5">
            <div
              className={`hidden items-center justify-between gap-1 sm:flex ${
                isPlayerSide ? 'flex-row' : 'flex-row-reverse'
              }`}
            >
              <span className="truncate font-display text-[10.5px] font-bold leading-tight text-[#ECEEF2] lg:text-xs">
                {unit.name}
              </span>
              <span className="hidden shrink-0 text-[8.5px] font-semibold tabular-nums text-[#C8A97E] lg:inline">
                {effectiveAtk} ATK
              </span>
            </div>

            {/* HP + Shield Track */}
            <div className="space-y-0.5">
              <div
                className={`flex items-center justify-between gap-1 text-[8px] leading-none tabular-nums sm:text-[9px] lg:text-[10px] ${
                  isPlayerSide ? 'flex-row' : 'flex-row sm:flex-row-reverse'
                }`}
              >
                <span className="truncate font-bold text-[#6BA384]">
                  {unit.hp}
                  <span className="hidden text-[#9499A6]/70 lg:inline">/{unit.maxHp}</span>
                </span>
                {unit.shield > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#5B8FB9]">
                    <Shield className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
                    +{unit.shield}
                  </span>
                )}
              </div>

              <div className="relative h-2 w-full overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316] lg:h-2">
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
                {unit.shield > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#5B8FB9]/85 transition-all duration-300"
                    style={{ width: `${shieldPct}%` }}
                  />
                )}
              </div>
            </div>

            {/* Buff/Debuff Icons + Ult Button/Gauge */}
            <div
              className={`flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-1 ${
                isPlayerSide ? 'sm:flex-row' : 'sm:flex-row-reverse'
              }`}
            >
              <div
                className={`flex min-h-[11px] min-w-0 flex-wrap items-center gap-0.5 overflow-hidden ${
                  isPlayerSide ? 'justify-start' : 'justify-start sm:justify-end'
                }`}
              >
                {hasStatuses ? (
                  <>
                    {unit.lastStandActive && (
                      <span
                        title={`Last Stand Inheritance (+${unit.lastStandAtkBonus || 0} ATK)`}
                        className="inline-flex items-center rounded-[2px] border border-[#C8A97E]/65 bg-[#C8A97E]/15 px-0.5 text-[6.5px] font-bold text-[#C8A97E] lg:px-1 lg:text-[8px]"
                      >
                        LS
                      </span>
                    )}
                    {uniqueAdaptedElements.map((elCode) => (
                      <span
                        key={`adapt-el-${elCode}`}
                        title={`Adapted ${elCode}`}
                        className="inline-flex items-center rounded-[2px] border border-[#5B8FB9]/50 bg-[#121316] px-0.5 text-[6.5px] font-bold text-[#5B8FB9] lg:px-1 lg:text-[8px]"
                      >
                        {elCode}
                      </span>
                    ))}
                    {uniqueAdaptedDebuffs.length > 0 && (
                      <span
                        title={`Immune Debuff: ${uniqueAdaptedDebuffs.join(', ')}`}
                        className="inline-flex items-center rounded-[2px] border border-[#C8A97E]/50 bg-[#121316] px-0.5 text-[6.5px] font-bold tabular-nums text-[#C8A97E] lg:px-1 lg:text-[8px]"
                      >
                        {uniqueAdaptedDebuffs.length > 1
                          ? `IMM ×${uniqueAdaptedDebuffs.length}`
                          : 'IMM'}
                      </span>
                    )}
                    {unit.buffs.map((b) => {
                      const meta = STATUS_META[b.key] || {
                        label: b.label,
                        icon: Sparkles,
                        cls: 'border-[#6BA384]/50 bg-[#6BA384]/15 text-[#6BA384]',
                      };
                      const Icon = meta.icon;
                      return (
                        <span
                          key={b.id}
                          title={meta.label}
                          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-0.5 py-0 text-[6.5px] font-semibold lg:px-1 lg:text-[8px] ${meta.cls}`}
                        >
                          <Icon className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
                          <span className="hidden xl:inline">{meta.label}</span>
                        </span>
                      );
                    })}
                    {unit.debuffs.map((d) => {
                      const meta = STATUS_META[d.key] || {
                        label: d.label,
                        icon: Skull,
                        cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
                      };
                      const Icon = meta.icon;
                      return (
                        <span
                          key={d.id}
                          title={meta.label}
                          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-0.5 py-0 text-[6.5px] font-semibold lg:px-1 lg:text-[8px] ${meta.cls}`}
                        >
                          <Icon className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
                          <span className="hidden xl:inline">{meta.label}</span>
                        </span>
                      );
                    })}
                  </>
                ) : (
                  <span className="hidden text-[7.5px] font-medium tabular-nums text-[#9499A6]/70 lg:inline">
                    ULT {unit.ultimateGauge}%
                  </span>
                )}
              </div>

              {isPlayerSide ? (
                <button
                  type="button"
                  disabled={!ultReady}
                  onMouseEnter={() => {
                    if (ultReady) playMenuHover();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (ultReady) onUltimateClick?.(unit);
                  }}
                  className={`w-full shrink-0 touch-manipulation rounded-[4px] px-1.5 py-0.5 font-display text-[8px] font-bold uppercase tracking-wider tabular-nums transition sm:w-auto lg:px-2 lg:text-[10px] ${
                    ultReady
                      ? 'cursor-pointer bg-[#C8A97E] text-[#121316] hover:opacity-90 active:scale-95'
                      : isTerminalia
                        ? 'cursor-not-allowed border border-[#C8A97E]/45 bg-[#121316] text-[#C8A97E]'
                        : isSealed
                          ? 'cursor-not-allowed border border-[#C76D6D]/45 bg-[#121316] text-[#C76D6D]'
                          : 'cursor-not-allowed border border-white/[0.08] bg-[#121316] text-[#9499A6]'
                  }`}
                >
                  {isTerminalia
                    ? 'TERM'
                    : isSealed
                      ? 'SEAL'
                      : ultReady
                        ? '⚡ ULT'
                        : `${unit.ultimateGauge}%`}
                </button>
              ) : (
                <span
                  className={`hidden shrink-0 rounded-[2px] border px-1 py-0 text-[8px] font-bold tabular-nums sm:inline-block lg:text-[8.5px] ${
                    isUltFull
                      ? 'border-[#C8A97E]/60 bg-[#C8A97E]/15 text-[#C8A97E]'
                      : 'border-white/[0.08] bg-[#121316] text-[#9499A6]'
                  }`}
                >
                  {unit.ultimateGauge}%
                </span>
              )}
            </div>

            {/* Thin Ult Gauge Progress */}
            <div className="h-1 w-full overflow-hidden rounded-[2px] bg-[#121316]">
              <div
                className="h-full bg-[#C8A97E] transition-all duration-300"
                style={{ width: `${unit.ultimateGauge}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
  aiDifficulty = 'normal',
  playerCharIds,
  initialDuelState = null,
  pvpRole = 'host',
  pvpSession = null,
  pvpOpponentLeft = false,
  playerProfile = null,
  opponentName = 'AI Lawan',
  onRegisterPvpHandler,
  onMatchRecorded,
  onOpenGuide,
  onBackToDraft,
  onBackToMenu,
}) {
  const isPvp = mode === 'pvp';
  const isHost = !isPvp || pvpRole === 'host';

  const [gameState, setGameState] = useState(
    () =>
      initialDuelState ||
      createDuelState(playerCharIds, aiDifficulty, playerProfile?.equippedSkins || {})
  );
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const [pointerDrag, setPointerDrag] = useState(null);
  const [isHoveringDropZone, setIsHoveringDropZone] = useState(false);

  // Pending target states
  const [pendingUltimateCaster, setPendingUltimateCaster] = useState(null);
  const [pendingSoulSwap, setPendingSoulSwap] = useState(null); // { cardInstanceId, allyUid }

  // Visual FX states
  const [screenShaking, setScreenShaking] = useState(false);
  const [chaosBanner, setChaosBanner] = useState(null);
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [muted, setMuted] = useState(() => isSoundMuted());

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [pvpChatMessages, setPvpChatMessages] = useState([]);
  const [pvpChatInput, setPvpChatInput] = useState('');
  const [unreadPvpChat, setUnreadPvpChat] = useState(0);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [isAwaitingHost, setIsAwaitingHost] = useState(false);
  const [isHostSending, setIsHostSending] = useState(false);
  const [aiShowcase, setAiShowcase] = useState(null);
  const [playedCardShowcase, setPlayedCardShowcase] = useState(null);
  const [lungingUid, setLungingUid] = useState(null);
  const [hitUids, setHitUids] = useState([]);
  const [popupsByUnit, setPopupsByUnit] = useState({});
  const [clashLabel, setClashLabel] = useState(null);
  const [matchRewardShards, setMatchRewardShards] = useState(0);

  const runTokenRef = useRef(0);
  const matchRecordedRef = useRef(false);
  const playerUltimatesUsedRef = useRef(0);
  const guestTimeoutRef = useRef(null);
  const hostActionQueueRef = useRef(Promise.resolve());
  const pvpUpdateQueueRef = useRef(Promise.resolve());
  const lastInitialDuelStateRef = useRef(initialDuelState);
  const tableDropZoneRef = useRef(null);
  const pointerCleanupRef = useRef(null);
  const isChatOpenRef = useRef(false);
  isChatOpenRef.current = isChatOpen;
  const pvpChatListRef = useRef(null);

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      if (guestTimeoutRef.current) clearTimeout(guestTimeoutRef.current);
      pointerCleanupRef.current?.();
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
    Boolean(ultimateCutIn) ||
    isPlayingSequence ||
    isAwaitingHost ||
    isHostSending;

  const rosterIdsKey = [
    ...(gameState.player?.units || []),
    ...(gameState.ai?.units || []),
  ]
    .map((u) => u.id)
    .join(',');

  useEffect(() => {
    const units = [
      ...(stateRef.current.player?.units || []),
      ...(stateRef.current.ai?.units || []),
    ];
    units.forEach((u) => {
      const src = u.ultimateArt || getCharacterById(u.id)?.ultimateArt;
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [rosterIdsKey]);

  const activeCard =
    (pointerDrag?.isDragging ? pointerDrag.card : null) ||
    view.hand.find((c) => c.instanceId === selectedCardId) ||
    null;

  const triggerScreenShake = () => {
    setScreenShaking(false);
    requestAnimationFrame(() => {
      setScreenShaking(true);
      setTimeout(() => setScreenShaking(false), 560);
    });
  };

  const showPlayedStageCard = (showcase) => {
    setPlayedCardShowcase(showcase);
    const token = runTokenRef.current;
    setTimeout(() => {
      if (runTokenRef.current === token) {
        setPlayedCardShowcase((curr) => (curr === showcase ? null : curr));
      }
    }, 1250);
  };

  const showChaosDramaticBanner = (banner) => {
    if (!banner) return;
    triggerScreenShake();
    setChaosBanner({
      ...banner,
      id: `chaos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    });
  };

  useEffect(() => {
    if (!chaosBanner) return undefined;
    const timer = setTimeout(() => {
      setChaosBanner(null);
    }, 2350);
    return () => clearTimeout(timer);
  }, [chaosBanner]);

  useEffect(() => {
    if (gameState.phase === 'FINISHED' || gameState.winner !== null) {
      setChaosBanner(null);
    }
  }, [gameState.phase, gameState.winner]);

  useEffect(() => {
    setChaosBanner(null);
  }, [gameState.turn]);

  useEffect(() => {
    return () => {
      setChaosBanner(null);
    };
  }, []);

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
        } else if (raw === 'Debuff Immune!') {
          pushPopup(targetUid, 'DEBUFF IMMUNE', 'passive');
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
      playerUltimatesUsedRef.current = 0;
      setMatchRewardShards(0);
      setSelectedCardId(null);
      setPendingUltimateCaster(null);
      setPendingSoulSwap(null);
      setUltimateCutIn(null);
      setChaosBanner(null);
      setAiShowcase(null);
      setPlayedCardShowcase(null);
      setClashLabel(null);
      setIsPlayingSequence(false);
      stateRef.current = nextState;
      setGameState(nextState);
      return;
    }

    if (animation.kind === 'CARD') {
      if (animation.actorRole === localRole) {
        playCardDrop();
        showPlayedStageCard({
          actor: playerProfile?.username || 'KAMU',
          kind: animation.cardCategory,
          title: animation.cardName,
          desc: animation.cardDesc,
          isOpponent: false,
        });
      } else {
        setAiShowcase({
          kind: animation.cardCategory,
          title: animation.cardName,
          desc: animation.cardDesc,
        });
        setTimeout(() => setAiShowcase(null), 1300);
      }

      if (animation.cardEffectKey === 'astral_overclock') playSfx('energy_surge');
      else if (animation.cardEffectKey === 'ouroboros_ward') playSfx('ward_deploy');
      else if (animation.cardEffectKey === 'sunder_protocol') playSfx('armor_shatter');
      else if (animation.cardEffectKey === 'soul_resonance') playSfx('soul_chime');
      else if (animation.cardEffectKey === 'cleanse_and_heal_20') {
        playBuff();
        playSfx('heal');
      } else if (animation.cardCategory === 'BUFF') playBuff();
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
      if (animation.actorRole === localRole) {
        playerUltimatesUsedRef.current += 1;
      }
      setUltimateCutIn({
        character: animation.casterUnit,
        actorLabel:
          animation.actorRole === localRole ? 'ALLY ULTIMATE' : 'ENEMY ULTIMATE',
        key: `${animation.casterUnit?.uid || 'ult'}-${Date.now()}`,
      });
      playUltimate();
      await sleep(ULTIMATE_CUTIN_DURATION_MS);
      if (runTokenRef.current !== token) return;
      setUltimateCutIn(null);
      stateRef.current = nextState;
      setGameState(nextState);
      spawnFloatingPopups(animation.events, prevState);
      if (animation.events?.some((ev) => ev.type === 'heal')) {
        playSfx('heal');
      }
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

      const totalSteps = (animation.clashSteps || []).length;
      for (let stepIdx = 0; stepIdx < totalSteps; stepIdx += 1) {
        const step = animation.clashSteps[stepIdx];
        if (runTokenRef.current !== token) return;
        if (!step.skipped) {
          playHit();
          setLungingUid(step.actorUid);
          setClashLabel(
            `[${stepIdx + 1}/${totalSteps}] ${step.actorName} (SPD ${step.actorSpeed}) menyerang!`
          );
        } else {
          setClashLabel(
            `[${stepIdx + 1}/${totalSteps}] ${step.actorName} terhenti oleh segel!`
          );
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
      if (animation.endTurnEvents?.some((ev) => ev.type === 'heal')) {
        playSfx('heal');
      }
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

  useEffect(() => {
    if (!isChatOpen) return;
    setUnreadPvpChat(0);
    if (pvpChatListRef.current) {
      pvpChatListRef.current.scrollTop = pvpChatListRef.current.scrollHeight;
    }
  }, [isChatOpen, pvpChatMessages]);

  const handleTogglePvpChat = () => {
    playCardSelect();
    setIsChatOpen((prev) => {
      const next = !prev;
      if (next) setUnreadPvpChat(0);
      return next;
    });
  };

  const handleSendPvpChat = (rawText) => {
    if (!isPvp) return;
    const cleanText = String(rawText ?? pvpChatInput).trim().slice(0, 140);
    if (!cleanText) return;
    const msgId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const sentAt = Date.now();
    const senderName = playerProfile?.username || 'Kamu';

    playCardSelect();
    setPvpChatMessages((prev) => [
      ...prev.slice(-49),
      {
        id: msgId,
        sender: 'self',
        senderName,
        text: cleanText,
        sentAt,
      },
    ]);
    if (rawText === undefined) {
      setPvpChatInput('');
    }

    pvpSessionRef.current?.send('PVP_CHAT', {
      id: msgId,
      text: cleanText,
      senderName,
      sentAt,
    });
  };

  const latestPvpHandlerRef = useRef(null);
  latestPvpHandlerRef.current = async (msg) => {
    const { type, payload, senderName } = msg || {};

    if (type === 'PVP_CHAT') {
      const cleanText = String(payload?.text || '').trim();
      if (!cleanText) return;
      const incomingId =
        payload?.id || `chat-in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setPvpChatMessages((prev) => {
        if (prev.some((m) => m.id === incomingId)) return prev;
        return [
          ...prev.slice(-49),
          {
            id: incomingId,
            sender: 'opponent',
            senderName: payload?.senderName || senderName || opponentName || 'Lawan',
            text: cleanText,
            sentAt: payload?.sentAt || Date.now(),
          },
        ];
      });
      if (!isChatOpenRef.current) {
        setUnreadPvpChat((n) => n + 1);
      }
      playSfx('chat_notif');
      return;
    }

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
      setHoveredCardId(null);
      setPointerDrag(null);
      setIsHoveringDropZone(false);
      return;
    }

    setSelectedCardId(null);
    setHoveredCardId(null);
    setPointerDrag(null);
    setIsHoveringDropZone(false);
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

    playSfx('card_drop');
    if (card.effectKey === 'astral_overclock') playSfx('energy_surge');
    else if (card.effectKey === 'ouroboros_ward') playSfx('ward_deploy');
    else if (card.effectKey === 'sunder_protocol') playSfx('armor_shatter');
    else if (card.effectKey === 'soul_resonance') playSfx('soul_chime');
    else if (card.effectKey === 'cleanse_and_heal_20') {
      playBuff();
      playSfx('heal');
    } else if (card.category === 'BUFF') playBuff();
    else if (card.category === 'DEBUFF') playDebuff();
    else if (card.category === 'CHAOS') playChaos();

    showPlayedStageCard({
      actor: playerProfile?.username || 'KAMU',
      kind: card.category,
      title: card.name,
      desc: card.desc,
      isOpponent: false,
    });

    setGameState(res.state);
    spawnFloatingPopups(res.events, prevState);

    if (res.chaosBanner) {
      showChaosDramaticBanner(res.chaosBanner);
    }
  };

  const handleClickChaosZone = () => {
    if (isPlayerBusy || !selectedCardId) return;
    const card = view.hand.find((c) => c.instanceId === selectedCardId);
    if (
      !card ||
      !(
        card.category === 'CHAOS' ||
        (card.category === 'EFFECT' && card.targetType !== 'single_enemy')
      )
    ) {
      return;
    }
    handlePlayCard(selectedCardId);
  };

  const handlePlayCardRef = useRef(handlePlayCard);
  handlePlayCardRef.current = handlePlayCard;
  const viewRef = useRef(view);
  viewRef.current = view;
  const isPlayerBusyRef = useRef(isPlayerBusy);
  isPlayerBusyRef.current = isPlayerBusy;

  const isInsideTableDropZone = (clientX, clientY) => {
    const rect = tableDropZoneRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const pad = 16;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const handleCardPointerDown = (e, card) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const currView = viewRef.current;
    const effCost = getEffectiveApCost(stateRef.current, currView.mySide, card);
    const canUseCard = !isPlayerBusyRef.current && currView.ap >= effCost;

    // Preview saat disentuh / ditahan pada layar sentuh maupun desktop
    setHoveredCardId(card.instanceId);

    if (!canUseCard) {
      if (e.pointerType !== 'mouse') {
        const clearDisabledPreview = () => {
          setHoveredCardId((prev) => (prev === card.instanceId ? null : prev));
          window.removeEventListener('pointerup', clearDisabledPreview);
          window.removeEventListener('pointercancel', clearDisabledPreview);
        };
        window.addEventListener('pointerup', clearDisabledPreview);
        window.addEventListener('pointercancel', clearDisabledPreview);
      }
      return;
    }

    pointerCleanupRef.current?.();

    const rect = e.currentTarget.getBoundingClientRect();
    const session = {
      pointerId: e.pointerId,
      card,
      effCost,
      startX: e.clientX,
      startY: e.clientY,
      width: rect.width,
      height: rect.height,
      isDragging: false,
    };

    const handleMove = (ev) => {
      if (ev.pointerId !== session.pointerId) return;
      const dist = Math.hypot(ev.clientX - session.startX, ev.clientY - session.startY);
      if (!session.isDragging && dist > 8) {
        session.isDragging = true;
        playSfx('card_pick');
      }
      if (session.isDragging) {
        setPointerDrag({
          card: session.card,
          effectiveApCost: session.effCost,
          x: ev.clientX,
          y: ev.clientY,
          width: session.width,
          height: session.height,
          isDragging: true,
        });
        setIsHoveringDropZone(isInsideTableDropZone(ev.clientX, ev.clientY));
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      pointerCleanupRef.current = null;
    };

    const handleEnd = (ev) => {
      if (ev.pointerId !== session.pointerId) return;
      cleanup();
      setPointerDrag(null);
      setIsHoveringDropZone(false);

      if (session.isDragging) {
        setHoveredCardId(null);
        if (isInsideTableDropZone(ev.clientX, ev.clientY)) {
          if (
            session.card.category === 'CHAOS' ||
            (session.card.category === 'EFFECT' && session.card.targetType !== 'single_enemy')
          ) {
            handlePlayCardRef.current?.(session.card.instanceId);
          } else {
            // Tahan kartu di meja tengah dalam status Menunggu Target
            setPendingUltimateCaster(null);
            setPendingSoulSwap(null);
            setSelectedCardId(session.card.instanceId);
          }
          return;
        }

        // Dukungan tambahan: lepas langsung tepat di atas unit target yang valid
        const hitEls = document.elementsFromPoint(ev.clientX, ev.clientY);
        const unitEl = hitEls.find((el) => el?.dataset?.unitUid);
        if (unitEl) {
          const targetUid = unitEl.dataset.unitUid;
          const allUnits = [
            ...viewRef.current.bottomTeam,
            ...viewRef.current.topTeam,
          ];
          const unit = allUnits.find((u) => u.uid === targetUid);
          if (unit && unit.alive) {
            if (
              session.card.category === 'BUFF' &&
              unit.side === viewRef.current.mySide &&
              unit.id !== 'gojo'
            ) {
              handlePlayCardRef.current?.(session.card.instanceId, { targetUid });
              return;
            }
            if (
              (session.card.category === 'DEBUFF' ||
                (session.card.category === 'EFFECT' &&
                  session.card.targetType === 'single_enemy')) &&
              unit.side === viewRef.current.oppSide
            ) {
              handlePlayCardRef.current?.(session.card.instanceId, { targetUid });
              return;
            }
          }
        }
        // Jika dilepas di luar meja & bukan target valid -> kembali mulus ke kipas
        return;
      }

      // Tap / Klik singkat (tanpa drag): toggle held targeting mode di meja tengah
      if (ev.pointerType !== 'mouse') {
        setHoveredCardId(null);
      }
      playCardSelect();
      setPendingUltimateCaster(null);
      setPendingSoulSwap(null);
      setSelectedCardId((prev) =>
        prev === session.card.instanceId ? null : session.card.instanceId
      );
    };

    pointerCleanupRef.current = cleanup;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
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

    playerUltimatesUsedRef.current += 1;
    setUltimateCutIn({
      character: casterUnit,
      actorLabel: 'ALLY ULTIMATE',
      key: `${casterUnit.uid}-${Date.now()}`,
    });
    playUltimate();
    await sleep(ULTIMATE_CUTIN_DURATION_MS);
    if (runTokenRef.current !== token) return;
    setUltimateCutIn(null);

    setGameState(res.state);
    spawnFloatingPopups(res.events, prevState);
    if (res.events?.some((ev) => ev.type === 'heal')) {
      playSfx('heal');
    }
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
    } else if (
      (card.category === 'DEBUFF' ||
        (card.category === 'EFFECT' && card.targetType === 'single_enemy')) &&
      unit.side === oppSide
    ) {
      handlePlayCard(card.instanceId, { targetUid: unit.uid });
    }
  };

  const handleDropCardOnUnit = (cardInstanceId, unit) => {
    if (isPlayerBusy) return;
    const card = view.hand.find((c) => c.instanceId === cardInstanceId);
    if (!card) return;
    if (card.category === 'BUFF' && unit.side === mySide) {
      handlePlayCard(cardInstanceId, { targetUid: unit.uid });
    } else if (
      (card.category === 'DEBUFF' ||
        (card.category === 'EFFECT' && card.targetType === 'single_enemy')) &&
      unit.side === oppSide
    ) {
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
      gameState.winner
    ) {
      matchRecordedRef.current = true;
      const isDraw = gameState.winner === 'draw';
      const didWin = !isDraw && gameState.winner === mySide;
      const usedOgChar = view.bottomTeam.some((u) => {
        const tmpl = getCharacterById(u.id);
        return tmpl?.pool === 'standard' || tmpl?.origin === 'Astral Division';
      });
      recordPlayerMatchResult(playerProfile.id, {
        didWin,
        isDraw,
        mode,
        aiDifficulty: gameState.aiDifficulty || aiDifficulty,
        usedOgChar,
        ultimatesUsed: playerUltimatesUsedRef.current,
        opponentName: isPvp
          ? opponentName || 'Lawan PvP'
          : (gameState.aiDifficulty || aiDifficulty) === 'hard'
            ? 'Enemy AI (Hard)'
            : 'Enemy AI',
        rounds: gameState.turn || 1,
        playerTeamIds: view.bottomTeam.map((u) => u.id),
      }).then((result) => {
        if (!result) return;
        if (result.shardsEarned > 0) {
          setMatchRewardShards(result.shardsEarned);
        }
        if (result.player) {
          onMatchRecorded?.(result.player);
        }
      });
    }
  }, [
    gameState.phase,
    gameState.winner,
    gameState.aiDifficulty,
    mySide,
    mode,
    aiDifficulty,
    view.bottomTeam,
    playerProfile?.id,
    onMatchRecorded,
  ]);

  const handleExecuteTurnAndClash = async () => {
    if (isPlayerBusy) return;

    triggerHeavyHaptic();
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
        setUltimateCutIn({
          character: caster,
          actorLabel: 'ENEMY ULTIMATE',
          key: `${caster?.uid || 'enemy-ult'}-${Date.now()}`,
        });
        playUltimate();
        await sleep(ULTIMATE_CUTIN_DURATION_MS);
        if (runTokenRef.current !== token) return;
        setUltimateCutIn(null);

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
        if (cardObj?.effectKey === 'astral_overclock') playSfx('energy_surge');
        else if (cardObj?.effectKey === 'ouroboros_ward') playSfx('ward_deploy');
        else if (cardObj?.effectKey === 'sunder_protocol') playSfx('armor_shatter');
        else if (cardObj?.effectKey === 'soul_resonance') playSfx('soul_chime');
        else if (cardObj?.effectKey === 'cleanse_and_heal_20') {
          playBuff();
          playSfx('heal');
        } else if (cardObj?.category === 'BUFF') playBuff();
        else if (cardObj?.category === 'DEBUFF') playDebuff();
        else if (cardObj?.category === 'CHAOS') playChaos();

        setAiShowcase({
          kind: cardObj?.category || 'CARD',
          title: cardObj?.name || 'Enemy Card',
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
    working = appendClashOrderLog({ ...working, phase: 'CLASH' });
    setGameState(working);
    const queue = buildClashQueue(working);

    for (let qIdx = 0; qIdx < queue.length; qIdx += 1) {
      const actorUid = queue[qIdx];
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
        setClashLabel(
          `[${qIdx + 1}/${queue.length}] ${actorBefore.name} (SPD ${getEffectiveSpeed(actorBefore)}) menyerang!`
        );
      } else {
        setClashLabel(
          `[${qIdx + 1}/${queue.length}] ${actorBefore.name} terhenti oleh ${hasDebuff(actorBefore, 'terminalia') ? 'Terminalia' : 'segel'}!`
        );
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
      if (endRes.events?.some((ev) => ev.type === 'heal')) {
        playSfx('heal');
      }
    }
  };

  const handleRematch = () => {
    if (isPvp) {
      dispatchPvpAction({ type: 'REMATCH' });
      return;
    }

    runTokenRef.current += 1;
    matchRecordedRef.current = false;
    playerUltimatesUsedRef.current = 0;
    setMatchRewardShards(0);
    setSelectedCardId(null);
    setPendingUltimateCaster(null);
    setPendingSoulSwap(null);
    setUltimateCutIn(null);
    setChaosBanner(null);
    setAiShowcase(null);
    setPlayedCardShowcase(null);
    setClashLabel(null);
    setIsPlayingSequence(false);
    setGameState(
      createDuelState(playerCharIds, aiDifficulty, playerProfile?.equippedSkins || {})
    );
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
  const isDebuffActive =
    activeCard?.category === 'DEBUFF' ||
    (activeCard?.category === 'EFFECT' && activeCard?.targetType === 'single_enemy');
  const isInstantCommandActive =
    activeCard?.category === 'EFFECT' && activeCard?.targetType !== 'single_enemy';
  const isChaosActive = activeCard?.category === 'CHAOS';
  const isAutoTableActive = isChaosActive || isInstantCommandActive;

  const hasHannahDiscountAvailable =
    view.bottomTeam.some((u) => u.alive && u.hp > 0 && u.id === 'hannah') &&
    !gameState[mySide].usedFirstBuffDiscount;

  const leadPlayerUnit =
    view.bottomTeam.find((u) => u.alive && u.hp > 0) || view.bottomTeam[0];
  const leadEnemyUnit =
    view.topTeam.find((u) => u.alive && u.hp > 0) || view.topTeam[0];
  const playerEl = ELEMENTS[leadPlayerUnit?.element] || ELEMENTS.LIGHT;
  const enemyEl = ELEMENTS[leadEnemyUnit?.element] || ELEMENTS.DARK;
  const activeStageShowcase = aiShowcase || playedCardShowcase;
  const clashOrderPreview = getClashOrderPreview(gameState);
  const fatigueInfo = getAstralFatigueInfo(gameState.turn);

  return (
    <div
      className={`cyber-duel-bg relative flex h-[100dvh] w-screen flex-col overflow-hidden p-2 text-slate-100 select-none lg:p-3 ${
        screenShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Slowly Rotating Geometric Seal Watermark (60s, pure GPU transform) */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[340px] w-[340px] opacity-[0.07] animate-seal-spin md:h-[580px] md:w-[580px]">
        <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
          <circle cx="200" cy="200" r="186" fill="none" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="10 6" />
          <circle cx="200" cy="200" r="154" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="200" cy="200" r="108" fill="none" stroke="#f43f5e" strokeWidth="1" strokeDasharray="4 6" />
          <polygon points="200,20 356,290 44,290" fill="none" stroke="#e879f9" strokeWidth="1.1" />
          <polygon points="200,380 356,110 44,110" fill="none" stroke="#38bdf8" strokeWidth="1.1" />
          <rect x="94" y="94" width="212" height="212" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
        </svg>
      </div>

      {isPvp && isChatOpen && (
        <section
          aria-label="In-Game PvP Chat"
          className="fixed right-2 top-11 z-40 flex max-h-[min(45dvh,320px)] w-[min(92vw,340px)] flex-col overflow-hidden rounded-[4px] border border-white/[0.12] bg-[#23262E]/95 shadow-2xl backdrop-blur-md lg:right-4 lg:top-14"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#1A1C21] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-[#5B8FB9]" />
              <span className="text-[11px] font-semibold text-[#ECEEF2]">
                PvP Chat · {opponentName || 'Lawan'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsChatOpen(false)}
              className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-1 text-[#9499A6] hover:text-[#ECEEF2]"
              aria-label="Tutup PvP Chat"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </header>

          <div
            ref={pvpChatListRef}
            className="min-h-0 flex-1 space-y-1.5 overflow-y-auto bg-[#121316] px-3 py-2 text-xs"
          >
            {pvpChatMessages.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-[#9499A6]">
                Belum ada pesan. Tap Quick Chat di bawah untuk menyapa lawan!
              </p>
            ) : (
              pvpChatMessages.map((m) => {
                const isSelf = m.sender === 'self';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-0.5 text-[9.5px] text-[#9499A6]">
                      {isSelf ? 'Kamu' : m.senderName}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-[4px] border px-2.5 py-1.5 leading-snug ${
                        isSelf
                          ? 'border-[#5B8FB9]/45 bg-[#23262E] text-[#ECEEF2]'
                          : 'border-white/[0.08] bg-[#1A1C21] text-[#ECEEF2]'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-1 border-t border-white/[0.08] bg-[#1A1C21] px-2.5 py-1.5">
            {PVP_QUICK_CHATS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => handleSendPvpChat(phrase)}
                className="cursor-pointer touch-manipulation rounded-[4px] border border-[#C8A97E]/40 bg-[#121316] px-2 py-0.5 text-[10px] font-bold text-[#C8A97E] transition hover:bg-[#23262E] active:scale-95"
              >
                {phrase}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPvpChat();
            }}
            className="flex shrink-0 items-center gap-1.5 border-t border-white/[0.08] bg-[#1A1C21] p-2"
          >
            <input
              type="text"
              maxLength={140}
              value={pvpChatInput}
              onChange={(e) => setPvpChatInput(e.target.value)}
              placeholder="Ketik pesan..."
              className="select-text min-w-0 flex-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1.5 font-sans text-xs text-[#ECEEF2] placeholder:text-[#9499A6]/50 focus:border-[#5B8FB9] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!pvpChatInput.trim()}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[4px] bg-[#5B8FB9] px-2.5 py-1.5 text-[#121316] transition hover:bg-[#6d9ec5] disabled:opacity-45"
              aria-label="Kirim Pesan"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}

      {isLogOpen && (
        <div
          className="fixed inset-0 z-[100] flex justify-end overflow-hidden bg-black/75 backdrop-blur-xs"
          onClick={() => setIsLogOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="animate-drawer-in flex h-full w-full max-w-sm flex-col border-l border-white/[0.08] bg-[#1A1C21] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <p className="text-[11px] font-medium text-[#5B8FB9]">
                  Battle Telemetry
                </p>
                <h3 className="font-display text-lg font-bold text-[#ECEEF2]">
                  Log Pertarungan
                </h3>
              </div>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => setIsLogOpen(false)}
                className="touch-manipulation cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-1.5 text-[#9499A6] hover:text-[#ECEEF2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1 text-[12px] leading-relaxed">
              {gameState.logs.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-[4px] border border-white/[0.06] bg-[#121316] px-2.5 py-2 ${
                    entry.tone === 'chaos'
                      ? 'text-[#C8A97E]'
                      : entry.tone === 'ultimate'
                        ? 'text-[#C8A97E]'
                        : entry.tone === 'buff'
                          ? 'text-[#6BA384]'
                          : entry.tone === 'debuff'
                            ? 'text-[#C76D6D]'
                            : entry.tone === 'clash'
                              ? 'text-[#ECEEF2]'
                              : 'text-[#9499A6]'
                  }`}
                >
                  <span className="mr-1.5 text-[10px] tabular-nums text-[#9499A6]/70">[R{entry.turn}]</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {ultimateCutIn && (
        <UltimateCutIn
          key={ultimateCutIn.key}
          character={ultimateCutIn.character}
          actorLabel={ultimateCutIn.actorLabel}
        />
      )}

      {chaosBanner && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            onClick={() => setChaosBanner(null)}
            title="Klik untuk menutup notifikasi Chaos"
            className="pointer-events-auto relative w-full max-w-lg cursor-pointer rounded-[4px] border border-[#C8A97E]/65 bg-[#23262E]/95 p-5 text-center shadow-2xl backdrop-blur-md transition hover:border-[#C8A97E] active:scale-[0.99]"
          >
            <span className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-white/[0.08] bg-[#121316] text-[#9499A6]">
              <X className="h-3.5 w-3.5" />
            </span>
            <p className="pr-6 text-[11px] font-semibold text-[#C8A97E]">
              Chaos Event · {chaosBanner.playedBy === mySide ? 'Pemain' : 'Enemy'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-[#ECEEF2] sm:text-3xl">
              {chaosBanner.title}
            </h2>
            <p className="mt-2 text-sm text-[#ECEEF2]">
              {chaosBanner.detail}
            </p>
            <p className="mt-2.5 text-[10.5px] text-[#9499A6]">
              Tap untuk tutup
            </p>
          </button>
        </div>
      )}

      {gameState.phase === 'FINISHED' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-[4px] border border-white/[0.08] bg-[#23262E] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-[4px] border border-[#C8A97E]/45 bg-[#1A1C21]">
              {gameState.winner === mySide ? (
                <Trophy className="h-7 w-7 text-[#C8A97E]" />
              ) : (
                <Skull className="h-7 w-7 text-[#C76D6D]" />
              )}
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#ECEEF2]">
              {gameState.winner === mySide
                ? 'Victory · Astral Supremacy'
                : gameState.winner === oppSide
                  ? 'Defeat · Squad Wiped'
                  : 'Double KO · Draw'}
            </h2>
            <p className="mt-2 text-xs tabular-nums text-[#9499A6]">
              Duel berakhir pada Ronde {gameState.turn}.
              {playerProfile && gameState.winner !== 'draw' && (
                <span className="mt-1 block text-[#5B8FB9]">
                  Rekor {playerProfile.username} & Event Quest diperbarui.
                </span>
              )}
              {matchRewardShards > 0 && (
                <span className="mt-2 inline-block rounded-[4px] border border-[#C8A97E]/45 bg-[#1A1C21] px-3 py-1 text-xs font-bold tabular-nums text-[#C8A97E]">
                  +{matchRewardShards} Astral Shard ({isPvp ? 'PvP +35% Bonus' : 'VS AI'})
                </span>
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={handleRematch}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#5B8FB9] px-4 py-2.5 font-display text-sm font-bold text-[#121316] transition hover:bg-[#6d9ec5]"
              >
                <RotateCcw className="h-4 w-4" />
                Rematch
              </button>
              {!isPvp && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToDraft}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-4 py-2.5 font-display text-sm font-bold text-[#ECEEF2] transition hover:bg-[#121316]"
                >
                  <Users className="h-4 w-4" />
                  Ganti Squad
                </button>
              )}
              {onBackToMenu && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToMenu}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-4 py-2.5 font-display text-sm font-bold text-[#ECEEF2] transition hover:bg-[#121316]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Main Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESPONSIVE ADAPTIVE LAYOUT: <lg Layout Mobile 5-Baris | lg: 3-Kolom Desktop */}
      <main className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-[1440px] flex-col gap-1.5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_minmax(0,1fr)] lg:gap-3">
        {/* MOBILE (<lg) BARIS 1 (TOP HUD) */}
        <header className="order-1 flex shrink-0 items-center justify-between gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2.5 py-1.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 rounded-[2px] border border-[#C76D6D]/45 bg-[#C76D6D]/10 px-1 py-0.5 text-[7px] font-bold uppercase text-[#C76D6D]">
              ENEMY
            </span>
            <span className="truncate font-display text-[10.5px] font-bold text-[#ECEEF2]">
              {isPvp ? opponentName : 'Enemy'}
            </span>
            <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#C8A97E]">
              {view.oppAp}/{view.oppMaxAp}AP
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <span className="rounded-[2px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 text-[8.5px] font-bold tabular-nums text-[#ECEEF2]">
              R{gameState.turn}
            </span>
            {fatigueInfo.active && (
              <span
                title={`Astral Fatigue x${fatigueInfo.stacks}: +${fatigueInfo.damageBonusPct}% DMG, -${fatigueInfo.healShieldReductionPct}% Heal/Shield`}
                className="rounded-[2px] border border-[#C76D6D]/55 bg-[#C76D6D]/15 px-1.5 py-0.5 text-[8px] font-bold tabular-nums text-[#C76D6D]"
              >
                FATIGUE x{fatigueInfo.stacks}
              </span>
            )}
            <span
              className={`rounded-[2px] border px-1.5 py-0.5 text-[7.5px] font-bold uppercase ${
                isMyTurn
                  ? 'border-[#5B8FB9]/50 bg-[#5B8FB9]/15 text-[#5B8FB9]'
                  : isWaitingForOpponent || gameState.phase === 'AI_ACTION'
                    ? 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]'
                    : 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]'
              }`}
            >
              {isMyTurn
                ? 'KAMU'
                : isWaitingForOpponent
                  ? 'LAWAN'
                  : gameState.phase === 'AI_ACTION'
                    ? 'ENEMY'
                    : gameState.phase === 'CLASH'
                      ? 'CLASH'
                      : 'END'}
            </span>
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => {
                  playSfx('modal_open');
                  onOpenGuide();
                }}
                title="Panduan Duel & Codex"
                aria-label="Panduan Duel"
                className="inline-flex touch-manipulation cursor-pointer items-center rounded-[4px] border border-[#5B8FB9]/40 bg-[#121316] p-1 text-[#5B8FB9]"
              >
                <HelpCircle className="h-3 w-3" />
              </button>
            )}
            {isPvp && (
              <button
                type="button"
                onClick={handleTogglePvpChat}
                title="PvP Chat"
                aria-label="PvP Chat"
                className={`relative inline-flex touch-manipulation cursor-pointer items-center gap-0.5 rounded-[4px] border px-1.5 py-1 text-[8.5px] font-semibold ${
                  isChatOpen
                    ? 'border-[#5B8FB9] bg-[#23262E] text-[#ECEEF2]'
                    : 'border-white/[0.08] bg-[#121316] text-[#ECEEF2]'
                }`}
              >
                <MessageSquare className="h-2.5 w-2.5 text-[#5B8FB9]" />
                {unreadPvpChat > 0 && (
                  <span className="inline-flex min-w-[14px] items-center justify-center rounded-[2px] bg-[#C76D6D] px-1 text-[7.5px] font-bold leading-[13px] tabular-nums text-[#121316]">
                    {unreadPvpChat > 9 ? '9+' : unreadPvpChat}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                setIsLogOpen((prev) => !prev);
              }}
              title="Battle Log"
              className="inline-flex touch-manipulation cursor-pointer items-center gap-0.5 rounded-[4px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 text-[8.5px] font-semibold tabular-nums text-[#ECEEF2]"
            >
              <ScrollText className="h-2.5 w-2.5 text-[#5B8FB9]" />
              <span>{gameState.logs.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Unmute' : 'Mute'}
              className={`inline-flex touch-manipulation cursor-pointer items-center rounded-[4px] border p-1 ${
                muted
                  ? 'border-[#C76D6D]/45 bg-[#121316] text-[#C76D6D]'
                  : 'border-white/[0.08] bg-[#121316] text-[#9499A6]'
              }`}
            >
              {muted ? <VolumeX className="h-2.5 w-2.5" /> : <Volume2 className="h-2.5 w-2.5" />}
            </button>
            {(onBackToMenu || onBackToDraft) && (
              <button
                type="button"
                onClick={onBackToMenu || onBackToDraft}
                title="Keluar"
                className="inline-flex touch-manipulation cursor-pointer items-center rounded-[4px] border border-[#C76D6D]/40 bg-[#121316] p-1 text-[#C76D6D]"
              >
                <ArrowLeft className="h-2.5 w-2.5" />
              </button>
            )}
          </div>
        </header>

        {/* 1. KOLOM KIRI (DESKTOP lg+) / BARIS 4 & PLAYER STRIP (MOBILE <lg) */}
        <section
          aria-label="Player Side"
          className="contents lg:flex lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-2"
        >
          {/* Player Info + Astral Energy Pips */}
          <div className="order-5 shrink-0 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2.5 py-1.5 lg:order-none lg:px-3 lg:py-2.5">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border text-[7px] font-bold lg:h-7 lg:w-7 lg:text-[9px] ${playerEl.badgeClass}`}
                  title={`Elemen Utama: ${leadPlayerUnit?.element || 'PUR'}`}
                >
                  {leadPlayerUnit?.element?.slice(0, 3) || 'AST'}
                </span>
                <div className="flex min-w-0 items-center gap-2 lg:block">
                  <div className="flex items-center gap-1">
                    <span className="truncate font-display text-[10.5px] font-bold text-[#ECEEF2] lg:text-sm">
                      {playerProfile?.username || 'PLAYER'}
                    </span>
                    <span className="rounded-[2px] border border-[#5B8FB9]/45 bg-[#5B8FB9]/15 px-1 py-0 text-[7px] font-bold uppercase tracking-wider text-[#5B8FB9] lg:text-[8.5px]">
                      ALLY
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9.5px] font-medium tabular-nums text-[#5B8FB9] lg:mt-0.5 lg:text-xs">
                    <span className="inline-flex items-center gap-0.5 font-bold">
                      <Zap className="h-2.5 w-2.5 text-[#C8A97E] lg:h-3 lg:w-3" />
                      AP {view.ap}/{view.maxAp}
                    </span>
                    <span className="inline-flex gap-0.5">
                      {Array.from({ length: view.maxAp }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 w-3 rounded-[2px] lg:h-2 lg:w-3.5 ${
                            idx < view.ap
                              ? 'bg-[#5B8FB9]'
                              : 'border border-white/[0.08] bg-[#121316]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              </div>
              {hasHannahDiscountAvailable && (
                <span className="truncate text-[8px] font-bold text-[#6BA384] lg:hidden">
                  ★ Buff -1 AP
                </span>
              )}
            </div>
            {hasHannahDiscountAvailable && (
              <p className="mt-1 hidden truncate text-[9px] text-[#6BA384] lg:block">
                ★ Pasif Hannah: Buff pertama -1 AP
              </p>
            )}
          </div>

          {/* Player Char Deck (Mobile: order-4 grid-cols-4 | Desktop: 4 kartu vertikal) */}
          <div
            aria-label="Player Squad"
            className="order-4 grid shrink-0 grid-cols-4 gap-1.5 lg:order-none lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-2"
          >
            {view.bottomTeam.map((unit) => {
              const isTerminalia = hasDebuff(unit, 'terminalia');
              const targetableForBuff =
                !isPlayerBusy && isBuffActive && unit.id !== 'gojo' && !isTerminalia;
              const targetableForSwap =
                !isPlayerBusy &&
                Boolean(pendingSoulSwap && !pendingSoulSwap.allyUid) &&
                !isTerminalia;

              return (
                <TacticalUnitCard
                  key={unit.uid}
                  unit={unit}
                  side="left"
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

        {/* 2. KOLOM TENGAH (DESKTOP lg+) / BARIS 3 & 5 DECK (MOBILE <lg) */}
        <section
          aria-label="Center Tactical Arena"
          className="contents lg:flex lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-2"
        >
          {/* Desktop Realtime Stats HUD */}
          <header className="hidden shrink-0 flex-wrap items-center justify-between gap-1 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-3 py-1.5 lg:flex">
            <div className="flex items-center gap-2">
              <span className="rounded-[2px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#ECEEF2]">
                R{gameState.turn}
              </span>
              {fatigueInfo.active && (
                <span
                  title={`Astral Fatigue x${fatigueInfo.stacks}: +${fatigueInfo.damageBonusPct}% Damage serangan unit, -${fatigueInfo.healShieldReductionPct}% efektivitas Heal & Shield`}
                  className="rounded-[2px] border border-[#C76D6D]/55 bg-[#C76D6D]/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#C76D6D]"
                >
                  FATIGUE x{fatigueInfo.stacks}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[10px] font-medium tabular-nums text-[#9499A6]">
                <Layers className="h-3 w-3 text-[#5B8FB9]" />
                {gameState.deck.length}
              </span>
              <span
                className={`rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  isMyTurn
                    ? 'border-[#5B8FB9]/50 bg-[#5B8FB9]/15 text-[#5B8FB9]'
                    : isWaitingForOpponent || gameState.phase === 'AI_ACTION'
                      ? 'border-[#C76D6D]/45 bg-[#C76D6D]/15 text-[#C76D6D]'
                      : 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]'
                }`}
              >
                {isMyTurn
                  ? 'GILIRAN KAMU'
                  : isWaitingForOpponent
                    ? 'GILIRAN LAWAN'
                    : gameState.phase === 'AI_ACTION'
                      ? 'ENEMY TURN'
                      : gameState.phase === 'CLASH'
                        ? 'CLASH!'
                        : 'SELESAI'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {onOpenGuide && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playSfx('modal_open');
                    onOpenGuide();
                  }}
                  title="Panduan Duel & Codex"
                  className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border border-[#5B8FB9]/40 bg-[#121316] px-2 py-1 text-[10.5px] font-semibold text-[#5B8FB9] hover:bg-[#23262E]"
                >
                  <HelpCircle className="h-3 w-3" />
                  <span>?</span>
                </button>
              )}
              {isPvp && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={handleTogglePvpChat}
                  title="PvP Chat"
                  className={`relative inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold ${
                    isChatOpen
                      ? 'border-[#5B8FB9] bg-[#23262E] text-[#ECEEF2]'
                      : 'border-white/[0.08] bg-[#121316] text-[#ECEEF2] hover:border-[#5B8FB9]/50'
                  }`}
                >
                  <MessageSquare className="h-3 w-3 text-[#5B8FB9]" />
                  <span>Chat</span>
                  {unreadPvpChat > 0 && (
                    <span className="inline-flex min-w-[16px] items-center justify-center rounded-[2px] bg-[#C76D6D] px-1 text-[8.5px] font-bold leading-4 tabular-nums text-[#121316]">
                      {unreadPvpChat > 9 ? '9+' : unreadPvpChat}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  setIsLogOpen((prev) => !prev);
                }}
                title="Buka Battle Log"
                className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2 py-1 text-[10.5px] font-semibold tabular-nums text-[#ECEEF2] hover:border-[#5B8FB9]/50"
              >
                <ScrollText className="h-3 w-3 text-[#5B8FB9]" />
                <span>Log</span>
                <span className="rounded-[2px] bg-[#23262E] px-1 text-[8px] text-[#5B8FB9]">
                  {gameState.logs.length}
                </span>
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => setMuted(toggleSoundMuted())}
                title={muted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
                className={`inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold ${
                  muted
                    ? 'border-[#C76D6D]/45 bg-[#121316] text-[#C76D6D]'
                    : 'border-white/[0.08] bg-[#121316] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={handleRematch}
                title="Reset / Rematch"
                className="inline-flex touch-manipulation cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-1 text-[#9499A6] hover:text-[#ECEEF2]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
              {(onBackToMenu || onBackToDraft) && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToMenu || onBackToDraft}
                  title="Keluar / Menyerah"
                  className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border border-[#C76D6D]/40 bg-[#121316] px-2 py-1 text-[10px] font-bold text-[#C76D6D] hover:bg-[#23262E]"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Keluar</span>
                </button>
              )}
            </div>
          </header>

          {isPvp && pvpOpponentLeft && gameState.phase !== 'FINISHED' && (
            <div className="order-3 flex shrink-0 items-center justify-between gap-2 rounded-[4px] border border-[#C76D6D]/45 bg-[#1A1C21] px-2.5 py-1.5 text-[10px] font-medium text-[#C76D6D] lg:order-none lg:px-3 lg:text-[11px]">
              <span className="truncate">Lawan ({opponentName}) terputus.</span>
              {onBackToMenu && (
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="shrink-0 cursor-pointer rounded-[4px] bg-[#C76D6D] px-2 py-0.5 font-bold text-[#121316]"
                >
                  Menu
                </button>
              )}
            </div>
          )}

          {/* Center Table Play Zone */}
          <div className="order-3 flex min-h-[108px] flex-1 flex-col justify-between gap-1.5 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-2 sm:p-2.5 lg:order-none lg:p-3">
            {clashOrderPreview.length > 0 && gameState.phase !== 'FINISHED' && (
              <div
                aria-label="Clash Turn Order"
                className="flex items-center gap-1.5 overflow-x-auto rounded-[2px] border border-white/[0.06] bg-[#121316] px-2 py-1 text-[9.5px] tabular-nums lg:text-[10.5px]"
              >
                <span className="shrink-0 font-semibold text-[#C8A97E]">
                  SPD Order:
                </span>
                <div className="flex min-w-0 items-center gap-1">
                  {clashOrderPreview.slice(0, 5).map((entry, idx) => {
                    const isAlly = entry.side === mySide;
                    const isActingNow = lungingUid === entry.uid;
                    return (
                      <span
                        key={entry.uid}
                        title={`#${entry.order} ${entry.name} (SPD ${entry.speed})`}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-medium ${
                          isActingNow
                            ? 'border-[#C8A97E] bg-[#C8A97E]/20 text-[#ECEEF2]'
                            : idx === 0
                              ? isAlly
                                ? 'border-[#5B8FB9]/60 bg-[#5B8FB9]/15 text-[#ECEEF2]'
                                : 'border-[#C76D6D]/60 bg-[#C76D6D]/15 text-[#ECEEF2]'
                              : isAlly
                                ? 'border-[#5B8FB9]/25 bg-[#1A1C21] text-[#9499A6]'
                                : 'border-[#C76D6D]/25 bg-[#1A1C21] text-[#9499A6]'
                        }`}
                      >
                        <span className={idx === 0 ? 'font-bold text-[#C8A97E]' : ''}>
                          #{entry.order}
                        </span>
                        <span className="max-w-[54px] truncate sm:max-w-[74px]">
                          {entry.name.split(' ')[0]}
                        </span>
                        <span className="opacity-75">{entry.speed}</span>
                      </span>
                    );
                  })}
                  {clashOrderPreview.length > 5 && (
                    <span className="shrink-0 text-[#9499A6]">
                      +{clashOrderPreview.length - 5}
                    </span>
                  )}
                </div>
              </div>
            )}
            <div
              ref={tableDropZoneRef}
              onClick={handleClickChaosZone}
              className={`relative flex min-h-0 flex-1 touch-manipulation flex-col items-center justify-center rounded-[4px] border border-dashed p-2 text-center transition-all duration-150 lg:p-4 ${
                getCenterDropZoneClass({
                  isDragging: Boolean(pointerDrag?.isDragging),
                  isHoveringDropZone,
                  isChaosCard:
                    activeCard?.category === 'CHAOS' ||
                    (activeCard?.category === 'EFFECT' &&
                      activeCard?.targetType !== 'single_enemy'),
                  hasHeldCard: Boolean(selectedCardId && activeCard),
                  isPlayerBusy,
                })
              }`}
            >
              {clashLabel ? (
                <div className="flex flex-col items-center gap-1 lg:gap-1.5">
                  <Swords className="h-5 w-5 text-[#C8A97E] lg:h-7 lg:w-7" />
                  <p className="font-display text-xs font-bold text-[#C8A97E] sm:text-sm lg:text-base">
                    {clashLabel}
                  </p>
                </div>
              ) : pointerDrag?.isDragging ? (
                <div className="pointer-events-none flex flex-col items-center gap-1">
                  <Sparkles
                    className={`h-6 w-6 lg:h-8 lg:w-8 ${
                      isHoveringDropZone ? 'text-[#C8A97E]' : 'text-[#5B8FB9]'
                    }`}
                  />
                  <p className="font-display text-xs font-bold uppercase tracking-wider text-[#ECEEF2] sm:text-sm">
                    {pointerDrag.card.category === 'CHAOS' ||
                    (pointerDrag.card.category === 'EFFECT' &&
                      pointerDrag.card.targetType !== 'single_enemy')
                      ? `Lepas di Meja: Aktifkan ${pointerDrag.card.name}`
                      : `Lepas di Meja: Pilih Target ${pointerDrag.card.name}`}
                  </p>
                  <p className="text-[10.5px] font-medium text-[#5B8FB9]">
                    {isHoveringDropZone
                      ? 'Siap dilepaskan di Table Play Zone!'
                      : 'Seret masuk ke area meja tengah'}
                  </p>
                </div>
              ) : pendingSoulSwap ? (
                <div className="w-full max-w-sm space-y-1.5 rounded-[4px] border border-[#C8A97E]/45 bg-[#23262E] p-2.5">
                  <p className="font-display text-[11px] font-bold text-[#C8A97E] lg:text-xs">
                    {!pendingSoulSwap.allyUid
                      ? 'Soul Swap (1/2): Ketuk 1 Karaktermu'
                      : 'Soul Swap (2/2): Ketuk 1 Lawan'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickRandomSoulSwap();
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] bg-[#5B8FB9] px-2.5 py-1 text-[10px] font-bold text-[#121316] hover:bg-[#6d9ec5] lg:text-[11px]"
                    >
                      <Shuffle className="h-3 w-3" /> Acak
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingSoulSwap(null);
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1 text-[10px] font-semibold text-[#9499A6] hover:text-[#ECEEF2] lg:text-[11px]"
                    >
                      <X className="h-3 w-3" /> Batal
                    </button>
                  </div>
                </div>
              ) : pendingUltimateCaster ? (
                <div className="flex w-full max-w-sm flex-col items-center gap-1.5 rounded-[4px] border border-[#C8A97E]/45 bg-[#23262E] p-2.5">
                  <p className="font-display text-[11px] font-bold text-[#C8A97E] lg:text-xs">
                    Ketuk 1 Lawan untuk{' '}
                    <span className="text-[#ECEEF2]">{pendingUltimateCaster.ultimate.name}</span>
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingUltimateCaster(null);
                    }}
                    className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1 text-[10px] font-semibold text-[#9499A6] hover:text-[#ECEEF2] lg:text-[11px]"
                  >
                    <X className="h-3 w-3" /> Batal
                  </button>
                </div>
              ) : selectedCardId && activeCard ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex w-full max-w-md flex-col items-center gap-1.5 rounded-[4px] border border-[#5B8FB9]/50 bg-[#23262E] p-2.5 shadow-xl sm:p-3"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        CARD_CATEGORIES[activeCard.category].badgeClass
                      }`}
                    >
                      {activeCard.category === 'CHAOS'
                        ? 'CHAOS READY'
                        : isInstantCommandActive
                          ? 'COMMAND READY'
                          : 'MENUNGGU TARGET'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCardId(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2 py-0.5 text-[10px] font-bold text-[#9499A6] hover:border-[#C76D6D]/50 hover:text-[#C76D6D]"
                    >
                      <X className="h-3 w-3" /> Batal
                    </button>
                  </div>
                  <p className="font-display text-xs font-bold text-[#ECEEF2] sm:text-sm">
                    {activeCard.name}
                  </p>
                  <p className="line-clamp-2 text-[10px] text-[#9499A6] sm:text-xs">
                    {activeCard.desc}
                  </p>
                  {isAutoTableActive ? (
                    <button
                      type="button"
                      onClick={handleClickChaosZone}
                      className={`mt-0.5 inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#121316] hover:opacity-90 ${
                        isChaosActive ? 'bg-[#C8A97E]' : 'bg-[#5B8FB9]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {isChaosActive ? 'Aktifkan Chaos Card' : 'Aktifkan Effect Card'}
                    </button>
                  ) : (
                    <p className="text-[10.5px] font-bold text-[#5B8FB9]">
                      {isBuffActive
                        ? 'Ketuk 1 Unit Timmu yang disorot!'
                        : 'Ketuk 1 Unit Lawan yang disorot!'}
                    </p>
                  )}
                </div>
              ) : activeStageShowcase ? (
                <div
                  className={`w-full max-w-md space-y-0.5 rounded-[4px] border p-2.5 lg:space-y-1 lg:p-3 ${
                    aiShowcase
                      ? 'border-[#C76D6D]/45 bg-[#23262E]'
                      : 'border-[#5B8FB9]/45 bg-[#23262E]'
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold ${
                      aiShowcase ? 'text-[#C76D6D]' : 'text-[#5B8FB9]'
                    }`}
                  >
                    {aiShowcase
                      ? `${isPvp ? opponentName : 'Enemy'} · ${aiShowcase.kind}`
                      : `${playedCardShowcase.actor} · ${playedCardShowcase.kind}`}
                  </p>
                  <p className="font-display text-xs font-bold text-[#ECEEF2] lg:text-base">
                    {activeStageShowcase.title}
                  </p>
                  <p className="line-clamp-2 text-[10px] text-[#9499A6] lg:text-xs">
                    {activeStageShowcase.desc}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <Sparkles className="h-4 w-4 text-[#5B8FB9] lg:h-5 lg:w-5" />
                  <p className="font-display text-xs font-bold text-[#ECEEF2] lg:text-sm">
                    Table Play Zone
                  </p>
                  <p className="text-[10.5px] text-[#9499A6] lg:text-[11px]">
                    Seret kartu dari kipas ke meja tengah untuk memainkannya.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Bagian Bawah 1: Fanned Card Hand */}
          <div
            aria-label="Player Hand Fan"
            className="order-6 relative shrink-0 overflow-visible rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2 pb-1.5 pt-2 lg:order-none lg:px-3 lg:pb-2 lg:pt-2.5"
          >
            <div className="mb-1 flex items-center justify-between gap-1 px-0.5 text-[10px] font-medium text-[#9499A6] lg:text-[11px]">
              <span className="tabular-nums">Kipas Kartu ({view.hand.length})</span>
              <span className="truncate font-normal">
                {isWaitingForOpponent
                  ? `Menunggu ${opponentName}...`
                  : selectedCardId
                    ? 'Pilih target di arena atau Batal'
                    : 'Sentuh untuk pratinjau · Seret ke meja'}
              </span>
            </div>

            <div className="relative overflow-visible">
              {isWaitingForOpponent && (
                <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-[4px] bg-[#121316]/85 backdrop-blur-[1px]">
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#C76D6D]/45 bg-[#1A1C21] px-3 py-1 text-[10.5px] font-semibold text-[#C76D6D] lg:text-xs">
                    <Lock className="h-3 w-3" />
                    MENUNGGU LAWAN...
                  </span>
                </div>
              )}

              {view.hand.length === 0 ? (
                <div className="flex min-h-[112px] items-center justify-center rounded-[4px] border border-dashed border-white/[0.08] text-[10px] text-[#9499A6] sm:min-h-[144px] lg:min-h-[164px]">
                  Tidak ada kartu tersisa pada giliran ini.
                </div>
              ) : (
                <div className="flex min-h-[118px] items-end justify-center overflow-visible pb-2 pt-2 sm:min-h-[152px] lg:min-h-[172px]">
                  {view.hand.map((card, index) => {
                    const effCost = getEffectiveApCost(gameState, view.mySide, card);
                    const canAfford = view.ap >= effCost;
                    const isSelected = selectedCardId === card.instanceId;
                    const isHovered = hoveredCardId === card.instanceId;
                    const isBeingDragged =
                      Boolean(pointerDrag?.isDragging) &&
                      pointerDrag?.card?.instanceId === card.instanceId;

                    return (
                      <ActionCard
                        key={card.instanceId}
                        card={card}
                        effectiveApCost={effCost}
                        canAfford={canAfford}
                        isSelected={isSelected}
                        isHovered={isHovered}
                        isBeingDragged={isBeingDragged}
                        index={index}
                        total={view.hand.length}
                        disabled={isPlayerBusy}
                        onPointerDownCard={handleCardPointerDown}
                        onHoverStart={(c) => setHoveredCardId(c.instanceId)}
                        onHoverEnd={(c) =>
                          setHoveredCardId((prev) =>
                            prev === c.instanceId ? null : prev
                          )
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bagian Bawah 2: Tombol End Turn tepat di bawah susunan kipas kartu */}
          <button
            type="button"
            disabled={isPlayerBusy}
            onMouseEnter={() => {
              if (!isPlayerBusy) playMenuHover();
            }}
            onClick={handleExecuteTurnAndClash}
            className={`order-7 flex min-h-[46px] w-full shrink-0 touch-manipulation items-center justify-center gap-2 rounded-[4px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition sm:py-3 sm:text-sm lg:order-none ${
              isPlayerBusy
                ? 'cursor-not-allowed border border-white/[0.08] bg-[#1A1C21] text-[#9499A6]/50'
                : 'cursor-pointer bg-[#5B8FB9] text-[#121316] hover:bg-[#6d9ec5] active:scale-[0.99]'
            }`}
          >
            <Swords className="h-4 w-4 shrink-0" />
            {isAwaitingHost ? (
              <span>Awaiting Host...</span>
            ) : isWaitingForOpponent ? (
              <span>Menunggu Lawan...</span>
            ) : (
              <span>Execute Clash / End Turn</span>
            )}
          </button>
        </section>

        {/* 3. KOLOM KANAN (DESKTOP lg+) / BARIS 2 ENEMY SQUAD (MOBILE <lg) */}
        <section
          aria-label="Enemy Side"
          className="contents lg:flex lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-2"
        >
          {/* Desktop Enemy Info */}
          <div className="hidden shrink-0 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-3 py-2.5 lg:block">
            <div className="flex flex-row-reverse items-center justify-between gap-1.5">
              <div className="flex min-w-0 flex-row-reverse items-center gap-1.5 text-right">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border text-[9px] font-bold ${enemyEl.badgeClass}`}
                  title={`Elemen Utama: ${leadEnemyUnit?.element || 'ABY'}`}
                >
                  {leadEnemyUnit?.element?.slice(0, 3) || 'FOE'}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-row-reverse items-center gap-1">
                    <span className="truncate font-display text-sm font-bold text-[#ECEEF2]">
                      {isPvp ? opponentName : 'ENEMY COMMANDER'}
                    </span>
                    <span className="rounded-[2px] border border-[#C76D6D]/45 bg-[#C76D6D]/15 px-1 py-0 text-[8.5px] font-bold uppercase tracking-wider text-[#C76D6D]">
                      ENEMY
                    </span>
                  </div>
                  <div className="flex flex-row-reverse items-center gap-1.5 text-xs font-medium tabular-nums text-[#9499A6]">
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#C8A97E]">
                      AP {view.oppAp}/{view.oppMaxAp}
                      <Zap className="h-3 w-3" />
                    </span>
                    <span>
                      Hand: {view.oppHandCount}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enemy Char Deck (Mobile: order-2 grid-cols-4 | Desktop: 4 kartu vertikal cerminan) */}
          <div
            aria-label="Opponent Squad"
            className="order-2 grid shrink-0 grid-cols-4 gap-1.5 lg:order-none lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-2"
          >
            {view.topTeam.map((unit) => {
              const isTerminalia = hasDebuff(unit, 'terminalia');
              const targetableForDebuff =
                !isPlayerBusy && isDebuffActive && !isTerminalia;
              const targetableForUlt =
                !isPlayerBusy &&
                Boolean(pendingUltimateCaster) &&
                (!isTerminalia || pendingUltimateCaster?.ultimate?.effectKey === 'terminalia');
              const targetableForSwap =
                !isPlayerBusy &&
                Boolean(pendingSoulSwap?.allyUid) &&
                !isTerminalia;

              return (
                <TacticalUnitCard
                  key={unit.uid}
                  unit={unit}
                  side="right"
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
      </main>

      {/* Floating Card Ghost saat Pointer/Touch Dragging */}
      {pointerDrag?.isDragging && (
        <div
          className="pointer-events-none fixed left-0 top-0 z-[60]"
          style={{
            width: pointerDrag.width,
            height: pointerDrag.height,
            transform: `translate3d(${pointerDrag.x - pointerDrag.width / 2}px, ${pointerDrag.y - pointerDrag.height / 2}px, 0) scale(1.06)`,
          }}
        >
          <FannedCardBody
            card={pointerDrag.card}
            effectiveApCost={pointerDrag.effectiveApCost}
            canAfford
            isFloatingGhost
          />
        </div>
      )}
    </div>
  );
}

function getCenterDropZoneClass({
  isDragging,
  isHoveringDropZone,
  isChaosCard,
  hasHeldCard,
  isPlayerBusy,
}) {
  if (isPlayerBusy) {
    return 'border-white/[0.06] bg-[#121316]/60';
  }
  if (isDragging && isHoveringDropZone) {
    return isChaosCard
      ? 'border-[#C8A97E] bg-[#23262E] scale-[1.01]'
      : 'border-[#5B8FB9] bg-[#23262E] scale-[1.01]';
  }
  if (isDragging) {
    return 'border-[#5B8FB9]/70 bg-[#121316]/90';
  }
  if (hasHeldCard) {
    return isChaosCard
      ? 'border-[#C8A97E]/65 bg-[#23262E] cursor-pointer'
      : 'border-[#5B8FB9]/65 bg-[#23262E]';
  }
  return 'border-white/[0.08] bg-[#121316]/70';
}
