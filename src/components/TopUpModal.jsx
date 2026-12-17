import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gem,
  Loader2,
  Sparkles,
  Ticket,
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
import ModalShell from './shared/ModalShell.jsx';

const STORE_TABS = [
  { id: 'prism', label: 'Astral Prism' },
  { id: 'shard', label: 'Astral Shard' },
  { id: 'ticket_f2p', label: 'Free Ticket' },
  { id: 'ticket_paid', label: 'Paid Ticket' },
];

function normalizeInitialTab(tab) {
  if (tab === 'ticket') return 'ticket_f2p';
  if (STORE_TABS.some((t) => t.id === tab)) return tab;
  return 'prism';
}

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
  const [activeTab, setActiveTab] = useState(() => normalizeInitialTab(initialTab));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(normalizeInitialTab(initialTab));
      setLocalError('');
    }
  }, [isOpen, initialTab]);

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
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Astral Supply Exchange"
      subtitle="Resource & Top-Up Store · Instan"
      icon={Zap}
      iconToneClass="bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]"
      maxWidthClass="max-w-2xl"
      heightClass="max-h-[88dvh]"
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-surface)]"
    >
      {/* Live Separate 4-Resource Strip + Category Tabs */}
      <div className="shrink-0 space-y-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 px-4 py-3 sm:px-5">
        <div className="grid grid-cols-2 gap-2 tabular-nums sm:grid-cols-4">
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="block text-[11px] text-[var(--text-secondary)]">Astral Shard</span>
            <span className="inline-flex items-center gap-1 font-display text-[14.5px] font-bold text-[var(--text-primary)]">
              <Coins className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              {astralShards.toLocaleString()}
            </span>
          </div>
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="block text-[11px] text-[var(--text-secondary)]">Astral Prism</span>
            <span className="inline-flex items-center gap-1 font-display text-[14.5px] font-bold text-[var(--accent-gold)]">
              <Gem className="h-3.5 w-3.5" />
              {astralPrisms.toLocaleString()}
            </span>
          </div>
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="block text-[11px] text-[var(--text-secondary)]">Free Ticket</span>
            <span className="inline-flex items-center gap-1 font-display text-[14.5px] font-bold text-[var(--text-primary)]">
              <Ticket className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              {f2pTickets.toLocaleString()}
            </span>
          </div>
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="block text-[11px] text-[var(--text-secondary)]">Paid Ticket</span>
            <span className="inline-flex items-center gap-1 font-display text-[14.5px] font-bold text-[var(--accent-gold)]">
              <Sparkles className="h-3.5 w-3.5" />
              {paidTickets.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-[2px] bg-[var(--bg-surface)] p-1 sm:grid-cols-4">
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
                className={`cursor-pointer rounded-[2px] py-1.5 font-display text-[12.5px] font-semibold transition active:scale-[0.97] ${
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
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {(localError || feedbackMessage || isProcessing) && (
          <div className="mb-3 space-y-2">
            {isProcessing && (
              <div className="flex items-center gap-2 rounded-[2px] bg-[var(--accent-astral)]/12 px-3 py-2 text-[13px] font-medium text-[var(--accent-astral)]">
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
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
                className={`animate-stagger-item group flex flex-col justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-left transition ${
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
                  <Gem className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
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
                className={`animate-stagger-item group flex flex-col justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-left transition ${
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

        {activeTab === 'ticket_f2p' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[13px]">
              <div>
                <p className="font-display font-bold text-[var(--text-primary)]">
                  Free Ticket (F2P Summon Ticket)
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Ditukar memakai Astral Shard · Base S-Rank Rate 1.6%
                </p>
              </div>
              <span className="font-semibold tabular-nums text-[var(--accent-astral)]">
                {TICKET_COST_SHARDS} Shard / Tiket
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {TICKET_TOPUP_BUNDLES.map((b) => {
                const cost = TICKET_COST_SHARDS * b.qty;
                const canAfford = astralShards >= cost;
                return (
                  <button
                    key={`f2p-${b.qty}`}
                    type="button"
                    disabled={isProcessing || !canAfford}
                    onClick={() => handleTicketBuy('f2p', b.qty)}
                    className={`flex flex-col items-start justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-left transition ${
                      isProcessing || !canAfford
                        ? 'cursor-not-allowed opacity-45'
                        : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold tabular-nums text-[var(--accent-astral)]">
                      <Ticket className="h-3.5 w-3.5" />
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
        )}

        {activeTab === 'ticket_paid' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[13px]">
              <div>
                <p className="font-display font-bold text-[var(--text-primary)]">
                  Paid Ticket (Boosted Summon Ticket)
                </p>
                <p className="text-[12px] text-[var(--accent-gold)]">
                  Ditukar memakai Astral Prism · Boost S-Rank Rate 6.6% (+5%)
                </p>
              </div>
              <span className="font-semibold tabular-nums text-[var(--accent-gold)]">
                {TICKET_COST_PRISMS} Prism / Tiket
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {TICKET_TOPUP_BUNDLES.map((b) => {
                const cost = TICKET_COST_PRISMS * b.qty;
                const canAfford = astralPrisms >= cost;
                return (
                  <button
                    key={`paid-${b.qty}`}
                    type="button"
                    disabled={isProcessing || !canAfford}
                    onClick={() => handleTicketBuy('paid', b.qty)}
                    className={`flex flex-col items-start justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-left transition ${
                      isProcessing || !canAfford
                        ? 'cursor-not-allowed opacity-45'
                        : 'cursor-pointer hover:bg-[var(--bg-elevated)] active:scale-[0.97]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold tabular-nums text-[var(--accent-gold)]">
                      <Sparkles className="h-3.5 w-3.5" />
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
        )}
      </div>
    </ModalShell>
  );
}
