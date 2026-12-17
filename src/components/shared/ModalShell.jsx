import { X } from 'lucide-react';
import { playSfx } from '../../lib/sfx.js';
import { useBodyScrollLock } from '../../utils/useBodyScrollLock.js';

export default function ModalShell({
  isOpen = true,
  onClose,
  title,
  subtitle = '',
  icon: Icon = null,
  iconToneClass = 'bg-[var(--accent-astral)]/15 text-[var(--accent-astral)]',
  maxWidthClass = 'max-w-2xl',
  heightClass = 'max-h-[88dvh]',
  headerExtra = null,
  bodyClassName = 'min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-5',
  children,
}) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[var(--backdrop-scrim)] p-4 backdrop-blur-xs"
      onClick={() => {
        playSfx('tab_switch');
        onClose?.();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-enter flex ${heightClass} w-full ${maxWidthClass} flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] ${iconToneClass}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              {subtitle && (
                <p className="truncate text-[12px] font-medium text-[var(--text-secondary)]">
                  {subtitle}
                </p>
              )}
              <h2 className="truncate font-display text-[18px] font-bold text-[var(--text-primary)] sm:text-[20px]">
                {title}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerExtra}
            <button
              type="button"
              onClick={() => {
                playSfx('tab_switch');
                onClose?.();
              }}
              aria-label={`Tutup ${title || 'Modal'}`}
              className="cursor-pointer rounded-[2px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className={bodyClassName}>{children}</div>
      </div>
    </div>
  );
}
