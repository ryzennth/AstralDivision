import { useEffect, useState } from 'react';
import {
  BookOpen,
  FileText,
  LogOut,
  Palette,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { APP_VERSION_LABEL } from '../engine/gachaEngine.js';
import {
  isSoundMuted,
  playSfx,
  subscribeSoundMuted,
  toggleSoundMuted,
} from '../lib/sfx.js';
import { useInfoMode } from '../utils/infoMode.js';
import ThemeSwitcher from './ThemeSwitcher.jsx';
import InfoModeToggle from './shared/InfoModeToggle.jsx';
import ModalShell from './shared/ModalShell.jsx';

export default function SettingsModal({
  isOpen,
  themeMode = 'dark',
  onChangeTheme,
  hasUnreadPatchNotes = false,
  onOpenPatchNotes,
  onLogout,
  onClose,
}) {
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [infoMode] = useInfoMode();

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Pengaturan"
      subtitle="Sistem, Audio, Tema & Penjelasan Skill"
      icon={Settings}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* Audio / SFX */}
        <section className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {muted ? (
                <VolumeX className="h-4 w-4 text-[var(--accent-coral)]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-astral)]" />
              )}
              <div>
                <h3 className="font-display text-[14px] font-bold text-[var(--text-primary)]">
                  Efek Suara (SFX)
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {muted ? 'Audio saat ini dibisukan' : 'Audio taktis & duel aktif'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextMuted = toggleSoundMuted();
                setMuted(nextMuted);
                if (!nextMuted) playSfx('tab_switch');
              }}
              className={`cursor-pointer rounded-[2px] px-3.5 py-1.5 font-display text-[12.5px] font-bold transition active:scale-[0.97] ${
                muted
                  ? 'bg-[var(--bg-canvas)] text-[var(--accent-coral)] hover:bg-[var(--bg-elevated)]'
                  : 'bg-[#0184FF] text-white hover:opacity-90'
              }`}
            >
              {muted ? 'Mute (Mati)' : 'Aktif'}
            </button>
          </div>
        </section>

        {/* Info Mode: Lengkap vs Lite */}
        <section className="space-y-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent-gold)]" />
            <div>
              <h3 className="font-display text-[14px] font-bold text-[var(--text-primary)]">
                Info Mode: Penjelasan Skill
              </h3>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {infoMode === 'lite'
                  ? 'Lite: Ringkasan 1 kalimat singkat tanpa rumus panjang.'
                  : 'Lengkap: Scaling persentase, durasi ronde, dan mekanik penuh.'}
              </p>
            </div>
          </div>

          <InfoModeToggle />
        </section>

        {/* Theme Mode */}
        <section className="space-y-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--accent-astral)]" />
            <div>
              <h3 className="font-display text-[14px] font-bold text-[var(--text-primary)]">
                Tema Antarmuka
              </h3>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Pilih mode terang, gelap, atau ikuti perangkat.
              </p>
            </div>
          </div>

          <ThemeSwitcher themeMode={themeMode} onChangeTheme={onChangeTheme} />
        </section>

        {/* System Shortcuts: Patch Notes & Logout */}
        <section className="space-y-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-secondary)]">
            Utilitas Akun · {APP_VERSION_LABEL}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {onOpenPatchNotes && (
              <button
                type="button"
                onClick={() => {
                  playSfx('modal_open');
                  onClose?.();
                  onOpenPatchNotes();
                }}
                className="relative flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] px-3 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                <span>Patch Notes</span>
                {hasUnreadPatchNotes && (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-coral)]" />
                )}
              </button>
            )}

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  onClose?.();
                  onLogout();
                }}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] bg-[var(--accent-coral)]/12 px-3 py-2.5 text-[13px] font-semibold text-[var(--accent-coral)] transition hover:bg-[var(--accent-coral)] hover:text-white active:scale-[0.97]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar Akun</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </ModalShell>
  );
}
