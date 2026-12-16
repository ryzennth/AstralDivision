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
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111622] p-6 shadow-2xl sm:p-8">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#0184FF]/35 bg-[#0184FF]/10 text-[#0184FF]">
              <Swords className="h-6 w-6" />
            </div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#0184FF]">
              Astral Division
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Chaos Card Duel
            </h1>
            <span className="mt-2 inline-flex items-center rounded-md border border-white/[0.08] bg-[#090C12] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {APP_VERSION_LABEL}
            </span>
          </div>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#090C12] p-1">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'login'
                  ? 'bg-[#0184FF] text-white'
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
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                mode === 'register'
                  ? 'bg-[#F59E0B] text-slate-950'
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
              <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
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
                  className="w-full rounded-xl border border-white/[0.08] bg-[#090C12] py-2.5 pl-9 pr-3 text-sm font-medium text-white placeholder:text-slate-600 focus:border-[#0184FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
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
                  className="w-full rounded-xl border border-white/[0.08] bg-[#090C12] py-2.5 pl-9 pr-3 text-sm font-medium text-white placeholder:text-slate-600 focus:border-[#0184FF] focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-950/35 px-3 py-2.5 text-xs text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              onMouseEnter={playMenuHover}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-bold uppercase tracking-wider transition active:scale-[0.99] ${
                mode === 'login'
                  ? 'bg-[#0184FF] text-white hover:bg-[#1a92ff]'
                  : 'bg-[#F59E0B] text-slate-950 hover:bg-amber-400'
              } ${loading ? 'cursor-wait opacity-70' : ''}`}
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk Arena'
                  : 'Daftar Operatif'}
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-500">
            Kredensial di-hash SHA-256 lokal sebelum sinkronisasi.
          </p>
        </div>
      </div>
    </div>
  );
}
