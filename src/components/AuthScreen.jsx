import { useState } from 'react';
import { Lock, LogIn, ShieldAlert, User, UserPlus } from 'lucide-react';
import { APP_VERSION_LABEL } from '../engine/gachaEngine.js';
import { loginPlayer, registerPlayer } from '../lib/supabase.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';
import AstralEmblem from './AstralEmblem.jsx';
import ThemeSwitcher from './ThemeSwitcher.jsx';

export default function AuthScreen({
  themeMode = 'dark',
  onChangeTheme,
  onAuthenticated,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');
    setLoading(true);
    playCardDrop();

    try {
      const res =
        mode === 'login'
          ? await loginPlayer(username, password)
          : await registerPlayer(username, password);

      if (!res.ok) {
        setErrorMsg(res.error || 'Autentikasi gagal.');
        setLoading(false);
        return;
      }

      onAuthenticated(res.player);
    } catch (err) {
      setErrorMsg(err?.message || 'Terjadi gangguan koneksi.');
      setLoading(false);
    }
  };

  return (
    <div className="cyber-duel-bg relative flex h-[100dvh] w-screen flex-col items-center justify-center overflow-y-auto px-4 py-8">
      <div className="absolute inset-x-4 top-4 flex items-center justify-between sm:inset-x-8">
        <span className="text-[13px] font-medium text-[var(--text-secondary)]">
          Astral Division
        </span>
        <ThemeSwitcher themeMode={themeMode} onChangeTheme={onChangeTheme} />
      </div>

      <div className="animate-modal-enter relative z-10 w-full max-w-md rounded-[4px] bg-[var(--bg-surface)] p-6 shadow-2xl sm:p-8">
        <div className="space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[4px] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
              <AstralEmblem className="h-7 w-7" />
            </div>
            <p className="text-[13px] font-medium text-[var(--accent-astral)]">
              Astral Division
            </p>
            <h1 className="mt-1 font-display text-[28px] font-bold leading-tight text-[var(--text-primary)] sm:text-[32px]">
              Chaos Card Duel
            </h1>
            <span className="mt-2 inline-flex items-center rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-secondary)]">
              {APP_VERSION_LABEL}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-[4px] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[3px] py-2 text-[13px] font-semibold transition active:scale-[0.97] ${
                mode === 'login'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              Masuk
            </button>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setMode('register');
                setErrorMsg('');
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[3px] py-2 text-[13px] font-semibold transition active:scale-[0.97] ${
                mode === 'register'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              Daftar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username..."
                  className="w-full rounded-[4px] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-3 text-[14px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter..."
                  className="w-full rounded-[4px] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-3 text-[14px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)]"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-[4px] bg-[var(--accent-coral)]/12 px-3 py-2.5 text-[13px] text-[var(--accent-coral)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              onMouseEnter={playMenuHover}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97] ${
                loading ? 'cursor-wait opacity-70' : ''
              }`}
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk Arena'
                  : 'Daftar Akun'}
            </button>
          </form>

          <p className="text-center text-[13px] text-[var(--text-secondary)]">
            Kredensial di-hash SHA-256 lokal sebelum sinkronisasi.
          </p>
        </div>
      </div>
    </div>
  );
}
