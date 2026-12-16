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
        className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#182030] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F59E0B]">
              <Zap className="h-3 w-3" /> Dummy Top-Up · Instan
            </span>
            <h2 className="mt-1.5 font-display text-xl font-bold text-white sm:text-2xl">
              Astral Prism Store
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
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
            className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#111622] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#111622] px-4 py-2.5">
          <span className="font-mono text-xs text-slate-300">Saldo Astral Prism</span>
          <span className="inline-flex items-center gap-1.5 font-display text-lg font-extrabold tabular-nums text-[#F59E0B]">
            <Gem className="h-4 w-4" />
            {astralPrisms.toLocaleString()}
          </span>
        </div>

        {feedbackMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 font-mono text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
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
              className="group flex cursor-pointer flex-col justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#111622] p-3.5 text-left transition hover:border-[#0184FF]/60 hover:bg-[#090C12]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#60B0FF]">
                    {pkg.tag}
                  </span>
                  <h3 className="mt-0.5 font-display text-sm font-bold text-white">
                    {pkg.name}
                  </h3>
                </div>
                <Sparkles className="h-4 w-4 shrink-0 text-[#F59E0B]" />
              </div>
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2">
                <span className="inline-flex items-center gap-1 font-display text-base font-extrabold tabular-nums text-[#F59E0B]">
                  <Gem className="h-3.5 w-3.5" /> +{pkg.prisms.toLocaleString()}
                </span>
                <span className="rounded-lg bg-[#0184FF] px-2.5 py-1 font-mono text-[10px] font-bold text-white group-hover:bg-[#1a92ff]">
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
