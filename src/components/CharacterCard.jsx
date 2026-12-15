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

function CharacterPortrait({ unit, elementMeta }) {
  const portraitSrc = unit.portrait || getCharacterById(unit.id)?.portrait;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xs border border-white/10 bg-slate-950">
      {portraitSrc && (
        <img
          src={portraitSrc}
          alt={unit.name}
          className="h-full w-full object-cover object-top"
        />
      )}

      {/* Dark Vignette Overlay for Name & Telemetry Contrast */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

      {/* Top Corner Telemetry + Element Badge */}
      <div className="pointer-events-none absolute inset-x-1 top-1 flex items-center justify-between gap-1 md:inset-x-1.5">
        <span className="rounded-xs bg-black/65 px-1 py-0.5 font-mono text-[7px] text-slate-200 backdrop-blur-xs md:text-[8.5px]">
          <span className="hidden sm:inline">SLT-0{unit.slot + 1} · </span>
          SPD {unit.speed}
        </span>
        <span
          className={`shrink-0 rounded-xs border px-1 py-0 font-mono text-[7.5px] font-extrabold tracking-wider backdrop-blur-xs md:px-1.5 md:py-0.5 md:text-[9px] ${elementMeta.badgeClass}`}
        >
          {unit.element}
        </span>
      </div>

      {/* Bottom Name & Title over Dark Vignette */}
      <div className="pointer-events-none absolute inset-x-1.5 bottom-1 md:inset-x-2 md:bottom-1.5">
        <div className="truncate font-display text-[9.5px] font-bold leading-tight text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] sm:text-[11px] md:text-xs">
          {unit.name}
        </div>
        <div className="hidden truncate font-mono text-[8.5px] text-slate-300/90 md:block">
          {unit.title}
        </div>
      </div>

      {!unit.alive && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-[1px]">
          <span className="rounded-xs border border-rose-500/60 bg-rose-950/95 px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest text-rose-300 md:px-2.5 md:text-[11px]">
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

  const isAnotherDimension = unit.origin === 'Another Dimension';
  const isUltFull = unit.alive && unit.ultimateGauge >= 100 && !isSealed;
  const ambientHex = unit.ambientColor?.hex || '#a855f7';
  const ambientSecondary = unit.ambientColor?.secondaryHex || ambientHex;

  const frameGradientClass = (() => {
    if (!unit.alive) return 'bg-slate-800/70 opacity-50 grayscale';
    if (isSelected) return 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500';
    if (isDragOver && isTargetable) {
      if (targetTone === 'buff') return 'bg-gradient-to-br from-sky-300 via-cyan-400 to-amber-300 scale-[1.03]';
      if (targetTone === 'debuff') return 'bg-gradient-to-br from-rose-400 via-red-500 to-fuchsia-400 scale-[1.03]';
      return 'bg-gradient-to-br from-fuchsia-300 via-purple-400 to-cyan-300 scale-[1.03]';
    }
    if (isTargetable) {
      if (targetTone === 'buff') return 'bg-gradient-to-br from-sky-400 via-blue-500/80 to-amber-400/75 cursor-pointer hover:scale-[1.02]';
      if (targetTone === 'debuff' || targetTone === 'ult')
        return 'bg-gradient-to-br from-rose-400 via-red-500/80 to-fuchsia-500/75 cursor-pointer hover:scale-[1.02]';
      return 'bg-gradient-to-br from-fuchsia-400 via-purple-500 to-cyan-400 cursor-pointer hover:scale-[1.02]';
    }
    if (isAnotherDimension) {
      return 'bg-gradient-to-br from-fuchsia-500/90 via-purple-600/75 to-fuchsia-400/90';
    }
    return isPlayerSide
      ? 'bg-gradient-to-br from-sky-500/55 via-slate-700/80 to-slate-600/75 hover:from-sky-400/80'
      : 'bg-gradient-to-br from-rose-500/50 via-slate-700/80 to-slate-800/90 hover:from-rose-400/75';
  })();

  const innerSurfaceClass = isAnotherDimension
    ? 'bg-gradient-to-b from-[#19092b] via-[#0e091b] to-[#080913]'
    : 'bg-gradient-to-b from-[#0d1220] via-[#090d17] to-[#060810]';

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
      {/* Floating Combat Text (outside clip-path so never clipped) */}
      <FloatingCombatText popups={floatingPopups} />

      {/* Ultimate 100% Pulsing Ambient Aura */}
      {isUltFull && (
        <div
          className="animate-ult-pulse pointer-events-none absolute -inset-1 z-0 blur-md"
          style={{
            background: `radial-gradient(circle at center, ${ambientHex}aa 0%, ${ambientSecondary}55 55%, transparent 78%)`,
          }}
        />
      )}

      {/* Outer Chamfered Multi-Layer Frame */}
      <div
        onMouseEnter={() => {
          if (unit.alive) playCardHover();
        }}
        onClick={() => isTargetable && unit.alive && onCardClick?.(unit)}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        title={`${unit.name} — Pasif: ${unit.passiveDesc} | Ult (${unit.ultimate.name}): ${unit.ultimate.desc}`}
        className={`clip-card-chamfer relative z-10 w-full touch-manipulation p-[1.5px] transition-transform duration-200 ${frameGradientClass}`}
        style={
          isUltFull
            ? {
                background: `linear-gradient(135deg, ${ambientHex}, ${ambientSecondary}, ${ambientHex})`,
              }
            : undefined
        }
      >
        <div
          className={`clip-card-chamfer-inner relative flex h-full w-full flex-col gap-1 p-1.5 backdrop-blur-sm md:gap-1.5 md:p-2.5 ${innerSurfaceClass}`}
        >
          {/* Inner subtle cyber-occult frame hairline */}
          <div className="pointer-events-none absolute inset-[3px] border border-white/[0.06]" />

          {/* Hit Flash Overlay (pure opacity 60fps) */}
          {isHit && (
            <div className="animate-hit-flash-overlay pointer-events-none absolute inset-0 z-30 bg-gradient-to-b from-white/75 via-rose-500/55 to-transparent" />
          )}

          {/* Another Dimension // OUTER RIFT Telemetry */}
          {isAnotherDimension && (
            <div className="-mt-0.5 flex items-center justify-between border border-fuchsia-400/55 bg-gradient-to-r from-purple-950/90 via-fuchsia-900/55 to-purple-950/90 px-1 py-0 md:px-1.5 md:py-0.5">
              <span className="chaos-glitch-text truncate font-mono text-[6.5px] font-bold uppercase tracking-wider text-fuchsia-200 md:text-[8px] md:tracking-[0.14em]">
                <span className="md:hidden">// OUTER RIFT</span>
                <span className="hidden md:inline">// OUTER RIFT • ANOMALY</span>
              </span>
            </div>
          )}

          {/* 1:1 Portrait Artwork with Dark Vignette */}
          <CharacterPortrait unit={unit} elementMeta={el} />

          {/* HP & Shield Bars */}
          <div className="space-y-0.5 md:space-y-1">
            <div className="flex items-center justify-between gap-1 font-display text-[8.5px] md:text-[10.5px]">
              <span className="truncate text-slate-300">
                <span className="hidden font-mono text-[9px] sm:inline">HP </span>
                <strong className="text-emerald-300">{unit.hp}</strong>
                <span className="hidden text-slate-500 md:inline">/{unit.maxHp}</span>
              </span>
              <span className="flex shrink-0 items-center gap-0.5 font-semibold text-amber-300 md:gap-1">
                <span>{effectiveAtk}</span>
                <span className="hidden font-mono text-[9px] sm:inline">ATK</span>
                {unit.rikuChaosStacks > 0 && (
                  <span className="hidden font-mono text-[8.5px] text-fuchsia-300 md:inline">
                    (+{unit.rikuChaosStacks * 20}%)
                  </span>
                )}
                {unit.id === 'sukuna' && unit.arenaFallenStacks > 0 && (
                  <span className="hidden font-mono text-[8.5px] text-fuchsia-300 md:inline">
                    (+{unit.arenaFallenStacks * 15}%)
                  </span>
                )}
              </span>
            </div>

            {/* HP Track */}
            <div className="relative h-1.5 w-full overflow-hidden rounded-xs bg-slate-950 ring-1 ring-slate-800 md:h-2">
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

            {/* Shield Readout */}
            {unit.shield > 0 && (
              <div className="flex items-center justify-between font-mono text-[8px] text-sky-300 md:text-[9.5px]">
                <span className="inline-flex items-center gap-0.5 md:gap-1">
                  <Shield className="h-2.5 w-2.5 md:h-3 md:w-3" />
                  <span className="hidden sm:inline">SHD</span>
                </span>
                <span className="font-bold">+{unit.shield}</span>
              </div>
            )}

            {/* Ultimate Gauge */}
            <div className="space-y-0.5 pt-0.5">
              <div className="flex items-center justify-between font-mono text-[7.5px] text-slate-400 md:text-[9px]">
                <span className="inline-flex items-center gap-0.5 md:gap-1">
                  <Sparkles className="h-2 w-2 text-amber-400 md:h-2.5 md:w-2.5" /> ULT
                </span>
                <span className={unit.ultimateGauge >= 100 ? 'font-bold text-amber-300' : ''}>
                  {unit.ultimateGauge}%
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-xs bg-slate-950 ring-1 ring-slate-800 md:h-1.5">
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

          {/* Active Buff / Debuff & Adaptation Pills */}
          {(unit.buffs.length > 0 ||
            unit.debuffs.length > 0 ||
            (unit.adaptedElements?.length ?? 0) > 0 ||
            (unit.adaptedDebuffs?.length ?? 0) > 0) && (
            <div className="flex flex-wrap gap-0.5 pt-0.5 md:gap-1">
              {unit.adaptedElements?.map((elCode) => (
                <span
                  key={`adapt-el-${elCode}`}
                  className="inline-flex items-center gap-0.5 border border-fuchsia-400/60 bg-purple-950/70 px-1 py-0 font-mono text-[7.5px] font-bold text-fuchsia-200 md:py-0.5 md:text-[8.5px]"
                >
                  {elCode}
                </span>
              ))}
              {unit.adaptedDebuffs?.map((debKey) => (
                <span
                  key={`adapt-deb-${debKey}`}
                  className="inline-flex items-center gap-0.5 border border-amber-400/50 bg-amber-950/60 px-1 py-0 font-mono text-[7.5px] font-bold text-amber-200 md:py-0.5 md:text-[8.5px]"
                >
                  Imm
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
                    className={`inline-flex items-center gap-0.5 border px-1 py-0 font-mono text-[7.5px] font-semibold md:py-0.5 md:text-[8.5px] ${meta.cls}`}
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
                  cls: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
                };
                const Icon = meta.icon;
                return (
                  <span
                    key={d.id}
                    title={meta.label}
                    className={`inline-flex items-center gap-0.5 border px-1 py-0 font-mono text-[7.5px] font-semibold md:py-0.5 md:text-[8.5px] ${meta.cls}`}
                  >
                    <Icon className="h-2 w-2 md:h-2.5 md:w-2.5" />
                    <span className="hidden sm:inline">{meta.label}</span>
                  </span>
                );
              })}
            </div>
          )}

          {/* Glowing ULTIMATE! Button on Player Side */}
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
              style={
                ultReady
                  ? {
                      background: `linear-gradient(90deg, ${ambientHex}, #fde047, ${ambientSecondary})`,
                    }
                  : undefined
              }
              className={`clip-tag-chamfer mt-auto w-full touch-manipulation truncate px-1 py-0.5 font-display text-[8px] font-bold uppercase tracking-wider transition-transform sm:text-[9px] md:py-1 md:text-[11px] ${
                ultReady
                  ? 'cursor-pointer text-slate-950 shadow-lg hover:brightness-110 active:scale-95'
                  : isSealed
                    ? 'cursor-not-allowed border border-purple-700/50 bg-purple-950/40 text-purple-300/70'
                    : 'cursor-not-allowed border border-slate-800/80 bg-slate-950/70 text-slate-500'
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
