import { Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { CARD_CATEGORIES } from '../data/cards.js';
import { playCardHover } from '../utils/soundFx.js';

export default function ActionCard({
  card,
  effectiveApCost,
  canAfford,
  isSelected,
  index,
  total,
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

  // Hitung rotasi kipas & lengkungan vertikal halus (lebih rapat di mobile)
  const mid = (total - 1) / 2;
  const offsetFromMid = index - mid;
  const rotateDeg = offsetFromMid * 3.5;
  const translateY = Math.abs(offsetFromMid) * Math.abs(offsetFromMid) * 2.5;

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
      style={
        isSelected
          ? undefined
          : {
              transform: `translateY(${translateY}px) rotate(${rotateDeg}deg)`,
              zIndex: 10 + index,
            }
      }
      className={`group relative w-28 shrink-0 touch-manipulation select-none rounded-lg p-[1.5px] transition-all duration-200 sm:w-36 md:w-40 ${
        isChaos
          ? 'chaos-rainbow-border shadow-lg shadow-fuchsia-500/25'
          : card.category === 'BUFF'
            ? 'bg-gradient-to-br from-sky-400/70 via-blue-500/40 to-amber-400/70'
            : 'bg-gradient-to-br from-rose-500/75 via-red-600/40 to-purple-500/75'
      } ${
        disabled || !canAfford
          ? 'cursor-not-allowed opacity-45 grayscale-[40%]'
          : 'cursor-pointer md:cursor-grab md:active:cursor-grabbing hover:-translate-y-3 hover:scale-105 hover:z-30'
      } ${
        isSelected
          ? 'z-30 -translate-y-4 scale-110 ring-2 ring-amber-300 shadow-2xl shadow-amber-400/35 md:z-40'
          : ''
      }`}
    >
      <div className="flex h-36 flex-col justify-between rounded-[6px] bg-slate-950/95 p-2 ring-1 ring-inset ring-white/5 sm:h-48 sm:p-2.5 md:h-60 md:p-3">
        {/* Top Row: Category & AP Cost */}
        <div className="flex items-center justify-between gap-1">
          <span
            className={`inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider sm:gap-1 sm:px-1.5 sm:text-[10px] ${cat.badgeClass}`}
          >
            <Icon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            {card.category === 'CHAOS' ? 'CHAOS' : cat.name}
          </span>
          <span
            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold sm:rounded-md sm:px-2 sm:text-xs ${
              isDiscounted
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                : canAfford
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'bg-rose-950/80 text-rose-400 ring-1 ring-rose-500/40'
            }`}
          >
            <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            {effectiveApCost}
            <span className="hidden sm:inline">&nbsp;AP</span>
          </span>
        </div>

        {/* Title */}
        <div className="my-0.5 sm:my-1">
          <h4
            className={`text-[10px] font-bold leading-tight sm:text-xs md:text-sm md:leading-snug ${
              isChaos ? 'chaos-glitch-text text-fuchsia-100' : 'text-white'
            }`}
          >
            {card.name}
          </h4>
        </div>

        {/* Description */}
        <p className="line-clamp-3 text-[9px] leading-snug text-slate-300 sm:line-clamp-4 sm:text-[11px] sm:leading-relaxed">
          {card.desc}
        </p>

        {/* Footer Hint */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-1 text-[8px] font-mono uppercase tracking-wider text-slate-400 sm:pt-1.5 sm:text-[9px]">
          <span className="truncate">
            {card.category === 'BUFF'
              ? 'Tap: Sekutu'
              : card.category === 'DEBUFF'
                ? 'Tap: Lawan'
                : card.effectKey === 'swap_hp_percent'
                  ? 'Tap: Chaos'
                  : 'Tap: Meja'}
          </span>
          {isSelected && <span className="font-bold text-amber-300">SELECTED</span>}
        </div>
      </div>
    </div>
  );
}
