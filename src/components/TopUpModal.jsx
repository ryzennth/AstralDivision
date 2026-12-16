import { Gem, Sparkles, X, CheckCircle2, Zap } from 'lucide-react';
import { TOPUP_PACKAGES } from '../engine/gachaEngine.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';

export default function TopUpModal({
  isOpen,
  astralPrisms = 0,
  feedbackMessage = '',
  onPurchasePackage,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-[4px] border border-white/[0.08] bg-[#23262E] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#C8A97E]/40 bg-[#C8A97E]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
              <Zap className="h-3 w-3" /> Dummy Top-Up · Instan
            </span>
            <h2 className="mt-1.5 font-display text-xl font-bold text-[#ECEEF2] sm:text-2xl">
              Astral Prism Store
            </h2>
            <p className="mt-0.5 text-xs text-[#9499A6]">
              160 Prism = 1 Paid Ticket (6.6% S-Rank rate).
            </p>
          </div>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onClose();
            }}
            className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-1.5 text-[#9499A6] hover:text-[#ECEEF2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-4 py-2.5">
          <span className="font-mono text-xs text-[#9499A6]">Saldo Astral Prism</span>
          <span className="inline-flex items-center gap-1.5 font-display text-lg font-bold tabular-nums text-[#C8A97E]">
            <Gem className="h-4 w-4" />
            {astralPrisms.toLocaleString()}
          </span>
        </div>

        {feedbackMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-[4px] border border-[#6BA384]/45 bg-[#6BA384]/10 px-3 py-2 font-mono text-xs text-[#6BA384]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {TOPUP_PACKAGES.map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardDrop();
                onPurchasePackage?.(pkg.id);
              }}
              className="group flex cursor-pointer flex-col justify-between gap-2 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-3.5 text-left transition hover:border-[#5B8FB9]/65 hover:bg-[#121316]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5B8FB9]">
                    {pkg.tag}
                  </span>
                  <h3 className="mt-0.5 font-display text-sm font-bold text-[#ECEEF2]">
                    {pkg.name}
                  </h3>
                </div>
                <Sparkles className="h-4 w-4 shrink-0 text-[#C8A97E]" />
              </div>
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2">
                <span className="inline-flex items-center gap-1 font-display text-base font-bold tabular-nums text-[#C8A97E]">
                  <Gem className="h-3.5 w-3.5" /> +{pkg.prisms.toLocaleString()}
                </span>
                <span className="rounded-[4px] bg-[#5B8FB9] px-2.5 py-1 font-mono text-[10px] font-bold text-[#121316] group-hover:bg-[#6d9ec5]">
                  {pkg.priceLabel}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
