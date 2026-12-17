import { BookOpen, Sparkles } from 'lucide-react';
import { playSfx } from '../../lib/sfx.js';
import { useInfoMode } from '../../utils/infoMode.js';

export default function InfoModeToggle({ compact = false }) {
  const [infoMode, setInfoMode] = useInfoMode();

  const options = [
    { id: 'full', label: 'Lengkap', icon: BookOpen },
    { id: 'lite', label: 'Lite', icon: Sparkles },
  ];

  return (
    <div
      role="group"
      aria-label="Mode Penjelasan Skill"
      className={`inline-flex rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 ${
        compact ? 'text-[11px]' : 'grid w-full grid-cols-2 text-[12.5px]'
      }`}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = infoMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              if (active) return;
              playSfx('tab_switch');
              setInfoMode(opt.id);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-[2px] font-semibold transition active:scale-[0.97] ${
              compact ? 'px-2 py-1' : 'px-3 py-1.5'
            } ${
              active
                ? 'bg-[#0184FF] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3 w-3 shrink-0" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
