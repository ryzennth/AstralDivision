import { Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { CARD_CATEGORIES } from '../data/cards.js';
import { playCardHover } from '../utils/soundFx.js';

/**
 * Kartu taktis di tangan pemain dengan dukungan Fanned Hand Layout,
 * Hover/Touch Preview (rotate 0, -translate-y-8, scale-110, z-50), dan Pointer Drag.
 */
export function FannedCardBody({
  card,
  effectiveApCost,
  canAfford,
  isSelected = false,
  isPreview = false,
  isFloatingGhost = false,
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
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border bg-[#111827] p-1.5 text-left transition-colors sm:p-2 ${
        isChaos
          ? 'border-amber-400/70'
          : card.category === 'BUFF'
            ? 'border-cyan-400/45'
            : 'border-rose-400/45'
      } ${
        isSelected || isPreview || isFloatingGhost
          ? 'ring-1 ring-amber-400/75 shadow-2xl shadow-black/80'
          : 'shadow-lg shadow-black/60'
      }`}
    >
      {isChaos && (
        <div
          className={`holo-foil-sheen pointer-events-none absolute -inset-4 z-0 transition-opacity duration-300 ${
            isSelected || isPreview ? 'opacity-80' : 'opacity-25'
          }`}
        />
      )}

      {/* Top Row: Category + AP Cost */}
      <div className="relative z-10 flex items-center justify-between gap-0.5">
        <span
          className={`inline-flex items-center gap-0.5 rounded border px-1 py-0 font-mono text-[7px] font-bold uppercase sm:text-[8.5px] ${cat.badgeClass}`}
        >
          <Icon className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">
            {card.category === 'CHAOS' ? 'CHAOS' : cat.name}
          </span>
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0 font-display text-[9px] font-bold sm:px-1.5 sm:text-[10.5px] ${
            isDiscounted
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
              : canAfford
                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                : 'bg-rose-950/80 text-rose-400 ring-1 ring-rose-500/40'
          }`}
        >
          <Zap className="h-2.5 w-2.5" />
          {effectiveApCost}
        </span>
      </div>

      {/* Title */}
      <h4
        className={`relative z-10 mt-0.5 font-display text-[9.5px] font-bold leading-tight sm:text-[11px] ${
          isPreview ? '' : 'line-clamp-2'
        } ${isChaos ? 'text-amber-200' : 'text-white'}`}
      >
        {card.name}
      </h4>

      {/* Description */}
      <p
        className={`relative z-10 text-[8px] leading-tight text-slate-300 sm:text-[9.5px] sm:leading-snug ${
          isPreview ? 'line-clamp-none overflow-y-auto' : 'line-clamp-3'
        }`}
      >
        {card.desc}
      </p>

      {/* Footer Target Scope */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-0.5 font-mono text-[6.5px] uppercase tracking-wider text-slate-400 sm:text-[8px]">
        <span className="truncate">
          {card.category === 'BUFF'
            ? 'TARGET: ALLY'
            : card.category === 'DEBUFF'
              ? 'TARGET: ENEMY'
              : card.effectKey === 'swap_hp_percent'
                ? 'CHAOS SWAP'
                : 'DROP: TABLE'}
        </span>
        {isSelected && <span className="font-bold text-amber-300">HOLD</span>}
      </div>
    </div>
  );
}

export default function ActionCard({
  card,
  effectiveApCost,
  canAfford,
  isSelected = false,
  isHovered = false,
  isBeingDragged = false,
  index = 0,
  total = 1,
  disabled = false,
  onPointerDownCard,
  onHoverStart,
  onHoverEnd,
}) {
  const isInteractive = !disabled && canAfford;
  const isPreview = (isHovered || isSelected) && !isBeingDragged;

  // Hitung sudut rotasi dan lengkungan kipas (kartu paling kanan di z-index teratas)
  const mid = (total - 1) / 2;
  const offsetFromMid = index - mid;
  const rotateDeg = offsetFromMid * 4.5;
  const arcTranslateY = Math.abs(offsetFromMid) * Math.abs(offsetFromMid) * 3;

  return (
    <div
      onMouseEnter={() => {
        if (isInteractive) playCardHover();
        onHoverStart?.(card);
      }}
      onMouseLeave={() => {
        onHoverEnd?.(card);
      }}
      onPointerDown={(e) => {
        onPointerDownCard?.(e, card);
      }}
      style={{
        transform: isPreview
          ? 'translate3d(0, -32px, 0) rotate(0deg) scale(1.1)'
          : `translate3d(0, ${arcTranslateY}px, 0) rotate(${rotateDeg}deg)`,
        zIndex: isPreview ? 50 : 10 + index,
        transformOrigin: 'bottom center',
      }}
      className={`relative h-[112px] w-[80px] shrink-0 select-none transition-all duration-200 ease-out sm:h-[144px] sm:w-[106px] lg:h-[164px] lg:w-[122px] ${
        index > 0 ? '-ml-4 sm:-ml-5 lg:-ml-3' : ''
      } ${
        isInteractive
          ? 'touch-none cursor-grab active:cursor-grabbing'
          : 'touch-manipulation cursor-not-allowed opacity-45 grayscale-[40%]'
      } ${isBeingDragged ? 'opacity-20 scale-95' : ''}`}
    >
      <FannedCardBody
        card={card}
        effectiveApCost={effectiveApCost}
        canAfford={canAfford}
        isSelected={isSelected}
        isPreview={isPreview}
      />

      {/* Detail Tooltip Floating saat Hover / Sentuh */}
      {isPreview && (
        <div className="pointer-events-none absolute -top-2 left-1/2 z-50 hidden w-52 -translate-x-1/2 -translate-y-full rounded-lg border border-cyan-400/45 bg-[#0A0E17]/95 p-2.5 text-left shadow-xl sm:block">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold text-white">
              {card.name}
            </span>
            <span className="font-mono text-[10px] font-bold text-amber-300">
              {effectiveApCost} AP
            </span>
          </div>
          <p className="mt-1 text-[10.5px] leading-relaxed text-slate-300">
            {card.desc}
          </p>
        </div>
      )}
    </div>
  );
}
