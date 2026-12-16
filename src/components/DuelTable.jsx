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
} from 'lucide-react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { CARD_CATEGORIES } from '../data/cards.js';
import FloatingCombatText from './FloatingCombatText.jsx';
import UltimateCutIn, { ULTIMATE_CUTIN_DURATION_MS } from './UltimateCutIn.jsx';
import { recordPlayerMatchResult } from '../lib/supabase.js';
import { triggerHeavyHaptic } from '../utils/haptics.js';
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
  getEffectiveAtk,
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

const STATUS_META = {
  overclock: {
    label: '+60% ATK',
    icon: Flame,
    cls: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
  },
  double_strike: {
    label: '2x Clash',
    icon: Swords,
    cls: 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200',
  },
  mirror_ward: {
    label: 'Mirror',
    icon: RefreshCw,
    cls: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
  },
  mugen_binding: {
    label: 'Bound',
    icon: Lock,
    cls: 'border-rose-500/50 bg-rose-500/20 text-rose-200',
  },
  spatial_lockdown: {
    label: 'Sealed',
    icon: Lock,
    cls: 'border-purple-400/60 bg-purple-600/25 text-purple-200',
  },
  armor_fracture: {
    label: '+40% Dmg',
    icon: Shield,
    cls: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
  },
  spirit_sickness: {
    label: 'Poison',
    icon: Skull,
    cls: 'border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200',
  },
  parasite_tether: {
    label: 'Tether',
    icon: Zap,
    cls: 'border-purple-400/50 bg-purple-500/20 text-purple-200',
  },
  taunt_beacon: {
    label: 'Taunt',
    icon: Crosshair,
    cls: 'border-red-400/60 bg-red-500/25 text-red-200',
  },
  atk_down: {
    label: '-30% ATK',
    icon: ArrowDownWideNarrow,
    cls: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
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
  const ultReady =
    isPlayerSide &&
    unit.alive &&
    unit.ultimateGauge >= 100 &&
    !isSealed &&
    canUseUltimate;
  const isUltFull = unit.alive && unit.ultimateGauge >= 100 && !isSealed;
  const isAnotherDimension = unit.origin === 'Another Dimension';
  const ambientHex = unit.ambientColor?.hex || '#a855f7';
  const ambientSecondary = unit.ambientColor?.secondaryHex || ambientHex;

  const frameGradientClass = (() => {
    if (!unit.alive) return 'bg-slate-800/70 opacity-45 grayscale';
    if (isSelected) return 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500';
    if (isDragOver && isTargetable) {
      if (targetTone === 'buff') return 'bg-gradient-to-br from-sky-300 via-cyan-400 to-amber-300 scale-[1.02]';
      if (targetTone === 'debuff') return 'bg-gradient-to-br from-rose-400 via-red-500 to-fuchsia-400 scale-[1.02]';
      return 'bg-gradient-to-br from-fuchsia-300 via-purple-400 to-cyan-300 scale-[1.02]';
    }
    if (isTargetable) {
      if (targetTone === 'buff') {
        return 'bg-gradient-to-br from-sky-400 via-blue-500/85 to-amber-400/80 cursor-pointer ring-1 ring-sky-400/70';
      }
      if (targetTone === 'debuff' || targetTone === 'ult') {
        return 'bg-gradient-to-br from-rose-400 via-red-500/85 to-fuchsia-500/80 cursor-pointer ring-1 ring-rose-400/70';
      }
      return 'bg-gradient-to-br from-fuchsia-400 via-purple-500 to-cyan-400 cursor-pointer ring-1 ring-fuchsia-400/70';
    }
    if (isAnotherDimension) {
      return 'bg-gradient-to-br from-fuchsia-500/85 via-purple-600/70 to-fuchsia-400/85';
    }
    return isPlayerSide
      ? 'bg-gradient-to-br from-sky-500/50 via-slate-700/80 to-slate-600/70'
      : 'bg-gradient-to-br from-rose-500/50 via-slate-700/80 to-slate-800/85';
  })();

  const innerSurfaceClass = isAnotherDimension
    ? 'bg-gradient-to-br from-[#19092b] via-[#0e091b] to-[#080913]'
    : 'bg-gradient-to-br from-[#0d1220] via-[#090d17] to-[#060810]';

  const lungeClass = isLunging
    ? isPlayerSide
      ? 'animate-lunge-right z-20'
      : 'animate-lunge-left z-20'
    : '';

  const hitClass = isHit ? 'animate-hit-flash' : '';

  const hasStatuses =
    unit.buffs.length > 0 ||
    unit.debuffs.length > 0 ||
    (unit.adaptedElements?.length ?? 0) > 0 ||
    (unit.adaptedDebuffs?.length ?? 0) > 0;

  return (
    <div className={`relative min-w-0 w-full lg:flex-1 lg:min-h-0 ${lungeClass} ${hitClass}`}>
      <FloatingCombatText popups={floatingPopups} />

      {isUltFull && (
        <div
          className="animate-ult-pulse pointer-events-none absolute -inset-0.5 z-0 rounded-md blur-sm"
          style={{
            background: `radial-gradient(circle at center, ${ambientHex}99 0%, ${ambientSecondary}44 60%, transparent 80%)`,
          }}
        />
      )}

      <div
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
        style={
          isUltFull
            ? {
                background: `linear-gradient(135deg, ${ambientHex}, ${ambientSecondary}, ${ambientHex})`,
              }
            : undefined
        }
        className={`clip-card-chamfer relative z-10 h-full w-full touch-manipulation p-[1.5px] transition-transform duration-150 ${frameGradientClass}`}
      >
        <div
          className={`clip-card-chamfer-inner relative flex h-full w-full flex-col justify-between gap-0.5 overflow-hidden p-1 text-left sm:items-center sm:gap-1.5 sm:p-1.5 lg:items-stretch lg:gap-2 lg:p-2 ${innerSurfaceClass} ${
            isPlayerSide ? 'sm:flex-row sm:text-left' : 'sm:flex-row-reverse sm:text-right'
          }`}
        >
          <div className="pointer-events-none absolute inset-[2px] border border-white/[0.05]" />

          {isHit && (
            <div className="animate-hit-flash-overlay pointer-events-none absolute inset-0 z-30 bg-gradient-to-r from-white/70 via-rose-500/50 to-transparent" />
          )}

          {/* 1:1 Portrait */}
          <div className="relative aspect-square w-full max-h-[52px] shrink-0 self-center overflow-hidden rounded-xs border border-white/15 bg-slate-950 sm:h-11 sm:w-11 sm:max-h-none lg:h-full lg:w-auto lg:max-h-[112px] lg:max-w-[92px]">
            {portraitSrc && (
              <img
                src={portraitSrc}
                alt={unit.name}
                className="h-full w-full object-cover object-top"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
            <span
              className={`pointer-events-none absolute top-0.5 ${
                isPlayerSide ? 'left-0.5' : 'right-0.5'
              } hidden rounded-xs border px-1 py-0 font-mono text-[6.5px] font-extrabold backdrop-blur-xs lg:inline-flex lg:text-[8px] ${el.badgeClass}`}
            >
              {unit.element}
            </span>
            <span
              className={`pointer-events-none absolute bottom-0.5 ${
                isPlayerSide ? 'left-0.5' : 'right-0.5'
              } hidden rounded-xs bg-black/70 px-1 font-mono text-[7px] text-slate-200 lg:inline-block`}
            >
              SPD {unit.speed}
            </span>
            <div className="pointer-events-none absolute inset-x-1 bottom-0.5 sm:hidden">
              <div className="truncate font-display text-[8.5px] font-bold leading-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                {unit.name}
              </div>
            </div>
            {!unit.alive && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85">
                <span className="font-mono text-[8px] font-black tracking-wider text-rose-300 lg:text-[9px]">
                  KO
                </span>
              </div>
            )}
          </div>

          {/* Info & Bars */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-0.5">
            {/* Row 1: Name + ATK (sm+ landscape & desktop; portrait mobile name sits on portrait vignette) */}
            <div
              className={`hidden items-center justify-between gap-1 sm:flex ${
                isPlayerSide ? 'flex-row' : 'flex-row-reverse'
              }`}
            >
              <span className="truncate font-display text-[10px] font-bold leading-tight text-white lg:text-xs">
                {unit.name}
              </span>
              <span className="hidden shrink-0 font-mono text-[8.5px] font-semibold text-amber-300 lg:inline">
                {effectiveAtk} ATK
              </span>
            </div>

            {/* Row 2: HP + Shield Track */}
            <div className="space-y-0.5">
              <div
                className={`flex items-center justify-between gap-1 font-mono text-[8px] leading-none sm:text-[9px] lg:text-[10px] ${
                  isPlayerSide ? 'flex-row' : 'flex-row sm:flex-row-reverse'
                }`}
              >
                <span className="truncate font-bold text-emerald-300">
                  {unit.hp}
                  <span className="hidden text-slate-500 lg:inline">/{unit.maxHp}</span>
                </span>
                {unit.shield > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-sky-300">
                    <Shield className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
                    +{unit.shield}
                  </span>
                )}
              </div>

              <div className="relative h-1.5 w-full overflow-hidden rounded-xs bg-slate-950 ring-1 ring-slate-800 lg:h-2">
                <div
                  className={`h-full transition-all duration-300 ${
                    hpPct > 50
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      : hpPct > 25
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                        : 'bg-gradient-to-r from-rose-600 to-red-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
                {unit.shield > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-400/75 transition-all duration-300"
                    style={{ width: `${shieldPct}%` }}
                  />
                )}
              </div>
            </div>

            {/* Row 3: Buff/Debuff Icons + Ult Button/Gauge */}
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
                    {unit.adaptedElements?.map((elCode) => (
                      <span
                        key={`adapt-el-${elCode}`}
                        title={`Adapted ${elCode}`}
                        className="inline-flex items-center border border-fuchsia-400/60 bg-purple-950/75 px-0.5 font-mono text-[6.5px] font-bold text-fuchsia-200 lg:px-1 lg:text-[8px]"
                      >
                        {elCode}
                      </span>
                    ))}
                    {unit.adaptedDebuffs?.map((debKey) => (
                      <span
                        key={`adapt-deb-${debKey}`}
                        title={`Immune ${debKey}`}
                        className="inline-flex items-center border border-amber-400/50 bg-amber-950/65 px-0.5 font-mono text-[6.5px] font-bold text-amber-200 lg:px-1 lg:text-[8px]"
                      >
                        IMM
                      </span>
                    ))}
                    {unit.buffs.map((b) => {
                      const meta = STATUS_META[b.key] || {
                        label: b.label,
                        icon: Sparkles,
                        cls: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
                      };
                      const Icon = meta.icon;
                      return (
                        <span
                          key={b.id}
                          title={meta.label}
                          className={`inline-flex items-center gap-0.5 border px-0.5 py-0 font-mono text-[6.5px] font-semibold lg:px-1 lg:text-[8px] ${meta.cls}`}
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
                        cls: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
                      };
                      const Icon = meta.icon;
                      return (
                        <span
                          key={d.id}
                          title={meta.label}
                          className={`inline-flex items-center gap-0.5 border px-0.5 py-0 font-mono text-[6.5px] font-semibold lg:px-1 lg:text-[8px] ${meta.cls}`}
                        >
                          <Icon className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
                          <span className="hidden xl:inline">{meta.label}</span>
                        </span>
                      );
                    })}
                  </>
                ) : (
                  <span className="hidden font-mono text-[7.5px] text-slate-600 lg:inline">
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
                  style={
                    ultReady
                      ? {
                          background: `linear-gradient(90deg, ${ambientHex}, #fde047, ${ambientSecondary})`,
                          boxShadow: `0 0 14px ${ambientHex}99`,
                        }
                      : undefined
                  }
                  className={`clip-tag-chamfer w-full shrink-0 touch-manipulation px-1 py-0.5 font-display text-[7.5px] font-extrabold uppercase tracking-wider transition-transform sm:w-auto sm:px-1.5 lg:px-2 lg:text-[10px] ${
                    ultReady
                      ? 'cursor-pointer text-slate-950 hover:brightness-110 active:scale-95'
                      : isSealed
                        ? 'cursor-not-allowed border border-purple-700/50 bg-purple-950/40 text-purple-300/70'
                        : 'cursor-not-allowed border border-slate-800 bg-slate-950/80 text-slate-400'
                  }`}
                >
                  {isSealed
                    ? 'SEAL'
                    : ultReady
                      ? '⚡ ULT'
                      : `${unit.ultimateGauge}%`}
                </button>
              ) : (
                <span
                  className={`hidden shrink-0 rounded-xs border px-1 py-0 font-mono text-[8px] font-bold sm:inline-block lg:text-[8.5px] ${
                    isUltFull
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-950/75 text-slate-400'
                  }`}
                >
                  {unit.ultimateGauge}%
                </span>
              )}
            </div>

            {/* Thin Ult Gauge Progress */}
            <div className="h-0.5 w-full overflow-hidden rounded-xs bg-slate-950 lg:h-1">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${unit.ultimateGauge}%`,
                  background:
                    unit.ultimateGauge >= 100
                      ? `linear-gradient(90deg, ${ambientHex}, #fde047, ${ambientSecondary})`
                      : `linear-gradient(90deg, #a855f7, ${ambientHex})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TacticalHandCard({
  card,
  effectiveApCost,
  canAfford,
  isSelected,
  disabled,
  onSelect,
  onDragStartCard,
  onDragEndCard,
}) {
  const cat = CARD_CATEGORIES[card.category];
  const isChaos = card.category === 'CHAOS';
  const isDiscounted = effectiveApCost < card.apCost;
  const Icon =
    card.category === 'BUFF'
      ? Shield
      : card.category === 'DEBUFF'
        ? Skull
        : Sparkles;

  return (
    <div
      draggable={!disabled && canAfford}
      onDragStart={(e) => {
        if (disabled || !canAfford) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('text/plain', card.instanceId);
        e.dataTransfer.effectAllowed = 'move';
        onDragStartCard?.(card);
      }}
      onDragEnd={() => onDragEndCard?.()}
      onMouseEnter={() => {
        if (!disabled && canAfford) playCardHover();
      }}
      onClick={() => {
        if (!disabled && canAfford) onSelect?.(card);
      }}
      title={`${card.name} (${effectiveApCost} AP): ${card.desc}`}
      className={`clip-card-chamfer group relative min-h-[84px] w-full min-w-0 touch-manipulation select-none p-[1.5px] transition-transform duration-150 sm:min-h-[96px] lg:min-h-[146px] xl:min-h-[160px] ${
        isChaos
          ? 'chaos-rainbow-border shadow-md shadow-fuchsia-500/25'
          : card.category === 'BUFF'
            ? 'bg-gradient-to-br from-sky-400/80 via-blue-500/45 to-amber-400/80'
            : 'bg-gradient-to-br from-rose-500/85 via-red-600/45 to-purple-500/85'
      } ${
        disabled || !canAfford
          ? 'cursor-not-allowed opacity-45 grayscale-[40%]'
          : 'cursor-pointer lg:cursor-grab lg:active:cursor-grabbing hover:-translate-y-1'
      } ${
        isSelected
          ? '-translate-y-1.5 ring-2 ring-amber-300 shadow-lg shadow-amber-400/35'
          : ''
      }`}
    >
      <div className="clip-card-chamfer-inner relative flex h-full w-full flex-col justify-between gap-0.5 overflow-hidden bg-gradient-to-b from-[#0d1220] via-[#080b14] to-[#05070c] p-1 sm:p-1.5 lg:p-2">
        {isChaos && (
          <div
            className={`holo-foil-sheen pointer-events-none absolute -inset-4 z-0 transition-opacity duration-300 ${
              isSelected ? 'opacity-85' : 'opacity-25 group-hover:opacity-75'
            }`}
          />
        )}

        {/* Top Row: Category + AP */}
        <div className="relative z-10 flex items-center justify-between gap-0.5">
          <span
            className={`inline-flex items-center gap-0.5 rounded-xs border px-1 py-0 font-mono text-[6.5px] font-bold uppercase lg:text-[8.5px] ${cat.badgeClass}`}
          >
            <Icon className="h-2.5 w-2.5" />
            <span className="hidden lg:inline">
              {card.category === 'CHAOS' ? 'CHAOS' : cat.name}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-0.5 rounded-xs px-1 py-0 font-display text-[8.5px] font-bold sm:text-[9.5px] lg:px-1.5 lg:text-[10.5px] ${
              isDiscounted
                ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/50'
                : canAfford
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'bg-rose-950/80 text-rose-400 ring-1 ring-rose-500/40'
            }`}
          >
            <Zap className="h-2 w-2 lg:h-2.5 lg:w-2.5" />
            {effectiveApCost}
          </span>
        </div>

        {/* Title */}
        <h4
          className={`relative z-10 line-clamp-2 font-display text-[9px] font-bold leading-tight sm:text-[10px] lg:text-[11px] ${
            isChaos ? 'chaos-glitch-text text-fuchsia-100' : 'text-white'
          }`}
        >
          {card.name}
        </h4>

        {/* Description (responsif line-clamp-3 agar tidak terpotong di mobile & desktop) */}
        <p className="relative z-10 line-clamp-3 text-[8px] leading-tight text-slate-300 sm:text-[10px] sm:leading-tight lg:text-[10px] lg:leading-tight">
          {card.desc}
        </p>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-slate-800/80 pt-0.5 font-mono text-[6.5px] uppercase text-slate-400 lg:text-[8px]">
          <span className="truncate">
            {card.category === 'BUFF'
              ? 'ALLY'
              : card.category === 'DEBUFF'
                ? 'FOE'
                : card.effectKey === 'swap_hp_percent'
                  ? 'SWAP'
                  : 'ARENA'}
          </span>
          {isSelected && <span className="font-bold text-amber-300">●</span>}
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
  onBackToDraft,
  onBackToMenu,
}) {
  const isPvp = mode === 'pvp';
  const isHost = !isPvp || pvpRole === 'host';

  const [gameState, setGameState] = useState(
    () => initialDuelState || createDuelState(playerCharIds, aiDifficulty)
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
  const [ultimateCutIn, setUltimateCutIn] = useState(null);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [isLogOpen, setIsLogOpen] = useState(false);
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
      gameState.winner
    ) {
      matchRecordedRef.current = true;
      const isDraw = gameState.winner === 'draw';
      const didWin = !isDraw && gameState.winner === mySide;
      const usedOgChar = view.bottomTeam.some(
        (u) => getCharacterById(u.id)?.pool === 'standard'
      );
      recordPlayerMatchResult(playerProfile.id, {
        didWin,
        isDraw,
        mode,
        aiDifficulty: gameState.aiDifficulty || aiDifficulty,
        usedOgChar,
        ultimatesUsed: playerUltimatesUsedRef.current,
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
        if (cardObj?.category === 'BUFF') playBuff();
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
    setGameState(createDuelState(playerCharIds, aiDifficulty));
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

  const leadPlayerUnit =
    view.bottomTeam.find((u) => u.alive && u.hp > 0) || view.bottomTeam[0];
  const leadEnemyUnit =
    view.topTeam.find((u) => u.alive && u.hp > 0) || view.topTeam[0];
  const playerEl = ELEMENTS[leadPlayerUnit?.element] || ELEMENTS.LIGHT;
  const enemyEl = ELEMENTS[leadEnemyUnit?.element] || ELEMENTS.DARK;
  const activeStageShowcase = aiShowcase || playedCardShowcase;

  return (
    <div
      className={`cyber-duel-bg relative flex h-[100dvh] w-full flex-col overflow-hidden p-2 text-slate-100 select-none lg:p-3 ${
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

      {/* Collapsible Battle Log Drawer */}
      {isLogOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-xs"
          onClick={() => setIsLogOpen(false)}
        >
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

      {/* Fullscreen Ultimate Cut-In Overlay (2.6s) */}
      {ultimateCutIn && (
        <UltimateCutIn
          key={ultimateCutIn.key}
          character={ultimateCutIn.character}
          actorLabel={ultimateCutIn.actorLabel}
        />
      )}

      {/* Dramatic Chaos Glitch Banner Overlay */}
      {chaosBanner && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            onClick={() => setChaosBanner(null)}
            title="Klik untuk menutup notifikasi Chaos"
            className="chaos-rainbow-border pointer-events-auto relative w-full max-w-xl cursor-pointer rounded-2xl p-[2px] text-center shadow-[0_0_60px_rgba(217,70,239,0.55)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <div className="relative rounded-[14px] bg-slate-950/95 px-6 py-5 backdrop-blur-md">
              <span className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900/90 text-slate-400">
                <X className="h-3.5 w-3.5" />
              </span>
              <p className="pr-6 text-[11px] font-extrabold uppercase tracking-[0.35em] text-fuchsia-300">
                ⚡ ABSURD CHAOS EVENT ({chaosBanner.playedBy === mySide ? 'PEMAIN' : 'ENEMY'}) ⚡
              </p>
              <h2 className="chaos-glitch-text mt-1 text-2xl font-black uppercase tracking-wide text-white sm:text-3xl">
                {chaosBanner.title}
              </h2>
              <p className="mt-2 text-sm font-medium text-cyan-200">
                {chaosBanner.detail}
              </p>
              <p className="mt-2 font-mono text-[9.5px] uppercase tracking-widest text-slate-500">
                Tap untuk tutup
              </p>
            </div>
          </button>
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
                  Rekor akun {playerProfile.username} & progres Event Quest diperbarui!
                </span>
              )}
              {matchRewardShards > 0 && (
                <span className="mt-2 inline-block rounded-md border border-amber-400/50 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold text-amber-300">
                  +{matchRewardShards} Astral Shard ({isPvp ? 'PvP +35% Bonus' : 'VS AI'})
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

      {/* RESPONSIVE ADAPTIVE LAYOUT: <lg Layout Mobile 5-Baris | lg: 3-Kolom Desktop */}
      <main className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-[1440px] flex-col gap-1.5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_minmax(0,1fr)] lg:gap-3">
        {/* MOBILE (<lg) BARIS 1 (TOP HUD): Enemy Info + Ronde/Giliran + Log, Mute, Keluar */}
        <header className="order-1 flex shrink-0 items-center justify-between gap-1.5 rounded-md border border-slate-800/90 bg-[#0d101c]/95 px-2 py-1 backdrop-blur-md lg:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 rounded-xs border border-rose-400/50 bg-rose-500/20 px-1 py-0.5 font-mono text-[7px] font-extrabold uppercase text-rose-300">
              ENEMY
            </span>
            <span className="truncate font-display text-[10px] font-bold text-white">
              {isPvp ? opponentName : 'AI'}
            </span>
            <span className="shrink-0 font-mono text-[8.5px] font-bold text-amber-300">
              {view.oppAp}/{view.oppMaxAp}AP
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <span className="rounded-xs bg-slate-800 px-1 py-0.5 font-mono text-[8.5px] font-bold text-slate-200">
              R{gameState.turn}
            </span>
            <span
              className={`rounded-xs border px-1.5 py-0.5 font-mono text-[7.5px] font-extrabold uppercase ${
                isMyTurn
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-300'
                  : isWaitingForOpponent || gameState.phase === 'AI_ACTION'
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                    : 'border-amber-400/60 bg-amber-500/20 text-amber-300'
              }`}
            >
              {isMyTurn
                ? 'KAMU'
                : isWaitingForOpponent
                  ? 'LAWAN'
                  : gameState.phase === 'AI_ACTION'
                    ? 'AI'
                    : gameState.phase === 'CLASH'
                      ? 'CLASH'
                      : 'END'}
            </span>
            <button
              type="button"
              onClick={() => {
                playCardSelect();
                setIsLogOpen((prev) => !prev);
              }}
              title="Battle Log"
              className="inline-flex touch-manipulation cursor-pointer items-center gap-0.5 rounded border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-fuchsia-200"
            >
              <ScrollText className="h-2.5 w-2.5" />
              <span>{gameState.logs.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Unmute' : 'Mute'}
              className={`inline-flex touch-manipulation cursor-pointer items-center rounded border p-1 ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-300'
                  : 'border-slate-700 bg-slate-800/90 text-cyan-300'
              }`}
            >
              {muted ? <VolumeX className="h-2.5 w-2.5" /> : <Volume2 className="h-2.5 w-2.5" />}
            </button>
            {(onBackToMenu || onBackToDraft) && (
              <button
                type="button"
                onClick={onBackToMenu || onBackToDraft}
                title="Keluar"
                className="inline-flex touch-manipulation cursor-pointer items-center rounded border border-rose-500/40 bg-rose-950/45 p-1 text-rose-200"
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
          {/* Player Info (Desktop: top of left col | Mobile: order-5 strip above Deck) */}
          <div className="order-5 shrink-0 rounded-md border border-sky-500/35 bg-[#09111f]/90 px-2 py-1 backdrop-blur-md lg:order-none lg:rounded-lg lg:px-3 lg:py-2.5">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border font-mono text-[7px] font-black lg:h-7 lg:w-7 lg:text-[9px] ${playerEl.badgeClass}`}
                  title={`Elemen Utama: ${leadPlayerUnit?.element || 'LIGHT'}`}
                >
                  {leadPlayerUnit?.element?.slice(0, 3) || 'AST'}
                </span>
                <div className="flex min-w-0 items-center gap-1.5 lg:block">
                  <div className="flex items-center gap-1">
                    <span className="truncate font-display text-[10px] font-bold text-white lg:text-sm">
                      {playerProfile?.username || 'PLAYER'}
                    </span>
                    <span className="rounded-xs border border-sky-400/50 bg-sky-500/20 px-1 py-0 font-mono text-[7px] font-extrabold uppercase tracking-wider text-sky-300 lg:text-[8.5px]">
                      PLAYER
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-amber-300 lg:mt-0.5 lg:text-xs">
                    <span className="inline-flex items-center gap-0.5 font-bold">
                      <Zap className="h-2.5 w-2.5 text-amber-400 lg:h-3 lg:w-3" />
                      AP: {view.ap}/{view.maxAp}
                    </span>
                    <span className="inline-flex gap-0.5">
                      {Array.from({ length: view.maxAp }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 w-1.5 rounded-full lg:h-2 lg:w-2 ${
                            idx < view.ap
                              ? 'bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.85)]'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              </div>
              {hasHannahDiscountAvailable && (
                <span className="truncate font-mono text-[8px] text-cyan-300 lg:hidden">
                  ★ Buff -1 AP
                </span>
              )}
            </div>
            {hasHannahDiscountAvailable && (
              <p className="mt-1 hidden truncate font-mono text-[8.5px] text-cyan-300 lg:block">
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
              const targetableForBuff =
                !isPlayerBusy && isBuffActive && unit.id !== 'gojo';
              const targetableForSwap =
                !isPlayerBusy &&
                Boolean(pendingSoulSwap && !pendingSoulSwap.allyUid);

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
          {/* Desktop Realtime Stats HUD (hidden on <lg, merged into mobile top bar) */}
          <header className="hidden shrink-0 flex-wrap items-center justify-between gap-1 rounded-lg border border-slate-800/90 bg-[#090d16]/90 px-3 py-1.5 backdrop-blur-md lg:flex">
            <div className="flex items-center gap-2">
              <span className="rounded-xs bg-slate-800 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-slate-200">
                R{gameState.turn}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <Layers className="h-3 w-3 text-cyan-400" />
                {gameState.deck.length}
              </span>
              <span
                className={`rounded-xs border px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider ${
                  isMyTurn
                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-300'
                    : isWaitingForOpponent || gameState.phase === 'AI_ACTION'
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                      : 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                }`}
              >
                {isMyTurn
                  ? 'GILIRAN KAMU'
                  : isWaitingForOpponent
                    ? 'GILIRAN LAWAN'
                    : gameState.phase === 'AI_ACTION'
                      ? 'AI TURN'
                      : gameState.phase === 'CLASH'
                        ? 'CLASH!'
                        : 'SELESAI'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  setIsLogOpen((prev) => !prev);
                }}
                title="Buka Battle Log"
                className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-800/90 px-2 py-1 font-mono text-[10.5px] font-semibold text-fuchsia-200 hover:border-fuchsia-400/60 hover:bg-slate-700"
              >
                <ScrollText className="h-3 w-3" />
                <span>Log</span>
                <span className="rounded-xs bg-fuchsia-500/20 px-1 text-[8px] text-fuchsia-300">
                  {gameState.logs.length}
                </span>
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => setMuted(toggleSoundMuted())}
                title={muted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
                className={`inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[10.5px] font-semibold ${
                  muted
                    ? 'border-rose-500/40 bg-rose-950/50 text-rose-300'
                    : 'border-slate-700 bg-slate-800/90 text-cyan-300 hover:bg-slate-700'
                }`}
              >
                {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={handleRematch}
                title="Reset / Rematch"
                className="inline-flex touch-manipulation cursor-pointer rounded border border-slate-700 bg-slate-800/90 p-1 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
              {(onBackToMenu || onBackToDraft) && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={onBackToMenu || onBackToDraft}
                  title="Keluar / Menyerah"
                  className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded border border-rose-500/40 bg-rose-950/45 px-2 py-1 font-mono text-[10px] font-bold text-rose-200 hover:bg-rose-900/60"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Keluar</span>
                </button>
              )}
            </div>
          </header>

          {isPvp && pvpOpponentLeft && gameState.phase !== 'FINISHED' && (
            <div className="order-3 flex shrink-0 items-center justify-between gap-2 rounded-md border border-rose-500/50 bg-rose-950/65 px-2 py-1 font-mono text-[9.5px] text-rose-200 lg:order-none lg:px-3 lg:text-[11px]">
              <span className="truncate">Lawan ({opponentName}) terputus.</span>
              {onBackToMenu && (
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="shrink-0 cursor-pointer rounded bg-rose-500/35 px-2 py-0.5 font-bold text-white hover:bg-rose-500/55"
                >
                  Menu
                </button>
              )}
            </div>
          )}

          {/* Center Action Stage (order-3 flex-1 min-h-0 on mobile, middle of col-2 on desktop) */}
          <div className="order-3 flex min-h-0 flex-1 flex-col justify-between gap-1.5 rounded-lg border border-slate-800/90 bg-[#090d16]/75 p-1.5 backdrop-blur-md sm:p-2 lg:order-none lg:gap-2 lg:rounded-xl lg:p-3">
            {/* Chaos Drop Zone + Played Card Showcase + Clash Stage */}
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
              className={`relative flex min-h-0 flex-1 touch-manipulation flex-col items-center justify-center rounded-md border-2 border-dashed p-1.5 text-center transition-all sm:p-2 lg:rounded-lg lg:p-3 ${
                isDragOverChaos(isChaosZoneOver, isChaosActive, isPlayerBusy)
              }`}
            >
              {clashLabel ? (
                <div className="flex flex-col items-center gap-1 lg:gap-1.5">
                  <Swords className="h-5 w-5 animate-pulse text-amber-300 lg:h-7 lg:w-7" />
                  <p className="font-display text-xs font-bold text-amber-200 sm:text-sm lg:text-base">
                    {clashLabel}
                  </p>
                </div>
              ) : pendingSoulSwap ? (
                <div className="w-full max-w-sm space-y-1.5 rounded-md border border-fuchsia-400/50 bg-fuchsia-950/45 p-2 lg:p-2.5">
                  <p className="font-display text-[11px] font-bold text-fuchsia-200 lg:text-xs">
                    {!pendingSoulSwap.allyUid
                      ? 'Soul Swap (1/2): Tap 1 Karaktermu'
                      : 'Soul Swap (2/2): Tap 1 Lawan'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickRandomSoulSwap();
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded bg-fuchsia-500/30 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-fuchsia-500/50 lg:text-[11px]"
                    >
                      <Shuffle className="h-3 w-3" /> Acak
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingSoulSwap(null);
                      }}
                      className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 lg:text-[11px]"
                    >
                      <X className="h-3 w-3" /> Batal
                    </button>
                  </div>
                </div>
              ) : pendingUltimateCaster ? (
                <div className="flex w-full max-w-sm flex-col items-center gap-1.5 rounded-md border border-amber-400/60 bg-amber-950/35 p-2">
                  <p className="font-display text-[11px] font-bold text-amber-200 lg:text-xs">
                    Tap 1 Lawan untuk{' '}
                    <span className="text-white">{pendingUltimateCaster.ultimate.name}</span>
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingUltimateCaster(null);
                    }}
                    className="inline-flex touch-manipulation cursor-pointer items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 lg:text-[11px]"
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
                  className="clip-tag-chamfer inline-flex touch-manipulation cursor-pointer items-center gap-1.5 bg-gradient-to-r from-fuchsia-600 via-purple-500 to-cyan-500 px-3.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(217,70,239,0.6)] transition hover:brightness-110 active:scale-95 lg:px-4 lg:text-sm"
                >
                  <Sparkles className="h-4 w-4 animate-spin" />
                  <span className="truncate">Activate Chaos: {activeCard?.name}</span>
                </button>
              ) : activeStageShowcase ? (
                <div
                  className={`w-full max-w-md space-y-0.5 rounded-md border p-1.5 sm:p-2 lg:space-y-1 lg:p-3 ${
                    aiShowcase
                      ? 'border-rose-500/45 bg-rose-950/50'
                      : 'border-sky-500/45 bg-sky-950/45'
                  }`}
                >
                  <p
                    className={`font-mono text-[8.5px] font-extrabold uppercase tracking-[0.18em] lg:text-[10px] ${
                      aiShowcase ? 'text-rose-300' : 'text-sky-300'
                    }`}
                  >
                    {aiShowcase
                      ? `${isPvp ? opponentName : 'Enemy'} MEMAINKAN ${aiShowcase.kind}`
                      : `${playedCardShowcase.actor} MEMAINKAN ${playedCardShowcase.kind}`}
                  </p>
                  <p className="font-display text-xs font-bold text-white lg:text-base">
                    {activeStageShowcase.title}
                  </p>
                  <p className="line-clamp-2 text-[10px] text-slate-300 lg:text-xs">
                    {activeStageShowcase.desc}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-0.5 lg:gap-1">
                  <Sparkles className="h-4 w-4 text-fuchsia-400/75 lg:h-6 lg:w-6" />
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-fuchsia-200 lg:text-xs lg:tracking-[0.22em]">
                    Chaos Drop Zone
                  </p>
                  <p className="font-mono text-[9.5px] text-slate-400 lg:text-[10px]">
                    {selectedCardId
                      ? isBuffActive
                        ? 'Tap karaktermu untuk Buff!'
                        : isDebuffActive
                          ? 'Tap karakter lawan untuk Debuff!'
                          : 'Tap zona ini untuk mengaktifkan Chaos!'
                      : 'Drag atau tap kartu di Deck bawah, lalu tap target.'}
                  </p>
                </div>
              )}
            </div>

            {/* Tombol Besar [EXECUTE CLASH / END TURN] */}
            <button
              type="button"
              disabled={isPlayerBusy}
              onMouseEnter={() => {
                if (!isPlayerBusy) playMenuHover();
              }}
              onClick={handleExecuteTurnAndClash}
              className={`clip-tag-chamfer flex w-full shrink-0 touch-manipulation items-center justify-center gap-1.5 px-3 py-1.5 font-display text-[11px] font-extrabold uppercase tracking-wider transition-transform sm:py-2 lg:gap-2 lg:px-4 lg:py-3 lg:text-sm ${
                isPlayerBusy
                  ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                  : 'cursor-pointer bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.45)] hover:brightness-110 active:scale-[0.99]'
              }`}
            >
              <Swords className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
              {isAwaitingHost ? (
                <span>Awaiting Host...</span>
              ) : isWaitingForOpponent ? (
                <span>Menunggu Lawan...</span>
              ) : (
                <span>Execute Clash / End Turn</span>
              )}
            </button>
          </div>

          {/* Bagian Bawah: DECK / Hand (order-6 full-width 5 cards on mobile, bottom of col-2 on desktop) */}
          <div
            aria-label="Player Hand Fan"
            className="order-6 relative shrink-0 rounded-lg border border-slate-800/85 bg-[#080c15]/90 p-1 lg:order-none lg:p-2"
          >
            <div className="mb-1 flex items-center justify-between gap-1 px-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-slate-400 lg:text-[10px]">
              <span>DECK ({view.hand.length})</span>
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-normal text-slate-400">
                  {isWaitingForOpponent
                    ? `Menunggu ${opponentName}...`
                    : selectedCardId
                      ? isBuffActive
                        ? 'Tap karaktermu'
                        : isDebuffActive
                          ? 'Tap musuh'
                          : 'Tap Chaos Zone'
                      : 'Tap / Drag kartu'}
                </span>
                {selectedCardId && (
                  <button
                    type="button"
                    onClick={() => setSelectedCardId(null)}
                    className="shrink-0 cursor-pointer text-amber-300 hover:underline"
                  >
                    Batal
                  </button>
                )}
              </div>
            </div>

            <div className="relative">
              {isWaitingForOpponent && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-md bg-slate-950/70 backdrop-blur-[1px]">
                  <span className="clip-tag-chamfer inline-flex items-center gap-1.5 border border-rose-400/60 bg-rose-950/90 px-3 py-1 font-mono text-[9.5px] font-bold uppercase tracking-widest text-rose-200 lg:text-xs">
                    <Lock className="h-3 w-3" />
                    MENUNGGU LAWAN...
                  </span>
                </div>
              )}

              {view.hand.length === 0 ? (
                <div className="flex min-h-[84px] items-center justify-center rounded-md border border-dashed border-slate-800 text-[10px] text-slate-500 sm:min-h-[96px] lg:min-h-[146px] xl:min-h-[160px]">
                  Tidak ada kartu tersisa pada giliran ini.
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-1 sm:gap-1.5 lg:gap-2">
                  {view.hand.map((card) => {
                    const effCost = getEffectiveApCost(gameState, view.mySide, card);
                    const canAfford = view.ap >= effCost;
                    const isSelected = selectedCardId === card.instanceId;

                    return (
                      <TacticalHandCard
                        key={card.instanceId}
                        card={card}
                        effectiveApCost={effCost}
                        canAfford={canAfford}
                        isSelected={isSelected}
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
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. KOLOM KANAN (DESKTOP lg+) / BARIS 2 ENEMY SQUAD (MOBILE <lg) */}
        <section
          aria-label="Enemy Side"
          className="contents lg:flex lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-2"
        >
          {/* Desktop Enemy Info (hidden on <lg, merged into mobile top bar) */}
          <div className="hidden shrink-0 rounded-lg border border-rose-500/35 bg-[#170b14]/90 px-3 py-2.5 backdrop-blur-md lg:block">
            <div className="flex flex-row-reverse items-center justify-between gap-1.5">
              <div className="flex min-w-0 flex-row-reverse items-center gap-1.5 text-right">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border font-mono text-[9px] font-black ${enemyEl.badgeClass}`}
                  title={`Elemen Utama: ${leadEnemyUnit?.element || 'DARK'}`}
                >
                  {leadEnemyUnit?.element?.slice(0, 3) || 'FOE'}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-row-reverse items-center gap-1">
                    <span className="truncate font-display text-sm font-bold text-white">
                      {isPvp ? opponentName : 'AI COMMANDER'}
                    </span>
                    <span className="rounded-xs border border-rose-400/50 bg-rose-500/20 px-1 py-0 font-mono text-[8.5px] font-extrabold uppercase tracking-wider text-rose-300">
                      ENEMY
                    </span>
                  </div>
                  <div className="flex flex-row-reverse items-center gap-1.5 font-mono text-xs text-rose-200">
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-300">
                      AP: {view.oppAp}/{view.oppMaxAp}
                      <Zap className="h-3 w-3 text-amber-400" />
                    </span>
                    <span className="text-slate-400">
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
              const targetableForDebuff = !isPlayerBusy && isDebuffActive;
              const targetableForUlt = !isPlayerBusy && Boolean(pendingUltimateCaster);
              const targetableForSwap =
                !isPlayerBusy && Boolean(pendingSoulSwap?.allyUid);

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
