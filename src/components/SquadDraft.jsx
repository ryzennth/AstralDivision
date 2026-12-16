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
  opponentName = 'Enemy',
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
    <div className="cyber-duel-bg roster-no-select select-none flex h-[100dvh] flex-col overflow-hidden px-3 py-2.5 text-[#ECEEF2] sm:px-5 sm:py-4">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5">
        <header className="flex shrink-0 flex-col gap-2.5 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1 font-mono text-[10px] font-bold text-[#9499A6] hover:bg-[#23262E] hover:text-[#ECEEF2]"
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2.5 py-1 font-mono text-[10px] font-bold text-[#5B8FB9] hover:bg-[#23262E]"
                >
                  <BookOpen className="h-3 w-3" /> Panduan
                </button>
              )}
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
                {isPvp ? `PvP Room · ${roomCode}` : 'Squad Draft · 4v4'}
              </span>
              {isPvp && (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-2 py-0.5 font-mono text-[9.5px] tabular-nums text-[#9499A6]">
                  {opponentName}:{' '}
                  {pvpOpponentReady ? (
                    <strong className="text-[#6BA384]">READY</strong>
                  ) : (
                    <strong className="inline-flex items-center gap-1 text-[#C8A97E]">
                      <Loader2 className="h-2.5 w-2.5 animate-spin" /> {pvpOpponentCount}/4
                    </strong>
                  )}
                </span>
              )}
            </div>
            <h1 className="mt-1 truncate font-display text-lg font-bold text-[#ECEEF2] sm:text-xl">
              {isPvp ? `PvP Draft · ${playerName}` : 'Persiapan Tim Duel'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[4px] border px-2.5 py-1.5 text-xs font-bold transition ${
                muted
                  ? 'border-[#C76D6D]/45 bg-[#C76D6D]/10 text-[#C76D6D]'
                  : 'border-white/[0.08] bg-[#121316] text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            {!isPvp && (
              <div className="inline-flex rounded-[4px] border border-white/[0.08] bg-[#121316] p-0.5 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setAiDifficulty('normal');
                  }}
                  className={`cursor-pointer rounded-[2px] px-2.5 py-1 font-bold transition ${
                    aiDifficulty === 'normal'
                      ? 'border border-[#5B8FB9]/55 bg-[#23262E] text-[#ECEEF2]'
                      : 'text-[#9499A6] hover:text-[#ECEEF2]'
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
                  className={`cursor-pointer rounded-[2px] px-2.5 py-1 font-bold transition ${
                    aiDifficulty === 'hard'
                      ? 'border border-[#C76D6D]/55 bg-[#23262E] text-[#C76D6D]'
                      : 'text-[#9499A6] hover:text-[#ECEEF2]'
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
              className={`inline-flex items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#121316] px-3 py-1.5 text-xs font-bold text-[#ECEEF2] transition ${
                selectionLocked ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-[#5B8FB9]/60 hover:bg-[#23262E]'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5 text-[#5B8FB9]" />
              <span>Acak</span>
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
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider tabular-nums transition sm:flex-none sm:text-sm ${
                  !isReady
                    ? 'cursor-not-allowed border border-white/[0.08] bg-[#121316] text-[#9499A6]/50'
                    : pvpLocalReady
                      ? 'cursor-pointer bg-[#6BA384] text-[#121316] hover:opacity-90'
                      : 'cursor-pointer bg-[#5B8FB9] text-[#121316] hover:bg-[#6d9ec5]'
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
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider tabular-nums transition sm:flex-none sm:text-sm ${
                  isReady
                    ? 'cursor-pointer bg-[#5B8FB9] text-[#121316] hover:bg-[#6d9ec5]'
                    : 'cursor-not-allowed border border-white/[0.08] bg-[#121316] text-[#9499A6]/50'
                }`}
              >
                <Swords className="h-4 w-4" /> Mulai Duel ({selectedIds.length}/4)
              </button>
            )}
          </div>
        </header>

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
