import { Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { CARD_CATEGORIES, getCardDescription } from '../data/cards.js';
import { playSfx } from '../lib/sfx.js';
import { useInfoMode } from '../utils/infoMode.js';

function GeometricAstralEffectGlyph({ effectKey, className = 'h-3 w-3' }) {
  if (effectKey === 'astral_overclock') {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
        <polygon points="8,1 14,8 8,15 2,8" stroke="currentColor" strokeWidth="1.4" />
        <polygon points="8,4.2 10.6,8 8,11.8 5.4,8" fill="currentColor" />
      </svg>
    );
  }
  if (effectKey === 'ouroboros_ward') {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" />
        <polygon points="8,3.2 12.2,8 8,12.8 3.8,8" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    );
  }
  if (effectKey === 'sunder_protocol') {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
        <polygon points="8,1.5 14,5 11.5,14 4.5,14 2,5" stroke="currentColor" strokeWidth="1.35" />
        <line x1="3" y1="13" x2="13" y2="3" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </svg>
  );
}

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
  const [infoMode] = useInfoMode();
  const cat = CARD_CATEGORIES[card.category];
  const isChaos = card.category === 'CHAOS';
  const isEffect = card.category === 'EFFECT';
  const isDiscounted = effectiveApCost < card.apCost;

  const Icon =
    card.category === 'BUFF'
      ? Shield
      : card.category === 'DEBUFF'
        ? Skull
        : Sparkles;

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-1.5 text-left transition-colors sm:p-2 ${
        isEffect ? 'rounded-[2px] bg-[#161920]' : 'rounded-[4px] bg-[#1A1C21]'
      } border ${
        isChaos
          ? 'border-[#C8A97E]/65'
          : isEffect
            ? 'border-[#5B8FB9]/65'
            : card.category === 'BUFF'
              ? 'border-[#6BA384]/55'
              : 'border-[#C76D6D]/55'
      } ${
        isSelected || isPreview || isFloatingGhost
          ? 'bg-[#23262E] ring-1 ring-[#C8A97E]/75 shadow-2xl shadow-black/80'
          : 'shadow-lg shadow-black/60'
      }`}
    >
      {isEffect && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#0184FF]" />
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="pointer-events-none absolute -bottom-3 -right-3 h-14 w-14 text-[#5B8FB9]/[0.09]"
            aria-hidden="true"
          >
            <polygon points="32,4 60,32 32,60 4,32" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="32" cy="32" r="14" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </>
      )}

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
          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-1 py-0 text-[7px] font-semibold uppercase tracking-wider sm:text-[8.5px] ${cat.badgeClass}`}
        >
          {isEffect ? (
            <GeometricAstralEffectGlyph effectKey={card.effectKey} className="h-2.5 w-2.5 shrink-0" />
          ) : (
            <Icon className="h-2.5 w-2.5 shrink-0" />
          )}
          <span className="truncate">
            {card.category === 'CHAOS' ? 'CHAOS' : isEffect ? 'EFFECT' : cat.name}
          </span>
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-[2px] px-1 py-0 text-[9px] font-bold tabular-nums sm:px-1.5 sm:text-[10.5px] ${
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
        className={`relative z-10 mt-0.5 font-display text-[10px] font-bold leading-tight sm:text-[11.5px] lg:text-[12px] ${
          isPreview ? '' : 'line-clamp-2'
        } ${isChaos ? 'text-[#C8A97E]' : isEffect ? 'text-[#DCE9F7]' : 'text-[#ECEEF2]'}`}
      >
        {card.name}
      </h4>

      {/* Description */}
      <p
        className={`relative z-10 text-[8.5px] leading-tight text-[#9499A6] sm:text-[9.5px] sm:leading-snug lg:text-[10px] ${
          isPreview ? 'line-clamp-none' : 'line-clamp-3'
        }`}
      >
        {getCardDescription(card, infoMode)}
      </p>

      {/* Footer Target Scope */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/[0.08] pt-0.5 text-[7px] font-medium tracking-wide text-[#9499A6] sm:text-[8.5px]">
        <span className="truncate">
          {card.category === 'BUFF'
            ? 'Ally'
            : card.category === 'DEBUFF'
              ? 'Enemy'
              : isEffect
                ? card.targetType === 'single_enemy'
                  ? 'Enemy · Debuff'
                  : card.targetType === 'all_allies'
                    ? 'Team Command'
                    : 'Auto Command'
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
        if (isInteractive) playSfx('card_hover');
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
      className={`relative h-[116px] w-[88px] shrink-0 select-none transition-all duration-200 ease-out sm:h-[136px] sm:w-[106px] lg:h-[166px] lg:w-[130px] xl:h-[174px] xl:w-[136px] [@media(max-height:500px)]:h-[92px] [@media(max-height:500px)]:w-[76px] ${
        index > 0 ? '-ml-3.5 sm:-ml-3 lg:-ml-2.5 [@media(max-height:500px)]:-ml-2.5' : ''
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
            <span className="text-[10.5px] font-bold tabular-nums text-[#5B8FB9]">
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
