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
import { ELEMENTS } from '../data/characters.js';
import { getEffectiveAtk, hasDebuff } from '../engine/cardDuelEngine.js';
import { playCardHover, playMenuHover } from '../utils/soundFx.js';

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

const PORTRAIT_THEMES = {
  'riku-mugen': {
    bg: 'from-rose-950 via-slate-950 to-purple-950',
    glow: '#fb7185',
    hair: '#1e1b4b',
    accent: '#f43f5e',
    visor: false,
  },
  hannah: {
    bg: 'from-cyan-950 via-slate-950 to-indigo-950',
    glow: '#22d3ee',
    hair: '#0f172a',
    accent: '#38bdf8',
    visor: true,
  },
  rihan: {
    bg: 'from-purple-950 via-slate-950 to-slate-900',
    glow: '#c084fc',
    hair: '#312e81',
    accent: '#a855f7',
    visor: false,
  },
  arthur: {
    bg: 'from-amber-950 via-slate-950 to-slate-900',
    glow: '#fbbf24',
    hair: '#78350f',
    accent: '#f59e0b',
    visor: false,
  },
  laura: {
    bg: 'from-amber-900/70 via-slate-950 to-sky-950',
    glow: '#fde047',
    hair: '#fef08a',
    accent: '#fbbf24',
    visor: false,
  },
  kaito: {
    bg: 'from-rose-950/90 via-slate-950 to-amber-950/70',
    glow: '#f59e0b',
    hair: '#18181b',
    accent: '#ef4444',
    visor: false,
  },
  reina: {
    bg: 'from-sky-950 via-slate-950 to-cyan-950',
    glow: '#38bdf8',
    hair: '#0c4a6e',
    accent: '#22d3ee',
    visor: true,
  },
  damian: {
    bg: 'from-red-950 via-slate-950 to-zinc-950',
    glow: '#f43f5e',
    hair: '#3f3f46',
    accent: '#e11d48',
    visor: false,
  },
  gojo: {
    bg: 'from-purple-950 via-slate-950 to-fuchsia-950',
    glow: '#38bdf8',
    hair: '#f8fafc',
    accent: '#d946ef',
    visor: true,
    blindfold: true,
  },
  sukuna: {
    bg: 'from-fuchsia-950 via-rose-950/90 to-slate-950',
    glow: '#fb7185',
    hair: '#fda4af',
    accent: '#e879f9',
    visor: false,
    marks: true,
  },
  mahoraga: {
    bg: 'from-purple-950 via-slate-950 to-amber-950/60',
    glow: '#e879f9',
    hair: '#e2e8f0',
    accent: '#facc15',
    visor: false,
    wheel: true,
  },
};

