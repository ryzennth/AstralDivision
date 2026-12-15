import { useState } from 'react';
import { Shuffle, Swords, Sparkles, CheckCircle2, Users, Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS, ELEMENTS } from '../data/characters.js';
import { pickRandomDraftIds } from '../engine/cardDuelEngine.js';
import {
  isSoundMuted,
  toggleSoundMuted,
  playMenuHover,
  playCardHover,
  playCardSelect,
  playCardDrop,
} from '../utils/soundFx.js';

export default function SquadDraft({ onStartDuel }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const toggleCharacter = (id) => {
    playCardSelect();
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleRandomSquad = () => {
    playCardSelect();
    const { playerIds } = pickRandomDraftIds();
    setSelectedIds(playerIds);
  };

  const aiCharacters = CHARACTERS.filter((c) => !selectedIds.includes(c.id));
  const isReady = selectedIds.length === 4;

  return (
    <div className="cyber-duel-bg min-h-[100dvh] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#090d16]/85 p-4 backdrop-blur-md shadow-2xl shadow-purple-950/20 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-fuchsia-400 sm:text-[11px] sm:tracking-[0.28em]">
              // ASTRAL DIVISION • CHAOS CARD DUEL
            </p>
            <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:mt-1 sm:text-3xl">
              Pre-Match Squad Draft (4v4)
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Pilih <span className="font-semibold text-amber-300">4 Karakter</span> dari{' '}
              {CHARACTERS.length} roster (termasuk anomali{' '}
              <span className="font-semibold text-fuchsia-300">Another Dimension</span>). AI
              otomatis memilih 4 karakter dari kandidat sisanya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
              className={`inline-flex touch-manipulation cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 sm:py-2.5 sm:text-sm ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-300 hover:bg-rose-900/60'
                  : 'border-slate-700 bg-slate-800/80 text-cyan-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {muted ? 'Muted' : 'SFX'}
            </button>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={handleRandomSquad}
              className="inline-flex touch-manipulation cursor-pointer items-center gap-1.5 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/15 px-3.5 py-2 text-xs font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25 active:scale-95 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Shuffle className="h-4 w-4" />
              Random Squad
            </button>

            <button
              type="button"
              disabled={!isReady}
              onMouseEnter={() => {
                if (isReady) playMenuHover();
              }}
              onClick={() => {
                if (isReady) {
                  playCardDrop();
                  onStartDuel(selectedIds);
                }
              }}
              className={`inline-flex flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition sm:flex-none sm:px-5 sm:py-2.5 sm:text-sm ${
                isReady
                  ? 'cursor-pointer bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-110 active:scale-95'
                  : 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              <Swords className="h-4 w-4" />
              Mulai Duel ({selectedIds.length}/4)
            </button>
          </div>
        </header>

        {/* Live Squad Comparison Strip */}
        <section className="grid gap-2.5 sm:gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-sky-500/30 bg-slate-900/70 p-3 sm:p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-300 sm:mb-2.5 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Squad Pemain ({selectedIds.length}/4)
              </span>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    setSelectedIds([]);
                  }}
                  className="touch-manipulation cursor-pointer text-[11px] font-semibold text-slate-400 hover:text-white"
                >
                  Reset Pilihan
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {[0, 1, 2, 3].map((slot) => {
                const char = CHARACTERS.find((c) => c.id === selectedIds[slot]);
                return (
                  <div
                    key={slot}
                    className={`flex h-12 flex-col items-center justify-center rounded-lg border px-1.5 text-center sm:h-16 sm:px-2 ${
                      char
                        ? 'border-sky-400/50 bg-sky-950/40 text-white'
                        : 'border-dashed border-slate-700 bg-slate-950/40 text-slate-600'
                    }`}
                  >
                    {char ? (
                      <>
                        <span className="w-full truncate text-[10px] font-bold sm:text-xs">
                          {char.name}
                        </span>
                        <span className="text-[9px] text-sky-300 sm:text-[10px]">
                          {char.element}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] sm:text-[11px]">Slot {slot + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-slate-900/70 p-3 sm:p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-rose-300 sm:mb-2.5 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Squad AI ({isReady ? 'Acak 4 Sisa' : 'Otomatis 4'})
              </span>
              <span className="text-[10px] font-normal text-slate-400 sm:text-[11px]">
                {aiCharacters.length} Kandidat
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className={`flex h-12 flex-col items-center justify-center rounded-lg border px-1.5 text-center sm:h-16 sm:px-2 ${
                    isReady
                      ? 'border-rose-400/45 bg-rose-950/35 text-rose-200'
                      : 'border-dashed border-slate-800 bg-slate-950/40 text-slate-600'
                  }`}
                >
                  <span className="text-[10px] font-bold sm:text-[11px]">
                    {isReady ? 'RANDOM' : `AI #${slot + 1}`}
                  </span>
                  <span className="hidden text-[9px] text-slate-400 sm:inline">
                    {isReady ? 'Saat Duel Mulai' : 'Menunggu'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roster Cards */}
        <section className="grid grid-cols-2 justify-items-center gap-2.5 sm:gap-4 lg:grid-cols-4">
          {CHARACTERS.map((char) => {
            const isSelected = selectedIds.includes(char.id);
            const isAnotherDim = char.origin === 'Another Dimension';
            const el = ELEMENTS[char.element];
            const disabled = !isSelected && selectedIds.length >= 4;

            return (
              <button
                key={char.id}
                type="button"
                disabled={disabled}
                onMouseEnter={() => {
                  if (!disabled) playCardHover();
                }}
                onClick={() => toggleCharacter(char.id)}
                className={`clip-card-chamfer group relative flex w-full max-w-[260px] min-h-[250px] touch-manipulation flex-col justify-between p-[1.5px] text-left transition-transform duration-150 sm:min-h-[340px] ${
                  isSelected
                    ? 'cursor-pointer bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 shadow-xl shadow-amber-500/15 -translate-y-0.5'
                    : disabled
                      ? 'cursor-not-allowed bg-slate-800/70 opacity-45'
                      : isAnotherDim
                        ? 'cursor-pointer bg-gradient-to-br from-fuchsia-500/90 via-purple-600/80 to-fuchsia-400/90 shadow-[0_0_24px_rgba(217,70,239,0.2)] hover:scale-[1.01]'
                        : 'cursor-pointer bg-gradient-to-br from-slate-700/80 via-slate-800 to-slate-700/80 hover:from-fuchsia-400/60 hover:to-cyan-400/50'
                }`}
              >
                <div
                  className={`clip-card-chamfer-inner relative flex h-full w-full flex-col justify-between gap-2 p-2.5 sm:gap-3 sm:p-4 ${
                    isAnotherDim
                      ? 'bg-gradient-to-b from-[#19092b] via-[#0e091b] to-[#080913]'
                      : 'bg-gradient-to-b from-[#0d1220] via-[#090d17] to-[#060810]'
                  }`}
                >
                  <div className="pointer-events-none absolute inset-[3px] border border-white/[0.06]" />
                  {isAnotherDim && (
                    <div className="-mt-0.5 flex items-center justify-between border border-fuchsia-400/55 bg-gradient-to-r from-purple-950/90 via-fuchsia-900/60 to-purple-950/90 px-1.5 py-0.5 sm:-mt-1 sm:px-2">
                      <span className="chaos-glitch-text truncate font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-fuchsia-200 sm:text-[9.5px] sm:tracking-[0.18em]">
                        // OUTER RIFT • ANOTHER DIMENSION
                      </span>
                    </div>
                  )}
                  {/* 1:1 Portrait Artwork with Dark Vignette */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-xs border border-white/10 bg-slate-950">
                    <img
                      src={char.portrait}
                      alt={char.name}
                      className="h-full w-full object-cover object-top"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                    <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between gap-1">
                      <span
                        className={`shrink-0 rounded-xs border px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold backdrop-blur-xs sm:text-[10px] ${el.badgeClass}`}
                      >
                        {char.element}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-xs bg-amber-400 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-slate-950 shadow">
                          <CheckCircle2 className="h-3 w-3" />
                          PICKED
                        </span>
                      )}
                    </div>

                    <div className="pointer-events-none absolute inset-x-2 bottom-1.5">
                      <h3 className="truncate font-display text-xs font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] sm:text-base">
                        {char.name}
                      </h3>
                      <p className="truncate font-mono text-[9px] text-slate-300/90 sm:text-[11px]">
                        {char.title}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 rounded-xs border border-slate-800/80 bg-slate-950/85 p-1.5 text-center font-display text-[10px] sm:gap-2 sm:p-2 sm:text-xs">
                    <div>
                      <span className="block font-mono text-[8px] text-slate-500 sm:text-[9.5px]">HP</span>
                      <span className="font-bold text-emerald-300">{char.maxHp}</span>
                    </div>
                    <div>
                      <span className="block font-mono text-[8px] text-slate-500 sm:text-[9.5px]">ATK</span>
                      <span className="font-bold text-amber-300">{char.baseAtk}</span>
                    </div>
                    <div>
                      <span className="block font-mono text-[8px] text-slate-500 sm:text-[9.5px]">SPD</span>
                      <span className="font-bold text-cyan-300">{char.speed}</span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[10px] leading-snug sm:space-y-1.5 sm:text-xs sm:leading-relaxed">
                    <p className="line-clamp-3 text-slate-300 sm:line-clamp-none">
                      <span className="font-mono font-semibold text-sky-300">PASIF:</span>{' '}
                      {char.passiveDesc}
                    </p>
                    <p className="line-clamp-2 text-fuchsia-200/90 sm:line-clamp-none">
                      <span className="font-mono font-semibold text-amber-300">
                        ULT — {char.ultimate.name}:
                      </span>{' '}
                      {char.ultimate.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
