import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { playSfx } from '../../lib/sfx.js';

function isNarrowPortrait() {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth && window.innerWidth < 900;
}

export default function OrientationPrompt() {
  const [portrait, setPortrait] = useState(() => isNarrowPortrait());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const next = isNarrowPortrait();
      setPortrait(next);
      if (!next) {
        setDismissed(false);
      }
    };
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!portrait || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-md items-center justify-between gap-3 rounded-[2px] border border-[var(--accent-astral)]/55 bg-[var(--bg-surface)]/95 px-3.5 py-2.5 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#0184FF]/15 text-[#0184FF]">
          <RotateCcw className="h-4 w-4" />
        </span>
        <p className="text-[12.5px] font-medium leading-snug text-[var(--text-primary)]">
          Putar perangkat ke mode Landscape untuk pengalaman terbaik
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          playSfx('tab_switch');
          setDismissed(true);
        }}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
      >
        <span>Lewati</span>
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