function AnimePortrait({ unit }) {
  const theme = PORTRAIT_THEMES[unit.id] || PORTRAIT_THEMES['riku-mugen'];

  return (
    <div
      className={`relative h-10 w-full overflow-hidden rounded-md border border-white/10 bg-gradient-to-br sm:h-12 md:min-h-[84px] md:flex-1 ${theme.bg}`}
    >
      {/* Cyber-occult magic circle / reticle */}
      <svg
        viewBox="0 0 180 90"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${unit.uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={theme.glow} stopOpacity="0.38" />
            <stop offset="100%" stopColor={theme.glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="180" height="90" fill={`url(#glow-${unit.uid})`} />

        {/* Occult ring or Mahoraga Dharma Wheel */}
        <circle
          cx="90"
          cy="45"
          r="34"
          fill="none"
          stroke={theme.wheel ? '#facc15' : theme.glow}
          strokeOpacity={theme.wheel ? '0.65' : '0.28'}
          strokeWidth={theme.wheel ? '2' : '1'}
          strokeDasharray={theme.wheel ? '6 4' : '4 3'}
        />
        {theme.wheel && (
          <circle
            cx="90"
            cy="24"
            r="14"
            fill="none"
            stroke="#facc15"
            strokeOpacity="0.85"
            strokeWidth="1.6"
          />
        )}
        <polygon
          points="90,10 122,64 58,64"
          fill="none"
          stroke={theme.accent}
          strokeOpacity="0.24"
          strokeWidth="1"
        />

        {/* Anime silhouette shoulders & head */}
        <path
          d="M52,90 C54,68 70,62 90,62 C110,62 126,68 128,90 Z"
          fill="#0b1020"
          stroke={theme.glow}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* High collar */}
        <path
          d="M68,72 L76,58 L90,65 L104,58 L112,72"
          fill="none"
          stroke={theme.accent}
          strokeOpacity="0.7"
          strokeWidth="1.5"
        />
        {/* Head & spiky/sleek anime hair */}
        <path
          d="M72,38 C72,22 108,22 108,38 C108,52 99,59 90,59 C81,59 72,52 72,38 Z"
          fill="#111827"
          stroke={theme.glow}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <path
          d="M67,40 L73,19 L84,26 L92,15 L101,25 L110,18 L114,41 L106,30 L96,33 L88,28 L77,34 Z"
          fill={theme.hair}
          stroke={theme.glow}
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />

        {/* Glowing eyes, blindfold, or tactical visor */}
        {theme.blindfold ? (
          <rect
            x="73"
            y="34"
            width="34"
            height="10"
            rx="2"
            fill="#020617"
            stroke={theme.glow}
            strokeOpacity="0.75"
            strokeWidth="0.9"
          />
        ) : theme.visor ? (
          <path
            d="M76,38 L104,38 L101,44 L79,44 Z"
            fill={theme.glow}
            fillOpacity="0.85"
          />
        ) : (
          <>
            <polygon points="78,39 85,41 79,43" fill={theme.glow} />
            <polygon points="102,39 95,41 101,43" fill={theme.glow} />
          </>
        )}
        {theme.marks && (
          <>
            <path d="M74,47 L80,50 M106,47 L100,50" stroke="#fb7185" strokeWidth="1.4" />
            <path d="M85,31 L95,31" stroke="#fb7185" strokeWidth="1.4" />
          </>
        )}
      </svg>

      {/* Corner telemetry */}
      <div className="pointer-events-none absolute inset-x-1 top-0.5 flex items-center justify-between text-[7.5px] font-mono text-slate-300/80 md:inset-x-1.5 md:top-1 md:text-[9px]">
        <span className="hidden sm:inline">SLT-0{unit.slot + 1}</span>
        <span>SPD {unit.speed}</span>
      </div>

      {!unit.alive && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-[1px]">
          <span className="rounded border border-rose-500/50 bg-rose-950/90 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-rose-300">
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
  const targetBorderClass = (() => {
    if (!unit.alive) return 'border-slate-800/70 opacity-55 grayscale';
    if (isSelected) return 'border-amber-300 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/20';
    if (isDragOver && isTargetable) {
      if (targetTone === 'buff') return 'border-sky-300 ring-2 ring-sky-400 scale-[1.03] shadow-lg shadow-sky-500/30';
      if (targetTone === 'debuff') return 'border-rose-400 ring-2 ring-rose-500 scale-[1.03] shadow-lg shadow-rose-500/30';
      return 'border-fuchsia-300 ring-2 ring-fuchsia-400 scale-[1.03]';
    }
    if (isTargetable) {
      if (targetTone === 'buff') return 'border-sky-400/80 ring-2 ring-sky-400/40 cursor-pointer hover:scale-[1.02]';
      if (targetTone === 'debuff' || targetTone === 'ult')
        return 'border-rose-400/80 ring-2 ring-rose-500/45 cursor-pointer hover:scale-[1.02]';
      return 'border-fuchsia-400/80 ring-2 ring-fuchsia-500/45 cursor-pointer hover:scale-[1.02]';
    }
    if (isAnotherDimension) {
      return 'border-fuchsia-500/65 shadow-[0_0_20px_rgba(217,70,239,0.22)] hover:border-fuchsia-400';
    }
    return isPlayerSide
      ? 'border-slate-700/80 hover:border-slate-600'
      : 'border-slate-800/90 hover:border-slate-700';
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
      onMouseEnter={() => {
        if (unit.alive) playCardHover();
      }}
      onClick={() => isTargetable && unit.alive && onCardClick?.(unit)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      title={`${unit.name} — Pasif: ${unit.passiveDesc} | Ult (${unit.ultimate.name}): ${unit.ultimate.desc}`}
      className={`relative mx-auto flex w-full max-w-[205px] touch-manipulation flex-col gap-1 rounded-md border bg-slate-900/95 p-1.5 shadow-lg ring-1 ring-inset ring-white/5 backdrop-blur-sm transition-all duration-200 md:aspect-[5/7.2] md:gap-1.5 md:rounded-lg md:p-2.5 ${targetBorderClass} ${lungeClass} ${hitClass}`}
    >
      {/* Floating Damage / Heal / Status Popups */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-30">
        {floatingPopups.map((popup) => (
          <div
            key={popup.id}
            className={`animate-float-up absolute left-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-extrabold shadow-lg ${
              popup.tone === 'heal'
                ? 'bg-emerald-500/90 text-slate-950'
                : popup.tone === 'shield'
                  ? 'bg-sky-400/90 text-slate-950'
                  : popup.tone === 'chaos'
                    ? 'bg-fuchsia-500/95 text-white'
                    : popup.tone === 'buff'
                      ? 'bg-amber-400/95 text-slate-950'
                      : 'bg-rose-600/95 text-white'
            }`}
          >
            {popup.text}
          </div>
        ))}
      </div>

      {/* Another Dimension Glitch Badge */}
      {isAnotherDimension && (
        <div className="-mt-0.5 flex items-center justify-center rounded border border-fuchsia-400/60 bg-gradient-to-r from-purple-950/90 via-fuchsia-900/65 to-purple-950/90 px-1 py-0 md:px-1.5 md:py-0.5">
          <span className="chaos-glitch-text truncate text-[7px] font-black uppercase tracking-wider text-fuchsia-200 md:text-[8.5px] md:tracking-[0.2em]">
            <span className="md:hidden">✦ ANOMALY</span>
            <span className="hidden md:inline">✦ ANOTHER DIMENSION</span>
          </span>
        </div>
      )}

      {/* Header: Name + Element Badge */}
      <div className="flex items-start justify-between gap-1 md:gap-1.5">
        <div className="min-w-0">
          <div className="truncate text-[9.5px] font-bold leading-tight text-white sm:text-[10px] md:text-xs">
            {unit.name}
          </div>
          <div className="hidden truncate text-[10px] text-slate-400 md:block">
            {unit.title}
          </div>
        </div>
        <span
          className={`shrink-0 rounded border px-1 py-0 text-[8px] font-extrabold tracking-wider md:px-1.5 md:py-0.5 md:text-[10px] ${el.badgeClass}`}
        >
          {unit.element}
        </span>
      </div>

      {/* Anime Portrait */}
      <AnimePortrait unit={unit} />

      {/* HP & Shield Bars */}
      <div className="space-y-0.5 md:space-y-1">
        <div className="flex items-center justify-between gap-1 text-[8px] font-mono md:text-[10px]">
          <span className="truncate text-slate-300">
            <span className="hidden sm:inline">HP </span>
            <strong className="text-emerald-300">{unit.hp}</strong>
            <span className="hidden text-slate-500 md:inline">/{unit.maxHp}</span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5 font-semibold text-amber-300 md:gap-1">
            <span>{effectiveAtk}</span>
            <span className="hidden sm:inline">ATK</span>
            {unit.rikuChaosStacks > 0 && (
              <span className="hidden text-[9px] text-fuchsia-300 md:inline">
                (+{unit.rikuChaosStacks * 20}%)
              </span>
            )}
            {unit.id === 'sukuna' && unit.arenaFallenStacks > 0 && (
              <span className="hidden text-[9px] text-fuchsia-300 md:inline">
                (+{unit.arenaFallenStacks * 15}%)
              </span>
            )}
          </span>
        </div>

        {/* HP Track */}
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-800 md:h-2">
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
          <div className="flex items-center justify-between text-[8px] font-mono text-sky-300 md:text-[10px]">
            <span className="inline-flex items-center gap-0.5 md:gap-1">
              <Shield className="h-2.5 w-2.5 md:h-3 md:w-3" />
              <span className="hidden sm:inline">Shield</span>
            </span>
            <span className="font-bold">+{unit.shield}</span>
          </div>
        )}

        {/* Ultimate Gauge */}
        <div className="space-y-0.5 pt-0.5">
          <div className="flex items-center justify-between text-[7.5px] font-mono text-slate-400 md:text-[9px]">
            <span className="inline-flex items-center gap-0.5 md:gap-1">
              <Sparkles className="h-2 w-2 text-amber-400 md:h-2.5 md:w-2.5" /> ULT
            </span>
            <span className={unit.ultimateGauge >= 100 ? 'font-bold text-amber-300' : ''}>
              {unit.ultimateGauge}%
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-800 md:h-1.5">
            <div
              className={`h-full transition-all duration-300 ${
                unit.ultimateGauge >= 100
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500'
                  : 'bg-gradient-to-r from-fuchsia-600 to-amber-400'
              }`}
              style={{ width: `${unit.ultimateGauge}%` }}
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
              className="inline-flex items-center gap-0.5 rounded border border-fuchsia-400/60 bg-purple-950/70 px-1 py-0 text-[7.5px] font-bold text-fuchsia-200 md:py-0.5 md:text-[8.5px]"
            >
              {elCode}
            </span>
          ))}
          {unit.adaptedDebuffs?.map((debKey) => (
            <span
              key={`adapt-deb-${debKey}`}
              className="inline-flex items-center gap-0.5 rounded border border-amber-400/50 bg-amber-950/60 px-1 py-0 text-[7.5px] font-bold text-amber-200 md:py-0.5 md:text-[8.5px]"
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
                className={`inline-flex items-center gap-0.5 rounded border px-1 py-0 text-[7.5px] font-semibold md:py-0.5 md:text-[9px] ${meta.cls}`}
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
                className={`inline-flex items-center gap-0.5 rounded border px-1 py-0 text-[7.5px] font-semibold md:py-0.5 md:text-[9px] ${meta.cls}`}
              >
                <Icon className="h-2 w-2 md:h-2.5 md:w-2.5" />
                <span className="hidden sm:inline">{meta.label}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Glowing Gold ULTIMATE! Button on Player Side */}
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
          className={`mt-auto w-full touch-manipulation truncate rounded-md px-1 py-0.5 text-[8px] font-extrabold uppercase tracking-wider transition-all sm:text-[9px] md:rounded-lg md:py-1 md:text-[11px] ${
            ultReady
              ? 'cursor-pointer border border-amber-200 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)] hover:brightness-110 active:scale-95'
              : isSealed
                ? 'cursor-not-allowed border border-purple-700/50 bg-purple-950/40 text-purple-300/70'
                : 'cursor-not-allowed border border-slate-800 bg-slate-950/60 text-slate-500'
          }`}
        >
          {isSealed ? 'SEALED' : ultReady ? '⚡ ULT!' : unit.ultimate.name}
        </button>
      )}
    </div>
  );
}
