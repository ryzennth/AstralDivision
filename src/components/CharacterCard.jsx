import { useState } from 'react';
import {
  Shield,
  Sparkles,
  Flame,
  Skull,
  Lock,
  Crosshair,
  Zap,
  RefreshCw,
  Swords,
  ArrowDownWideNarrow,
} from 'lucide-react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { getEffectiveAtk, hasDebuff } from '../engine/cardDuelEngine.js';
import { playCardHover, playMenuHover } from '../utils/soundFx.js';
import FloatingCombatText from './FloatingCombatText.jsx';

const STATUS_META = {
  overclock: {
    label: '+60% ATK',
    icon: Flame,
    cls: 'border-[#C8A97E]/50 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
  double_strike: {
    label: '2x Clash',
    icon: Swords,
    cls: 'border-[#5B8FB9]/50 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  },
  mirror_ward: {
    label: 'Mirror',
    icon: RefreshCw,
    cls: 'border-[#5B8FB9]/50 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  },
  mugen_binding: {
    label: 'Bound',
    icon: Lock,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  spatial_lockdown: {
    label: 'Sealed',
    icon: Lock,
    cls: 'border-[#C8A97E]/50 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
  armor_fracture: {
    label: '+40% Dmg',
    icon: Shield,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  def_down: {
    label: '-35% DEF',
    icon: ArrowDownWideNarrow,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  spirit_sickness: {
    label: 'Poison',
    icon: Skull,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  parasite_tether: {
    label: 'Tether',
    icon: Zap,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  taunt_beacon: {
    label: 'Taunt',
    icon: Crosshair,
    cls: 'border-[#C76D6D]/55 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  atk_down: {
    label: '-30% ATK',
    icon: ArrowDownWideNarrow,
    cls: 'border-[#C76D6D]/50 bg-[#C76D6D]/15 text-[#C76D6D]',
  },
  debuff_immunity: {
    label: 'Kebal Debuff',
    icon: Shield,
    cls: 'border-[#C8A97E]/55 bg-[#C8A97E]/15 text-[#C8A97E]',
  },
};

function CharacterPortrait({ unit, elementMeta }) {
  const portraitSrc = unit.portrait || getCharacterById(unit.id)?.portrait;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316]">
      {portraitSrc && (
        <img
          src={portraitSrc}
          alt={unit.name}
          className="h-full w-full object-cover object-top"
        />
      )}

      <div className="pointer-events-none absolute inset-x-1 top-1 flex items-center justify-between gap-1 md:inset-x-1.5">
        <span className="rounded-[2px] bg-[#121316]/85 px-1 py-0.5 text-[7px] font-medium tabular-nums text-[#ECEEF2] md:text-[8.5px]">
          <span className="hidden sm:inline">SLT-0{unit.slot + 1} · </span>
          SPD {unit.speed}
        </span>
        <span
          className={`shrink-0 rounded-[2px] border px-1 py-0 text-[7.5px] font-bold tracking-wide md:px-1.5 md:py-0.5 md:text-[9px] ${elementMeta.badgeClass}`}
        >
          {unit.element}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-white/[0.08] bg-[#121316]/85 px-1.5 py-1 md:px-2">
        <div className="truncate font-display text-[9.5px] font-bold leading-tight text-[#ECEEF2] sm:text-[11px] md:text-xs">
          {unit.name}
        </div>
        <div className="hidden truncate text-[8.5px] text-[#9499A6] md:block">
          {unit.title}
        </div>
      </div>

      {!unit.alive && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#121316]/85">
          <span className="rounded-[2px] border border-[#C76D6D]/55 bg-[#1A1C21] px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#C76D6D] md:px-2.5 md:text-[11px]">
            DEFEATED
          </span>
        </div>
      )}
    </div>
  );
}

export default function CharacterCard({
  unit,
  isPlayerSide,
  isTargetable = false,
  targetTone = 'buff',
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
  const el = ELEMENTS[unit.element];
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

  const isAnotherDimension =
    unit.origin === 'Outer Rift' || unit.origin === 'Another Dimension';
  const isUltFull = unit.alive && unit.ultimateGauge >= 100 && !isSealed;

  const frameBorderClass = (() => {
    if (!unit.alive) return 'border-white/[0.05] bg-[#121316] opacity-50 grayscale';
    if (isSelected) return 'border-[#C8A97E] bg-[#23262E]';
    if (isDragOver && isTargetable) {
      if (targetTone === 'buff') return 'border-[#6BA384] bg-[#23262E] scale-[1.02]';
      if (targetTone === 'debuff') return 'border-[#C76D6D] bg-[#23262E] scale-[1.02]';
      return 'border-[#C8A97E] bg-[#23262E] scale-[1.02]';
    }
    if (isTargetable) {
      if (targetTone === 'buff') return 'border-[#6BA384]/80 bg-[#23262E] cursor-pointer';
      if (targetTone === 'debuff' || targetTone === 'ult')
        return 'border-[#C76D6D]/80 bg-[#23262E] cursor-pointer';
      return 'border-[#C8A97E]/80 bg-[#23262E] cursor-pointer';
    }
    if (isUltFull) return 'border-[#C8A97E]/75 bg-[#23262E]';
    if (isAnotherDimension) return 'border-[#C8A97E]/35 bg-[#1A1C21]';
    return 'border-white/[0.08] bg-[#1A1C21]';
  })();

  const lungeClass = isLunging
    ? isPlayerSide
      ? 'animate-lunge-up z-20'
      : 'animate-lunge-down z-20'
    : '';

  const hitClass = isHit ? 'animate-hit-flash' : '';

  const handleDragOver = (e) => {
    if (!isTargetable || !unit.alive) return;
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!isTargetable || !unit.alive) return;
    const cardInstanceId = e.dataTransfer.getData('text/plain');
    if (cardInstanceId && onDropCard) {
      onDropCard(cardInstanceId, unit);
    }
  };

  return (
    <div
      className={`relative mx-auto w-full max-w-[205px] ${lungeClass} ${hitClass}`}
    >
      <FloatingCombatText popups={floatingPopups} />

      <div
        onMouseEnter={() => {
          if (unit.alive) playCardHover();
        }}
        onClick={() => isTargetable && unit.alive && onCardClick?.(unit)}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        title={`${unit.name} — Pasif: ${unit.passiveDesc} | Ult (${unit.ultimate.name}): ${unit.ultimate.desc}`}
        className={`relative z-10 w-full touch-manipulation rounded-[4px] border p-1.5 transition-transform duration-200 md:p-2 ${frameBorderClass}`}
      >
        <div className="relative flex h-full w-full flex-col gap-1 md:gap-1.5">
          {isHit && (
            <div className="animate-hit-flash-overlay pointer-events-none absolute inset-0 z-30 bg-[#C76D6D]/35" />
          )}

          {isAnotherDimension && (
            <div className="flex items-center justify-between border border-[#C8A97E]/35 bg-[#121316] px-1.5 py-0.5">
              <span className="truncate text-[7.5px] font-semibold uppercase tracking-wide text-[#C8A97E] md:text-[8.5px]">
                OUTER RIFT
              </span>
            </div>
          )}

          <CharacterPortrait unit={unit} elementMeta={el} />

          <div className="space-y-0.5 md:space-y-1">
            <div className="flex items-center justify-between gap-1 font-display text-[8.5px] tabular-nums md:text-[10.5px]">
              <span className="truncate text-[#9499A6]">
                <span className="hidden text-[9px] sm:inline">HP </span>
                <strong className="text-[#6BA384]">{unit.hp}</strong>
                <span className="hidden text-[#9499A6]/60 md:inline">/{unit.maxHp}</span>
              </span>
              <span className="flex shrink-0 items-center gap-0.5 font-semibold text-[#C8A97E] md:gap-1">
                <span>{effectiveAtk}</span>
                <span className="hidden text-[9px] sm:inline">ATK</span>
              </span>
            </div>

            <div className="relative h-1.5 w-full overflow-hidden rounded-[2px] bg-[#121316] md:h-2">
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

            {unit.shield > 0 && (
              <div className="flex items-center justify-between text-[8px] font-medium tabular-nums text-[#5B8FB9] md:text-[9.5px]">
                <span className="inline-flex items-center gap-0.5 md:gap-1">
                  <Shield className="h-2.5 w-2.5 md:h-3 md:w-3" />
                  <span className="hidden sm:inline">SHD</span>
                </span>
                <span className="font-bold">+{unit.shield}</span>
              </div>
            )}

            <div className="space-y-0.5 pt-0.5">
              <div className="flex items-center justify-between text-[7.5px] font-medium tabular-nums text-[#9499A6] md:text-[9px]">
                <span className="inline-flex items-center gap-0.5 md:gap-1">
                  <Sparkles className="h-2 w-2 text-[#C8A97E] md:h-2.5 md:w-2.5" /> ULT
                </span>
                <span className={unit.ultimateGauge >= 100 ? 'font-bold text-[#C8A97E]' : ''}>
                  {unit.ultimateGauge}%
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-[2px] bg-[#121316] md:h-1.5">
                <div
                  className="h-full bg-[#C8A97E] transition-all duration-300"
                  style={{ width: `${unit.ultimateGauge}%` }}
                />
              </div>
            </div>
          </div>

          {(() => {
            const uniqueAdaptedElements = Array.from(new Set(unit.adaptedElements || []));
            const uniqueAdaptedDebuffs = Array.from(new Set(unit.adaptedDebuffs || []));
            if (
              unit.buffs.length === 0 &&
              unit.debuffs.length === 0 &&
              uniqueAdaptedElements.length === 0 &&
              uniqueAdaptedDebuffs.length === 0 &&
              !unit.lastStandActive
            ) {
              return null;
            }
            return (
              <div className="flex flex-wrap gap-0.5 pt-0.5 md:gap-1">
                {unit.lastStandActive && (
                  <span
                    title={`Last Stand Inheritance (+${unit.lastStandAtkBonus || 0} ATK)`}
                    className="inline-flex items-center rounded-[2px] border border-[#C8A97E]/60 bg-[#C8A97E]/15 px-1 py-0 text-[7.5px] font-bold text-[#C8A97E] md:py-0.5 md:text-[8.5px]"
                  >
                    LS
                  </span>
                )}
                {uniqueAdaptedElements.map((elCode) => (
                  <span
                    key={`adapt-el-${elCode}`}
                    className="inline-flex items-center rounded-[2px] border border-[#5B8FB9]/45 bg-[#121316] px-1 py-0 text-[7.5px] font-bold text-[#5B8FB9] md:py-0.5 md:text-[8.5px]"
                  >
                    {elCode}
                  </span>
                ))}
                {uniqueAdaptedDebuffs.length > 0 && (
                  <span
                    title={`Immune Debuff: ${uniqueAdaptedDebuffs.join(', ')}`}
                    className="inline-flex items-center rounded-[2px] border border-[#C8A97E]/45 bg-[#121316] px-1 py-0 text-[7.5px] font-bold tabular-nums text-[#C8A97E] md:py-0.5 md:text-[8.5px]"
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
                    className={`inline-flex items-center gap-0.5 rounded-[2px] border px-1 py-0 text-[7.5px] font-semibold md:py-0.5 md:text-[8.5px] ${meta.cls}`}
                  >
                    <Icon className="h-2 w-2 md:h-2.5 md:w-2.5" />
                    <span className="hidden sm:inline">{meta.label}</span>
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
                    className={`inline-flex items-center gap-0.5 rounded-[2px] border px-1 py-0 text-[7.5px] font-semibold md:py-0.5 md:text-[8.5px] ${meta.cls}`}
                  >
                    <Icon className="h-2 w-2 md:h-2.5 md:w-2.5" />
                    <span className="hidden sm:inline">{meta.label}</span>
                  </span>
                );
              })}
              </div>
            );
          })()}

          {isPlayerSide && unit.alive && (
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
              className={`mt-auto w-full touch-manipulation truncate rounded-[4px] px-1 py-0.5 font-display text-[8px] font-bold uppercase tracking-wider transition sm:text-[9px] md:py-1 md:text-[11px] ${
                ultReady
                  ? 'cursor-pointer bg-[#C8A97E] text-[#121316] hover:opacity-90 active:scale-95'
                  : isSealed
                    ? 'cursor-not-allowed border border-[#C76D6D]/45 bg-[#121316] text-[#C76D6D]'
                    : 'cursor-not-allowed border border-white/[0.08] bg-[#121316] text-[#9499A6]/60'
              }`}
            >
              {isSealed ? 'SEALED' : ultReady ? '⚡ ULT READY' : unit.ultimate.name}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
