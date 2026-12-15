/**
 * Floating Combat Text yang muncul di atas kartu target
 * untuk damage, heal, shield, dan trigger pasif.
 */
export default function FloatingCombatText({ popups = [] }) {
  if (!popups || popups.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1 z-40">
      {popups.map((popup, idx) => {
        const offsetStyle = {
          top: `${idx * -18}px`,
        };

        const toneCls =
          popup.tone === 'heal'
            ? 'border-emerald-300/80 bg-emerald-950/95 text-emerald-300 shadow-emerald-500/40'
            : popup.tone === 'shield'
              ? 'border-sky-300/80 bg-sky-950/95 text-sky-200 shadow-sky-500/40'
              : popup.tone === 'passive'
                ? 'border-fuchsia-300/85 bg-[#1b0b2e]/95 text-fuchsia-200 shadow-fuchsia-500/50'
                : popup.tone === 'chaos'
                  ? 'border-amber-300/85 bg-fuchsia-950/95 text-amber-200 shadow-fuchsia-500/50'
                  : popup.tone === 'buff'
                    ? 'border-amber-300/80 bg-amber-950/95 text-amber-200 shadow-amber-500/40'
                    : 'border-rose-400/90 bg-rose-950/95 text-rose-200 shadow-rose-600/50';

        return (
          <div
            key={popup.id}
            style={offsetStyle}
            className={`animate-float-up clip-tag-chamfer absolute left-1/2 whitespace-nowrap border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider shadow-lg md:px-2.5 md:text-xs ${toneCls}`}
          >
            {popup.text}
          </div>
        );
      })}
    </div>
  );
}
