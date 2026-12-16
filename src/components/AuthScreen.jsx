import { useState } from 'react';
import { LogIn, UserPlus, Sparkles, ShieldAlert, Lock, User } from 'lucide-react';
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
      <div className="relative z-10 w-full max-w-md rounded-xl border border-white/10 bg-[#111827] p-6 shadow-2xl sm:p-7">
        <div className="space-y-5">
          {/* Title */}
          <div className="text-center">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-cyan-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              ASTRAL DIVISION
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Chaos Card Duel
            </h1>
            <p className="mt-1 font-mono text-[11px] text-slate-400">
              // TERMINAL AKSES OPERATIF • {APP_VERSION_LABEL}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#0A0E17] p-1">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'login'
                  ? 'bg-cyan-500 text-slate-950'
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
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'register'
                  ? 'bg-amber-400 text-slate-950'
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
                  className="w-full rounded-lg border border-white/10 bg-[#0A0E17] py-2.5 pl-9 pr-3 font-display text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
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
                  className="w-full rounded-lg border border-white/10 bg-[#0A0E17] py-2.5 pl-9 pr-3 font-display text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 font-mono text-[11px] text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              onMouseEnter={playMenuHover}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-3 font-display text-sm font-bold uppercase tracking-widest transition active:scale-[0.99] ${
                mode === 'login'
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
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
  );
}
