import { playMenuHover } from '../../utils/soundFx.js';

export default function BottomNavDock({ items = [], floating = true }) {
  return (
    <div
      className={
        floating
          ? 'safe-area-bottom relative z-20 flex w-full shrink-0 justify-center px-2 pt-1 [@media(max-height:500px)]:pt-0.5'
          : 'safe-area-bottom relative z-20 flex w-full shrink-0 justify-center border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 px-2 pt-1.5 backdrop-blur-md [@media(max-height:500px)]:pt-0.5'
      }
    >
      <nav
        aria-label="Navigasi Utama"
        className="clip-trapezoid-dock compact-dock-nav mx-auto flex w-full max-w-[680px] items-stretch justify-center gap-0.5 bg-[var(--bg-surface)]/95 px-5 pt-2 pb-1.5 shadow-2xl backdrop-blur-md sm:gap-1.5 sm:px-8"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              title={item.title}
              onMouseEnter={playMenuHover}
              onClick={item.onClick}
              className={`compact-dock-btn relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[2px] px-1 py-1.5 transition active:scale-[0.96] sm:px-2 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-1 ${
                item.isPrimary
                  ? 'bg-[#0184FF] text-white hover:bg-[#1990ff]'
                  : item.active
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent-astral)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px] [@media(max-height:500px)]:h-3.5 [@media(max-height:500px)]:w-3.5" />
              <span className="truncate text-[10.5px] font-semibold leading-none sm:text-[11.5px] [@media(max-height:500px)]:text-[10px]">
                {item.label}
              </span>
              {item.badgeText && (
                <span className="hidden rounded-[2px] bg-[var(--bg-canvas)] px-1 text-[9px] font-bold tabular-nums text-[var(--text-secondary)] sm:inline [@media(max-height:500px)]:hidden">
                  {item.badgeText}
                </span>
              )}
              {item.hasDot && (
                <span className="absolute right-1.5 top-1 h-1.5 w-1.5 rounded-full bg-[var(--accent-gold)]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
