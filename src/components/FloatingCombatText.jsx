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
          popup.tone === 'execute'
            ? 'border-[#FCA5A5] bg-[#991B1B] text-white'
            : popup.tone === 'heal'
              ? 'border-[#6BA384]/70 bg-[#1A1C21]/95 text-[#6BA384]'
              : popup.tone === 'shield'
                ? 'border-[#5B8FB9]/70 bg-[#1A1C21]/95 text-[#5B8FB9]'
                : popup.tone === 'passive'
                  ? 'border-white/25 bg-[#23262E]/95 text-[#ECEEF2]'
                  : popup.tone === 'chaos'
                    ? 'border-[#C8A97E]/75 bg-[#23262E]/95 text-[#C8A97E]'
                    : popup.tone === 'buff'
                      ? 'border-[#6BA384]/70 bg-[#23262E]/95 text-[#6BA384]'
                      : 'border-[#C76D6D]/80 bg-[#23262E]/95 text-[#C76D6D]';

        return (
          <div
            key={popup.id}
            style={offsetStyle}
            className={`animate-float-up absolute left-1/2 whitespace-nowrap rounded-[4px] border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider tabular-nums shadow-lg shadow-black/70 md:px-2.5 md:text-xs ${toneCls}`}
          >
            {popup.text}
          </div>
        );
      })}
    </div>
  );
}
