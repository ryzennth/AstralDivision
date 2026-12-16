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
            ? 'border-emerald-400/70 bg-[#111622]/95 text-emerald-300 shadow-black/70'
            : popup.tone === 'shield'
              ? 'border-[#0184FF]/70 bg-[#111622]/95 text-[#60B0FF] shadow-black/70'
              : popup.tone === 'passive'
                ? 'border-purple-400/70 bg-[#182030]/95 text-purple-200 shadow-black/70'
                : popup.tone === 'chaos'
                  ? 'border-[#F59E0B]/80 bg-[#182030]/95 text-[#FBBF24] shadow-black/70'
                  : popup.tone === 'buff'
                    ? 'border-[#0184FF]/70 bg-[#182030]/95 text-[#60B0FF] shadow-black/70'
                    : 'border-rose-400/80 bg-[#182030]/95 text-rose-200 shadow-black/70';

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
