import { Monitor, Moon, Sun } from 'lucide-react';
import { playCardSelect } from '../utils/soundFx.js';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
];

export default function ThemeSwitcher({
  themeMode = 'dark',
  onChangeTheme,
  compact = false,
}) {
  if (compact) {
    const nextMap = { light: 'dark', dark: 'system', system: 'light' };
    const current = THEME_OPTIONS.find((o) => o.id === themeMode) || THEME_OPTIONS[1];
    const Icon = current.icon;
    return (
      <button
        type="button"
        onClick={() => {
          playCardSelect();
          onChangeTheme?.(nextMap[current.id] || 'dark');
        }}
        title={`Tema: ${current.label}`}
        aria-label={`Ubah Tema (${current.label})`}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--bg-elevated)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] transition hover:opacity-85 active:scale-[0.97]"
      >
        <Icon className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
        <span className="hidden sm:inline">{current.label}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Pilih Tema"
      className="grid grid-cols-3 gap-1 rounded-[4px] bg-[var(--bg-canvas)] p-1"
    >
      {THEME_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = themeMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              playCardSelect();
              onChangeTheme?.(opt.id);
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[3px] px-2 py-1.5 text-[12.5px] font-medium transition active:scale-[0.97] ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${
                active ? 'text-[var(--accent-astral)]' : ''
              }`}
            />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
