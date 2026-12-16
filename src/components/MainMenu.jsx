import { useEffect, useState } from 'react';
import {
  Bot,
  Users,
  Trophy,
  Skull,
  LogOut,
  Copy,
  Check,
  Loader2,
  Volume2,
  VolumeX,
  RefreshCw,
  ArrowRight,
  Sparkles,
  X,
  Coins,
  Gem,
  Ticket,
  Gift,
  Plus,
  Clock,
} from 'lucide-react';
import {
  APP_VERSION_LABEL,
  EVENT_QUESTS_CONFIG,
  EVENT_TITLE,
  areAllEventQuestsComplete,
  getEventCountdown,
} from '../engine/gachaEngine.js';
import {
  isSoundMuted,
  toggleSoundMuted,
  playMenuHover,
  playCardSelect,
  playCardDrop,
} from '../utils/soundFx.js';
import { generateRoomCode, normalizeRoomCode } from '../engine/pvpSync.js';

export default function MainMenu({
  player,
  pvpRoomState,
  onStartSolo,
  onOpenSummon,
  onOpenQuests,
  onOpenTopUp,
  onCreatePvpRoom,
  onJoinPvpRoom,
  onCancelPvpRoom,
  onRefreshStats,
  onLogout,
}) {
  const [showPvpPanel, setShowPvpPanel] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [refreshing, setRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(() => getEventCountdown());

  useEffect(() => {
    const id = setInterval(() => setCountdown(getEventCountdown()), 60000);
    return () => clearInterval(id);
  }, []);

  const questDoneCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (player.eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const canClaimMahoraga =
    areAllEventQuestsComplete(player.eventQuests) &&
    !player.eventQuests?.mahoragaClaimed;

  const totalMatches = player.wins + player.losses;
  const winrate =
    totalMatches > 0 ? Math.round((player.wins / totalMatches) * 100) : 0;

  const handleCopyCode = async () => {
    if (!pvpRoomState?.roomCode) return;
    try {
      await navigator.clipboard.writeText(pvpRoomState.roomCode);
      setCopied(true);
      playCardSelect();
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback noop
    }
  };

  const handleCreateRoom = () => {
    playCardDrop();
    const code = generateRoomCode();
    onCreatePvpRoom(code);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const code = normalizeRoomCode(joinCodeInput);
    if (!code) return;
    playCardDrop();
    onJoinPvpRoom(code);
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    playCardSelect();
    await onRefreshStats?.();
    setRefreshing(false);
  };

  return (
    <div className="cyber-duel-bg relative flex min-h-[100dvh] flex-col overflow-hidden px-4 py-5 sm:px-6 sm:py-8">
      {/* Rotating Geometric Seal Watermark */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[400px] w-[400px] opacity-[0.06] animate-seal-spin md:h-[640px] md:w-[640px]">
        <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
          <circle cx="200" cy="200" r="186" fill="none" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="10 6" />
          <circle cx="200" cy="200" r="144" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <polygon points="200,20 356,290 44,290" fill="none" stroke="#e879f9" strokeWidth="1.1" />
          <polygon points="200,380 356,110 44,110" fill="none" stroke="#38bdf8" strokeWidth="1.1" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-6">
        {/* Top Player Profile Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#090d16]/85 p-4 backdrop-blur-md shadow-xl">
          <div className="flex items-center gap-3">
            <div className="clip-tag-chamfer flex h-11 w-11 items-center justify-center bg-gradient-to-br from-fuchsia-600 to-cyan-500 font-display text-lg font-bold text-white shadow-lg shadow-fuchsia-500/25">
              {player.username.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-400">
                // OPERATIVE ACTIVE
              </p>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                {player.username}
              </h2>
            </div>
          </div>

          {/* Win/Loss Stats & Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-3 rounded-md border border-slate-800 bg-slate-950/85 px-3 py-1.5 font-display text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                {player.wins} <span className="font-mono text-[10px] text-slate-400">W</span>
              </span>
              <span className="text-slate-700">|</span>
              <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                <Skull className="h-3.5 w-3.5 text-rose-400" />
                {player.losses} <span className="font-mono text-[10px] text-slate-400">L</span>
              </span>
              <span className="hidden text-slate-700 sm:inline">|</span>
              <span className="hidden font-mono text-[11px] text-cyan-300 sm:inline">
                WR {winrate}%
              </span>
            </div>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={handleRefresh}
              title="Refresh Rekor"
              className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-2 font-mono text-xs font-semibold transition ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-300'
                  : 'border-slate-700 bg-slate-900 text-cyan-300 hover:bg-slate-800'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'SFX'}</span>
            </button>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onLogout();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-950/35 px-3 py-2 font-mono text-xs font-bold text-rose-200 transition hover:bg-rose-900/50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Economy & Event Collaboration Strip */}
        <section className="rounded-xl border border-fuchsia-500/35 bg-gradient-to-r from-[#140a24]/90 via-[#0d101d]/95 to-[#091522]/90 p-3.5 backdrop-blur-md shadow-xl sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chaos-glitch-text rounded-xs border border-fuchsia-400/60 bg-purple-950/80 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-fuchsia-200">
                  EVENT KOLABORASI • {EVENT_TITLE}
                </span>
                <span className="inline-flex items-center gap-1 rounded-xs border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold text-amber-300">
                  <Clock className="h-3 w-3" />
                  {countdown.ended
                    ? 'Event Berakhir'
                    : `${countdown.days} Hari ${countdown.hours} Jam`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/35 bg-cyan-950/35 px-2.5 py-1 font-mono text-xs font-bold text-cyan-200">
                  <Coins className="h-3.5 w-3.5 text-cyan-400" />
                  {(player.astralShards || 0).toLocaleString()} Shard
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-fuchsia-500/40 bg-fuchsia-950/35 px-2.5 py-1 font-mono text-xs font-bold text-fuchsia-200">
                  <Gem className="h-3.5 w-3.5 text-fuchsia-400" />
                  {(player.astralPrisms || 0).toLocaleString()} Prism
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardSelect();
                      onOpenTopUp?.();
                    }}
                    className="ml-1 inline-flex cursor-pointer items-center gap-0.5 rounded bg-fuchsia-500/35 px-1.5 py-0.5 text-[10px] text-white hover:bg-fuchsia-500/55"
                  >
                    <Plus className="h-2.5 w-2.5" /> Top-Up
                  </button>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/35 bg-sky-950/35 px-2.5 py-1 font-mono text-xs font-bold text-sky-200">
                  <Ticket className="h-3.5 w-3.5 text-sky-400" />
                  {player.f2pTickets || 0} F2P • {player.paidTickets || 0} Paid
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardDrop();
                  onOpenQuests?.();
                }}
                className={`clip-tag-chamfer inline-flex cursor-pointer items-center gap-1.5 border px-3.5 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider transition hover:brightness-110 active:scale-95 ${
                  canClaimMahoraga
                    ? 'border-amber-300 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-[0_0_20px_rgba(250,204,21,0.5)]'
                    : 'border-amber-400/50 bg-amber-950/40 text-amber-200'
                }`}
              >
                <Gift className="h-4 w-4" />
                {player.eventQuests?.mahoragaClaimed
                  ? 'Event Quest (Selesai)'
                  : canClaimMahoraga
                    ? 'Klaim Mahoraga!'
                    : `Event Quest (${questDoneCount}/4)`}
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardDrop();
                  onOpenSummon?.();
                }}
                className="clip-tag-chamfer inline-flex cursor-pointer items-center gap-1.5 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 px-4 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(217,70,239,0.4)] transition hover:brightness-110 active:scale-95"
              >
                <Sparkles className="h-4 w-4" />
                Summon Banner
              </button>
            </div>
          </div>
        </section>

        {/* Center Hero Title */}
        <div className="text-center space-y-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.32em] text-fuchsia-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            4v4 TACTICAL CHAOS BATTLER
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Astral Division: Chaos Card Duel
          </h1>
          <p className="mx-auto max-w-xl text-xs text-slate-400 sm:text-sm">
            Pilih mode pertempuran. Susun squad 4 karakter terbaikmu dan kendalikan Shared Chaos Deck di arena.
          </p>
        </div>

        {/* 2 Primary Mode Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Mode 1: Solo AI */}
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardDrop();
              onStartSolo();
            }}
            className="clip-card-chamfer group relative cursor-pointer bg-gradient-to-br from-sky-500/75 via-slate-700 to-cyan-400/75 p-[1.5px] text-left transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="clip-card-chamfer-inner relative flex h-full flex-col justify-between gap-4 bg-gradient-to-b from-[#0d1424] via-[#090d17] to-[#060810] p-6">
              <div className="pointer-events-none absolute inset-[4px] border border-white/[0.06]" />
              <div className="flex items-start justify-between">
                <div className="rounded-md border border-cyan-400/40 bg-cyan-500/15 p-3 text-cyan-300">
                  <Bot className="h-7 w-7" />
                </div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  // OFFLINE ENGINE
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                  DUEL VS AI
                </h3>
                <p className="mt-1 font-mono text-xs text-cyan-300/90">
                  SOLO SIMULATION
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  Latih strategi dan coba kombinasi karakter termasuk anomali Another Dimension melawan AI taktis.
                </p>
              </div>
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-cyan-300 group-hover:text-white">
                Masuk Squad Draft <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </button>

          {/* Mode 2: PvP Room Code */}
          <div
            onMouseEnter={playMenuHover}
            className="clip-card-chamfer relative bg-gradient-to-br from-fuchsia-500/85 via-purple-600/80 to-amber-400/80 p-[1.5px] transition-transform duration-200"
          >
            <div className="clip-card-chamfer-inner relative flex h-full flex-col justify-between gap-4 bg-gradient-to-b from-[#170b28] via-[#0d0a1a] to-[#070811] p-6">
              <div className="pointer-events-none absolute inset-[4px] border border-white/[0.06]" />
              <div className="flex items-start justify-between">
                <div className="rounded-md border border-fuchsia-400/50 bg-fuchsia-500/15 p-3 text-fuchsia-300">
                  <Users className="h-7 w-7" />
                </div>
                <span className="chaos-glitch-text font-mono text-[10px] font-bold uppercase tracking-widest text-fuchsia-300">
                  // REALTIME BROADCAST
                </span>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                  DUEL VS PEMAIN
                </h3>
                <p className="mt-1 font-mono text-xs text-fuchsia-300">
                  PVP ROOM CODE
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Tantang teman secara real-time lewat Supabase Realtime. Buat room kode unik atau masukkan kode lawan.
                </p>
              </div>

              {!showPvpPanel && !pvpRoomState?.active ? (
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setShowPvpPanel(true);
                  }}
                  className="clip-tag-chamfer inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-amber-500 py-3 font-display text-sm font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(217,70,239,0.4)] transition hover:brightness-110 active:scale-[0.98]"
                >
                  Buka Lobby PvP <ArrowRight className="h-4 w-4" />
                </button>
              ) : pvpRoomState?.active && pvpRoomState.role === 'host' ? (
                <div className="space-y-3 rounded-md border border-fuchsia-400/50 bg-slate-950/90 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-fuchsia-300">
                      Kode Room Anda
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        onCancelPvpRoom();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-slate-400 hover:text-rose-300"
                    >
                      <X className="h-3 w-3" /> Tutup Room
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xs border border-slate-800 bg-slate-900 px-3 py-2">
                    <span className="font-mono text-lg font-extrabold tracking-widest text-amber-300">
                      {pvpRoomState.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xs border border-slate-700 bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-300 hover:bg-slate-700"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs text-cyan-200">
                    <Loader2 className="h-4 w-4 animate-spin text-fuchsia-400" />
                    <span>Menunggu lawan bergabung ke room...</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-md border border-fuchsia-400/40 bg-slate-950/90 p-3.5">
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={handleCreateRoom}
                    className="clip-tag-chamfer w-full cursor-pointer bg-gradient-to-r from-amber-400 to-yellow-300 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:brightness-110"
                  >
                    + Buat Room Baru
                  </button>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-slate-800" />
                    <span className="mx-2 font-mono text-[9px] uppercase text-slate-500">
                      atau gabung room
                    </span>
                    <div className="flex-grow border-t border-slate-800" />
                  </div>

                  <form onSubmit={handleJoinSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="ASTRAL-7X9M2"
                      className="min-w-0 flex-1 rounded-xs border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white placeholder:text-slate-600 focus:border-fuchsia-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={pvpRoomState?.connecting}
                      className="clip-tag-chamfer cursor-pointer bg-fuchsia-600 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-fuchsia-500 disabled:opacity-60"
                    >
                      {pvpRoomState?.connecting ? 'Masuk...' : 'Gabung'}
                    </button>
                  </form>

                  {pvpRoomState?.error && (
                    <p className="font-mono text-[11px] text-rose-300">
                      {pvpRoomState.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="text-center font-mono text-[10px] text-slate-500">
          ASTRAL DIVISION {APP_VERSION_LABEL} • SHARED CHAOS DECK ENGINE • SUPABASE REALTIME READY
        </footer>
      </div>
    </div>
  );
}
