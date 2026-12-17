import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gem,
  Loader2,
  Sparkles,
  Ticket,
  X,
  Zap,
} from 'lucide-react';
import {
  PRISM_TOPUP_PACKAGES,
  SHARD_TOPUP_PACKAGES,
  TICKET_COST_PRISMS,
  TICKET_COST_SHARDS,
  TICKET_TOPUP_BUNDLES,
} from '../engine/gachaEngine.js';
import { playSfx } from '../lib/sfx.js';
import { playMenuHover } from '../utils/soundFx.js';

const STORE_TABS = [
  { id: 'prism', label: 'Astral Prism' },
  { id: 'shard', label: 'Astral Shard' },
  { id: 'ticket', label: 'Tickets' },
];

export default function TopUpModal({
  isOpen,
  initialTab = 'prism',
  astralPrisms = 0,
  astralShards = 0,
  f2pTickets = 0,
  paidTickets = 0,
  isProcessing = false,
  feedbackMessage = '',
  onPurchasePackage,
  onPurchaseShardPackage,
  onExchangeTicket,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'prism');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(['prism', 'shard', 'ticket'].includes(initialTab) ? initialTab : 'prism');
      setLocalError('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handlePrismBuy = async (pkgId) => {
    if (isProcessing) return;
    setLocalError('');
    playSfx('purchase');
    const res = await onPurchasePackage?.(pkgId);
    if (res && !res.ok && res.error) setLocalError(res.error);
  };

  const handleShardBuy = async (pkgId) => {
    if (isProcessing) return;
    setLocalError('');
    playSfx('purchase');
    const res = await onPurchaseShardPackage?.(pkgId);
    if (res && !res.ok && res.error) setLocalError(res.error);
  };

  const handleTicketBuy = async (ticketType, qty) => {
    if (isProcessing) return;
    setLocalError('');
    const res = await onExchangeTicket?.(ticketType, qty);
    if (res && !res.ok) {
      setLocalError(res.error || 'Penukaran tiket gagal.');
      return;
    }
    playSfx('purchase');
  };

  return (
    <div
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--accent-gold)]">
              <Zap className="h-3.5 w-3.5" /> Resource & Top-Up Store · Instan
            </span>
            <h2 className="mt-0.5 font-display text-[22px] font-bold text-[var(--text-primary)] sm:text-[24px]">
              Astral Supply Exchange
            </h2>
          </div>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playSfx('tab_switch');
              onClose();
            }}
            className="cursor-pointer rounded-[2px] bg-[var(--bg-canvas)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Balance Strip + Resource Category Tabs */}
        <div className="shrink-0 space-y-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 px-5 py-3 sm:px-6">
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="rounded-[2px] bg-[var(--bg-surface)] px-3 py-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Shard</span>
              <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold text-[var(--text-primary)]">
                <Coins className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                {astralShards.toLocaleString()}
              </span>
            </div>
            <div className="rounded-[2px] bg-[var(--bg-surface)] px-3 py-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Prism</span>
              <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold text-[var(--accent-gold)]">
                <Gem className="h-3.5 w-3.5" />
                {astralPrisms.toLocaleString()}
              </span>
            </div>
            <div className="rounded-[2px] bg-[var(--bg-surface)] px-3 py-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Tickets</span>
              <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold text-[var(--text-primary)]">
                <Ticket className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                {f2pTickets} <span className="opacity-40">/</span>{' '}
                <span className="text-[var(--accent-gold)]">{paidTickets}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-[2px] bg-[var(--bg-surface)] p-1">
            {STORE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    setLocalError('');
                    setActiveTab(tab.id);
                  }}
                  className={`cursor-pointer rounded-[2px] py-1.5 font-display text-[13px] font-semibold transition active:scale-[0.97] ${
                    active
                      ? 'bg-[#0184FF] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Packages Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {(localError || feedbackMessage || isProcessing) && (
            <div className="mb-3 space-y-2">
              {isProcessing && (
                <div className="flex items-center gap-2 rounded-[2px] bg-[var(--accent-astral)]/12 px-3 py-2 text-[13px] font-medium text-[var(--accent-astral)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  <span>Menyinkronkan transaksi ke server...</span>
                </div>
              )}
              {localError && (
                <div className="rounded-[2px] bg-[var(--accent-coral)]/12 px-3 py-2 text-[13px] text-[var(--accent-coral)]">
                  {localError}
                </div>
              )}
              {!localError && feedbackMessage && (
                <div className="flex items-center gap-2 rounded-[2px] bg-[var(--accent-sage)]/12 px-3 py-2 text-[13px] text-[var(--accent-sage)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{feedbackMessage}</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'prism' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {PRISM_TOPUP_PACKAGES.map((pkg, idx) => (
                <button
                  key={pkg.id}
                  type="button"
                  disabled={isProcessing}
                  style={{ '--stagger-i': idx }}
                  onMouseEnter={playMenuHover}
                  onClick={() => handlePrismBuy(pkg.id)}
                  className={`animate-stagger-item group flex flex-col justify-between gap-2 rounded-[2px] bg-[var(--bg-canvas)] p-4 text-left transition ${
                    isProcessing
                      ? 'cursor-not-allowed opacity-55'
                      : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                  }`}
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
                    <span className="rounded-[2px] bg-[var(--cta-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--cta-text)]">
                      {pkg.priceLabel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'shard' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {SHARD_TOPUP_PACKAGES.map((pkg, idx) => (
                <button
                  key={pkg.id}
                  type="button"
                  disabled={isProcessing}
                  style={{ '--stagger-i': idx }}
                  onMouseEnter={playMenuHover}
                  onClick={() => handleShardBuy(pkg.id)}
                  className={`animate-stagger-item group flex flex-col justify-between gap-2 rounded-[2px] bg-[var(--bg-canvas)] p-4 text-left transition ${
                    isProcessing
                      ? 'cursor-not-allowed opacity-55'
                      : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                  }`}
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
                    <Coins className="h-4 w-4 shrink-0 text-[var(--accent-astral)]" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="inline-flex items-center gap-1 font-display text-[16px] font-bold tabular-nums text-[var(--accent-astral)]">
                      <Coins className="h-3.5 w-3.5" /> +{pkg.shards.toLocaleString()}
                    </span>
                    <span className="rounded-[2px] bg-[var(--cta-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--cta-text)]">
                      {pkg.priceLabel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'ticket' && (
            <div className="space-y-4">
              {/* F2P Ticket Bundles */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-display font-bold text-[var(--text-primary)]">
                    F2P Ticket Bundles (Astral Shard)
                  </span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {TICKET_COST_SHARDS} Shard / Tiket
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TICKET_TOPUP_BUNDLES.map((b) => {
                    const cost = TICKET_COST_SHARDS * b.qty;
                    const canAfford = astralShards >= cost;
                    return (
                      <button
                        key={`f2p-${b.qty}`}
                        type="button"
                        disabled={isProcessing || !canAfford}
                        onClick={() => handleTicketBuy('f2p', b.qty)}
                        className={`flex flex-col items-start justify-between gap-2 rounded-[2px] bg-[var(--bg-canvas)] p-3 text-left transition ${
                          isProcessing || !canAfford
                            ? 'cursor-not-allowed opacity-45'
                            : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                        }`}
                      >
                        <span className="font-display text-[15px] font-bold tabular-nums text-[var(--accent-astral)]">
                          {b.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-[var(--text-secondary)]">
                          <Coins className="h-3 w-3 text-[var(--accent-astral)]" />
                          {cost.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Paid Ticket Bundles */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-display font-bold text-[var(--text-primary)]">
                    Paid Ticket Bundles (Astral Prism · 6.6% S-Rate)
                  </span>
                  <span className="tabular-nums text-[var(--accent-gold)]">
                    {TICKET_COST_PRISMS} Prism / Tiket
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TICKET_TOPUP_BUNDLES.map((b) => {
                    const cost = TICKET_COST_PRISMS * b.qty;
                    const canAfford = astralPrisms >= cost;
                    return (
                      <button
                        key={`paid-${b.qty}`}
                        type="button"
                        disabled={isProcessing || !canAfford}
                        onClick={() => handleTicketBuy('paid', b.qty)}
                        className={`flex flex-col items-start justify-between gap-2 rounded-[2px] bg-[var(--bg-canvas)] p-3 text-left transition ${
                          isProcessing || !canAfford
                            ? 'cursor-not-allowed opacity-45'
                            : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                        }`}
                      >
                        <span className="font-display text-[15px] font-bold tabular-nums text-[var(--accent-gold)]">
                          {b.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-[var(--text-secondary)]">
                          <Gem className="h-3 w-3 text-[var(--accent-gold)]" />
                          {cost.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
