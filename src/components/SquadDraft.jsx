import { useEffect, useState } from 'react';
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
  playSfx,
  subscribeSoundMuted,
  toggleSoundMuted,
} from '../lib/sfx.js';
import {
  playCardDrop,
  playCardSelect,
  playMenuHover,
} from '../utils/soundFx.js';
import LineupBuilder from './LineupBuilder.jsx';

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
  const [draftWarning, setDraftWarning] = useState('');
  const [muted, setMuted] = useState(() => isSoundMuted());

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);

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
    if (nextIds.length > 0) setDraftWarning('');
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

  const isReady = selectedIds.length >= 1;

  return (
    <div className="cyber-duel-bg roster-no-select select-none flex h-[100dvh] w-screen flex-col overflow-hidden px-3 py-2.5 text-[var(--text-primary)] sm:px-5 sm:py-4">
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5">
        <header className="flex shrink-0 flex-col gap-2.5 rounded-[4px] bg-[var(--bg-surface)] p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {onBackToMenu && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onBackToMenu();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Menu
                </button>
              )}
              {onOpenGuide && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playSfx('modal_open');
                    onOpenGuide();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1 text-[13px] font-medium text-[var(--accent-astral)] hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Panduan
                </button>
              )}
              <span className="text-[13px] text-[var(--text-secondary)]">
                {isPvp ? `PvP Room · ${roomCode}` : 'Lineup Draft · 4v4'}
              </span>
              {isPvp && (
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[12px] tabular-nums text-[var(--text-secondary)]">
                  {opponentName}:{' '}
                  {pvpOpponentReady ? (
                    <strong className="text-[var(--accent-sage)]">Siap</strong>
                  ) : (
                    <strong className="inline-flex items-center gap-1 text-[var(--accent-gold)]">
                      <Loader2 className="h-2.5 w-2.5 animate-spin" /> {pvpOpponentCount}/4
                    </strong>
                  )}
                </span>
              )}
            </div>
            <h1 className="mt-1.5 truncate font-display text-[22px] font-bold text-[var(--text-primary)] sm:text-[26px]">
              {isPvp ? `PvP Lineup · ${playerName}` : 'Persiapan Lineup Duel'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[4px] px-2.5 py-1.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                muted
                  ? 'bg-[var(--accent-coral)]/12 text-[var(--accent-coral)]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            {!isPvp && (
              <div className="inline-flex rounded-[4px] bg-[var(--bg-canvas)] p-1 text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setAiDifficulty('normal');
                  }}
                  className={`cursor-pointer rounded-[3px] px-2.5 py-1 font-semibold transition ${
                    aiDifficulty === 'normal'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  className={`cursor-pointer rounded-[3px] px-2.5 py-1 font-semibold transition ${
                    aiDifficulty === 'hard'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-coral)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              className={`inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-primary)] transition active:scale-[0.97] ${
                selectionLocked ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
              <span>Acak</span>
            </button>

            {isPvp ? (
              <button
                type="button"
                onClick={() => {
                  if (!isReady) {
                    setDraftWarning('Pilih minimal 1 karakter sebelum bertarung');
                    return;
                  }
                  setDraftWarning('');
                  playCardDrop();
                  onPvpReadyToggle?.(selectedIds, !pvpLocalReady);
                }}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-4 py-2 font-display text-[14px] font-bold tabular-nums transition active:scale-[0.97] sm:flex-none ${
                  !isReady
                    ? 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-75'
                    : pvpLocalReady
                      ? 'bg-[var(--accent-sage)] text-[#111317] hover:opacity-90'
                      : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                }`}
              >
                {pvpLocalReady ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Ready (Batal)
                  </>
                ) : (
                  <>
                    <Swords className="h-4 w-4" /> Ready ({selectedIds.length}/4)
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!isReady) {
                    setDraftWarning('Pilih minimal 1 karakter sebelum bertarung');
                    return;
                  }
                  setDraftWarning('');
                  playCardDrop();
                  onStartDuel(selectedIds, aiDifficulty);
                }}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-4 py-2 font-display text-[14px] font-bold tabular-nums transition active:scale-[0.97] sm:flex-none ${
                  isReady
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-75'
                }`}
              >
                <Swords className="h-4 w-4" /> Mulai Duel ({selectedIds.length}/4)
              </button>
            )}
          </div>
        </header>

        <LineupBuilder
          selectedIds={selectedIds}
          ownedCharacters={ownedCharacters}
          equippedSkins={equippedSkins}
          ownedSkins={ownedSkins}
          teamPresets={teamPresets}
          selectionLocked={selectionLocked}
          validationWarning={draftWarning}
          onChangeSelectedIds={updateSelection}
          onSelectSkin={onSelectSkin}
          onSavePreset={onSavePreset}
        />
      </div>
    </div>
  );
}
