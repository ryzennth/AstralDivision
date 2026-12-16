import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
  Shuffle,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHARACTERS,
  STARTER_CHARACTER_IDS,
} from '../data/characters.js';
import { pickRandomDraftIds } from '../engine/cardDuelEngine.js';
import {
  isSoundMuted,
  playCardDrop,
  playCardSelect,
  playMenuHover,
  toggleSoundMuted,
} from '../utils/soundFx.js';
import RosterBuilder from './RosterBuilder.jsx';

export default function SquadDraft({
  mode = 'solo',
  roomCode = '',
  playerName = 'Pemain',
  opponentName = 'AI Lawan',
  ownedCharacters = STARTER_CHARACTER_IDS,
  equippedSkins = {},
  ownedSkins = [],
  teamPresets = [],
  initialSelectedIds = [],
  pvpLocalReady = false,
  pvpOpponentReady = false,
  pvpOpponentCount = 0,
  onPvpDraftChange,
  onPvpReadyToggle,
  onSelectSkin,
  onSavePreset,
  onOpenGuide,
  onStartDuel,
  onBackToMenu,
}) {
  const [selectedIds, setSelectedIds] = useState(() =>
    (initialSelectedIds || []).filter((id) => ownedCharacters.includes(id)).slice(0, 4)
  );
  const [aiDifficulty, setAiDifficulty] = useState('normal');
  const [muted, setMuted] = useState(() => isSoundMuted());

  const isPvp = mode === 'pvp';
  const selectionLocked = isPvp && pvpLocalReady;
  const visibleRoster = CHARACTERS.filter(
    (c) => c.isAvailable !== false || ownedCharacters.includes(c.id)
  );
  const ownedAvailableIds = visibleRoster
    .filter((c) => ownedCharacters.includes(c.id))
    .map((c) => c.id);

  const updateSelection = (nextIds) => {
    setSelectedIds(nextIds);
    if (isPvp) {
      onPvpDraftChange?.(nextIds);
    }
  };

  const handleRandomSquad = () => {
    if (selectionLocked) return;
    playCardSelect();
    const { playerIds } = pickRandomDraftIds(ownedAvailableIds);
    updateSelection(playerIds);
  };

  const isReady = selectedIds.length === 4;

  return (
    <div className="cyber-duel-bg flex h-[100dvh] flex-col overflow-hidden px-3 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5 sm:gap-3">
        {/* STICKY TOP DRAFT HEADER */}
        <header className="flex shrink-0 flex-col gap-2.5 rounded-xl border border-white/10 bg-[#111827] p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {onBackToMenu && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onBackToMenu();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-[#0A0E17] px-2.5 py-1 font-mono text-[10px] font-bold text-slate-300 hover:border-white/25 hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" /> Menu
                </button>
              )}
              {onOpenGuide && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenGuide();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/20"
                >
                  <BookOpen className="h-3 w-3" /> Panduan
                </button>
              )}
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
                {isPvp ? `// PVP ROOM: ${roomCode}` : '// SQUAD DRAFT (4v4)'}
              </span>
              {isPvp && (
                <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0A0E17] px-2 py-0.5 font-mono text-[9.5px]">
                  Lawan {opponentName}:{' '}
                  {pvpOpponentReady ? (
                    <strong className="text-emerald-300">READY</strong>
                  ) : (
                    <strong className="inline-flex items-center gap-1 text-amber-300">
                      <Loader2 className="h-2.5 w-2.5 animate-spin" /> {pvpOpponentCount}/4
                    </strong>
                  )}
                </span>
              )}
            </div>
            <h1 className="mt-1 truncate font-display text-lg font-bold text-white sm:text-2xl">
              {isPvp ? `PvP Draft • ${playerName}` : 'Pre-Match Squad Draft'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                  : 'border-white/10 bg-[#0A0E17] text-cyan-300'
              }`}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            {!isPvp && (
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0E17] p-0.5 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setAiDifficulty('normal');
                  }}
                  className={`cursor-pointer rounded-md px-2 py-1 font-bold transition ${
                    aiDifficulty === 'normal'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Normal AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setAiDifficulty('hard');
                  }}
                  className={`cursor-pointer rounded-md px-2 py-1 font-bold transition ${
                    aiDifficulty === 'hard'
                      ? 'bg-rose-500/25 text-rose-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hard AI
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={selectionLocked}
              onMouseEnter={playMenuHover}
              onClick={handleRandomSquad}
              className={`inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0A0E17] px-3 py-1.5 text-xs font-bold text-cyan-200 transition ${
                selectionLocked ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-cyan-400/50'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>

            {isPvp ? (
              <button
                type="button"
                disabled={!isReady}
                onClick={() => {
                  if (isReady) {
                    playCardDrop();
                    onPvpReadyToggle?.(selectedIds, !pvpLocalReady);
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition sm:flex-none sm:text-sm ${
                  !isReady
                    ? 'cursor-not-allowed border border-white/10 bg-[#0A0E17] text-slate-500'
                    : pvpLocalReady
                      ? 'cursor-pointer bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {pvpLocalReady ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> READY! (Batal)
                  </>
                ) : (
                  <>
                    <Swords className="h-4 w-4" /> READY ({selectedIds.length}/4)
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={!isReady}
                onClick={() => {
                  if (isReady) {
                    playCardDrop();
                    onStartDuel(selectedIds, aiDifficulty);
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition sm:flex-none sm:text-sm ${
                  isReady
                    ? 'cursor-pointer bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    : 'cursor-not-allowed border border-white/10 bg-[#0A0E17] text-slate-500'
                }`}
              >
                <Swords className="h-4 w-4" /> Mulai Duel ({selectedIds.length}/4)
              </button>
            )}
          </div>
        </header>

        {/* STICKY SLOTS + PRESETS + SCROLLABLE COLLECTION */}
        <RosterBuilder
          selectedIds={selectedIds}
          ownedCharacters={ownedCharacters}
          equippedSkins={equippedSkins}
          ownedSkins={ownedSkins}
          teamPresets={teamPresets}
          selectionLocked={selectionLocked}
          onChangeSelectedIds={updateSelection}
          onSelectSkin={onSelectSkin}
          onSavePreset={onSavePreset}
        />
      </div>
    </div>
  );
}
