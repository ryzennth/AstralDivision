import { Coins, Gem, Plus, Sparkles, Ticket } from 'lucide-react';
import { playSfx } from '../../lib/sfx.js';

export default function ResourceBar({
  astralShards = 0,
  astralPrisms = 0,
  f2pTickets = 0,
  paidTickets = 0,
  onOpenTopUp,
  compact = false,
}) {
  const pillHeight = compact
    ? 'h-7 px-2 text-[11.5px] sm:h-8 sm:px-2.5 sm:text-[12.5px]'
    : 'h-8 px-2.5 text-[12px] sm:h-9 sm:px-3 sm:text-[13px]';

  const items = [
    {
      id: 'shard',
      tab: 'shard',
      title: 'Astral Shard',
      ariaLabel: 'Tambah Astral Shard',
      value: Number(astralShards || 0).toLocaleString(),
      subLabel: '',
      icon: Coins,
      textClass: 'text-[var(--text-primary)]',
      iconClass: 'text-[var(--accent-astral)]',
    },
    {
      id: 'prism',
      tab: 'prism',
      title: 'Astral Prism',
      ariaLabel: 'Top-Up Astral Prism',
      value: Number(astralPrisms || 0).toLocaleString(),
      subLabel: '',
      icon: Gem,
      textClass: 'text-[var(--accent-gold)]',
      iconClass: 'text-[var(--accent-gold)]',
    },
    {
      id: 'ticket_f2p',
      tab: 'ticket_f2p',
      title: 'Free Ticket (F2P)',
      ariaLabel: 'Tukar Free Ticket (F2P)',
      value: Number(f2pTickets || 0).toLocaleString(),
      subLabel: 'Free',
      icon: Ticket,
      textClass: 'text-[var(--text-primary)]',
      iconClass: 'text-[var(--accent-astral)]',
    },
    {
      id: 'ticket_paid',
      tab: 'ticket_paid',
      title: 'Paid Ticket (+5% S-Rank Rate)',
      ariaLabel: 'Tukar Paid Ticket',
      value: Number(paidTickets || 0).toLocaleString(),
      subLabel: 'Paid',
      icon: Sparkles,
      textClass: 'text-[var(--accent-gold)]',
      iconClass: 'text-[var(--accent-gold)]',
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.id}
            title={item.title}
            className={`inline-flex -skew-x-12 items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 font-semibold tabular-nums shadow-sm backdrop-blur-sm ${pillHeight} ${item.textClass}`}
          >
            <span className="inline-flex skew-x-12 items-center gap-1 sm:gap-1.5">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${item.iconClass}`} />
              {item.subLabel && (
                <span className="hidden text-[10.5px] font-medium text-[var(--text-secondary)] sm:inline">
                  {item.subLabel}
                </span>
              )}
              <span>{item.value}</span>
              {onOpenTopUp && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('modal_open');
                    onOpenTopUp(item.tab);
                  }}
                  title={item.ariaLabel}
                  aria-label={item.ariaLabel}
                  className="ml-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.95] sm:h-5 sm:w-5"
                >
                  <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </button>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
