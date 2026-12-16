import { useState } from 'react';
import { LogIn, UserPlus, ShieldAlert, Lock, User, Swords } from 'lucide-react';
import { loginPlayer, registerPlayer } from '../lib/supabase.js';
import { APP_VERSION_LABEL } from '../engine/gachaEngine.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';

export default function AuthScreen({ onAuthenticated }) {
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
    <div className="cyber-duel-bg relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-8">
      <div className="relative z-10 w-full max-w-md rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-6 sm:p-8">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[4px] border border-white/[0.08] bg-[#23262E] text-[#5B8FB9]">
              <Swords className="h-5 w-5" />
            </div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
              Astral Division
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#ECEEF2] sm:text-3xl">
              Chaos Card Duel
            </h1>
            <span className="mt-2 inline-flex items-center rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-[#9499A6]">
              {APP_VERSION_LABEL}
            </span>
          </div>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] p-1">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'login'
                  ? 'bg-[#5B8FB9] text-[#121316]'
                  : 'text-[#9499A6] hover:bg-[#23262E] hover:text-[#ECEEF2]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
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
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'register'
                  ? 'bg-[#5B8FB9] text-[#121316]'
                  : 'text-[#9499A6] hover:bg-[#23262E] hover:text-[#ECEEF2]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Daftar
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9499A6]" />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username..."
                  className="w-full rounded-[4px] border border-white/[0.08] bg-[#121316] py-2.5 pl-9 pr-3 text-sm font-medium text-[#ECEEF2] placeholder:text-[#9499A6]/50 focus:border-[#5B8FB9] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9499A6]" />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter..."
                  className="w-full rounded-[4px] border border-white/[0.08] bg-[#121316] py-2.5 pl-9 pr-3 text-sm font-medium text-[#ECEEF2] placeholder:text-[#9499A6]/50 focus:border-[#5B8FB9] focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-[4px] border border-[#C76D6D]/45 bg-[#C76D6D]/10 px-3 py-2.5 text-xs text-[#C76D6D]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              onMouseEnter={playMenuHover}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#5B8FB9] py-3 font-display text-sm font-bold uppercase tracking-wider text-[#121316] transition hover:bg-[#6d9ec5] active:scale-[0.99] ${
                loading ? 'cursor-wait opacity-70' : ''
              }`}
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk Arena'
                  : 'Daftar Operatif'}
            </button>
          </form>

          <p className="text-center text-[11px] text-[#9499A6]">
            Kredensial di-hash SHA-256 lokal sebelum sinkronisasi.
          </p>
        </div>
      </div>
    </div>
  );
}
