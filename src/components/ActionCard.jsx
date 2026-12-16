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
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[4px] border bg-[#1A1C21] p-1.5 text-left transition-colors sm:p-2 ${
        isChaos
          ? 'border-[#C8A97E]/65'
          : card.category === 'BUFF'
            ? 'border-[#6BA384]/55'
            : 'border-[#C76D6D]/55'
      } ${
        isSelected || isPreview || isFloatingGhost
          ? 'bg-[#23262E] ring-1 ring-[#C8A97E]/75 shadow-2xl shadow-black/80'
          : 'shadow-lg shadow-black/60'
      }`}
    >
      {isChaos && (
        <div
          className={`holo-foil-sheen pointer-events-none absolute -inset-4 z-0 transition-opacity duration-300 ${
            isSelected || isPreview ? 'opacity-50' : 'opacity-15'
          }`}
        />
      )}

      {/* Top Row: Category + AP Cost */}
      <div className="relative z-10 flex items-center justify-between gap-0.5">
        <span
          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-1 py-0 font-mono text-[7px] font-bold uppercase tracking-wider sm:text-[8.5px] ${cat.badgeClass}`}
        >
          <Icon className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">
            {card.category === 'CHAOS' ? 'CHAOS' : cat.name}
          </span>
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-[2px] px-1 py-0 font-mono text-[9px] font-bold tabular-nums sm:px-1.5 sm:text-[10.5px] ${
            isDiscounted
              ? 'border border-[#6BA384]/50 bg-[#6BA384]/15 text-[#6BA384]'
              : canAfford
                ? 'border border-[#5B8FB9]/50 bg-[#5B8FB9]/15 text-[#5B8FB9]'
                : 'border border-[#C76D6D]/45 bg-[#121316] text-[#C76D6D]'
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
        } ${isChaos ? 'text-[#C8A97E]' : 'text-[#ECEEF2]'}`}
      >
        {card.name}
      </h4>

      {/* Description */}
      <p
        className={`relative z-10 text-[8px] leading-tight text-[#9499A6] sm:text-[9.5px] sm:leading-snug ${
          isPreview ? 'line-clamp-none overflow-y-auto' : 'line-clamp-3'
        }`}
      >
        {card.desc}
      </p>

      {/* Footer Target Scope */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/[0.08] pt-0.5 font-mono text-[6.5px] uppercase tracking-[0.12em] text-[#9499A6] sm:text-[8px]">
        <span className="truncate">
          {card.category === 'BUFF'
            ? 'Ally'
            : card.category === 'DEBUFF'
              ? 'Enemy'
              : card.effectKey === 'swap_hp_percent'
                ? 'Chaos Swap'
                : 'Drop: Table'}
        </span>
        {isSelected && <span className="font-bold text-[#C8A97E]">HOLD</span>}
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

      {isPreview && (
        <div className="pointer-events-none absolute -top-2 left-1/2 z-50 hidden w-56 -translate-x-1/2 -translate-y-full rounded-[4px] border border-white/[0.12] bg-[#23262E] p-3 text-left shadow-2xl sm:block">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold text-[#ECEEF2]">
              {card.name}
            </span>
            <span className="font-mono text-[10px] font-bold tabular-nums text-[#5B8FB9]">
              {effectiveApCost} AP
            </span>
          </div>
          <p className="mt-1 text-[10.5px] leading-relaxed text-[#9499A6]">
            {card.desc}
          </p>
        </div>
      )}
    </div>
  );
}
