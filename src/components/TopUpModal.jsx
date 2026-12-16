import { Gem, Sparkles, X, CheckCircle2, Zap } from 'lucide-react';
import { TOPUP_PACKAGES } from '../engine/gachaEngine.js';
import { playSfx } from '../lib/sfx.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';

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
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-[4px] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 pb-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent-gold)]">
              <Zap className="h-3.5 w-3.5" /> Dummy Top-Up · Instan
            </span>
            <h2 className="mt-1 font-display text-[22px] font-bold text-[var(--text-primary)] sm:text-[26px]">
              Astral Prism Store
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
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
            className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-[4px] bg-[var(--bg-canvas)] px-4 py-3">
          <span className="text-[13px] text-[var(--text-secondary)]">Saldo Astral Prism</span>
          <span className="inline-flex items-center gap-1.5 font-display text-[18px] font-bold tabular-nums text-[var(--accent-gold)]">
            <Gem className="h-4 w-4" />
            {astralPrisms.toLocaleString()}
          </span>
        </div>

        {feedbackMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-[4px] bg-[var(--accent-sage)]/12 px-3 py-2 text-[13px] text-[var(--accent-sage)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {TOPUP_PACKAGES.map((pkg, idx) => (
            <button
              key={pkg.id}
              type="button"
              style={{ '--stagger-i': idx }}
              onMouseEnter={playMenuHover}
              onClick={() => {
                playSfx('purchase');
                onPurchasePackage?.(pkg.id);
              }}
              className="animate-stagger-item group flex cursor-pointer flex-col justify-between gap-2 rounded-[4px] bg-[var(--bg-canvas)] p-4 text-left transition hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[12px] font-medium text-[var(--accent-astral)]">
                    {pkg.tag}
                  </span>
                  <h3 className="mt-0.5 font-display text-[16px] font-bold text-[var(--text-primary)]">
                    {pkg.name}
                  </h3>
                </div>
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1 font-display text-[16px] font-bold tabular-nums text-[var(--accent-gold)]">
                  <Gem className="h-3.5 w-3.5" /> +{pkg.prisms.toLocaleString()}
                </span>
                <span className="rounded-[4px] bg-[var(--cta-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--cta-text)]">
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
