import { useState } from 'react';
import { LogIn, UserPlus, Sparkles, ShieldAlert, Lock, User } from 'lucide-react';
import { loginPlayer, registerPlayer } from '../lib/supabase.js';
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
      {/* Rotating Geometric Seal Watermark */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[420px] w-[420px] opacity-[0.07] animate-seal-spin md:h-[620px] md:w-[620px]">
        <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
          <circle cx="200" cy="200" r="186" fill="none" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="10 6" />
          <circle cx="200" cy="200" r="144" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <polygon points="200,20 356,290 44,290" fill="none" stroke="#e879f9" strokeWidth="1.1" />
          <polygon points="200,380 356,110 44,110" fill="none" stroke="#38bdf8" strokeWidth="1.1" />
        </svg>
      </div>

      <div className="clip-card-chamfer relative z-10 w-full max-w-md bg-gradient-to-br from-fuchsia-500/70 via-slate-700/80 to-cyan-400/70 p-[1.5px] shadow-[0_0_50px_rgba(168,85,247,0.22)]">
        <div className="clip-card-chamfer-inner relative bg-gradient-to-b from-[#0d1220] via-[#090d17] to-[#060810] p-6 sm:p-7">
          <div className="pointer-events-none absolute inset-[4px] border border-white/[0.06]" />

          <div className="relative z-10 space-y-5">
            {/* Title */}
            <div className="text-center">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-fuchsia-300">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                ASTRAL DIVISION
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Chaos Card Duel
              </h1>
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                // TERMINAL AKSES OPERATIF • v1.2 — Exorcist x Sorcerer
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 rounded-sm border border-slate-800 bg-slate-950/90 p-1">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`clip-tag-chamfer flex cursor-pointer items-center justify-center gap-1.5 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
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
                className={`clip-tag-chamfer flex cursor-pointer items-center justify-center gap-1.5 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Daftar
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username..."
                    className="w-full rounded-xs border border-slate-700/80 bg-slate-950/90 py-2.5 pl-9 pr-3 font-display text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 4 karakter..."
                    className="w-full rounded-xs border border-slate-700/80 bg-slate-950/90 py-2.5 pl-9 pr-3 font-display text-sm text-white placeholder:text-slate-600 focus:border-fuchsia-400 focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xs border border-rose-500/50 bg-rose-950/50 px-3 py-2 font-mono text-[11px] text-rose-200">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                onMouseEnter={playMenuHover}
                className={`clip-tag-chamfer flex w-full cursor-pointer items-center justify-center gap-2 py-3 font-display text-sm font-bold uppercase tracking-widest transition active:scale-[0.98] ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 text-white shadow-[0_0_24px_rgba(217,70,239,0.4)] hover:brightness-110'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.4)] hover:brightness-110'
                } ${loading ? 'cursor-wait opacity-70' : ''}`}
              >
                {loading
                  ? 'MEMPROSES...'
                  : mode === 'login'
                    ? 'MASUK ARENA'
                    : 'DAFTAR OPERATIF'}
              </button>
            </form>

            <p className="text-center font-mono text-[10px] text-slate-500">
              Password diamankan dengan hash SHA-256 lokal sebelum dikirim.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
