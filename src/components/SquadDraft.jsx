import { useState } from 'react';
import {
  Shuffle,
  Swords,
  Sparkles,
  CheckCircle2,
  Users,
  Volume2,
  VolumeX,
  ArrowLeft,
  Loader2,
  Lock,
  BookOpen,
} from 'lucide-react';
import {
  CHARACTERS,
  ELEMENTS,
  STARTER_CHARACTER_IDS,
  getCharacterObtainLabel,
} from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { pickRandomDraftIds } from '../engine/cardDuelEngine.js';
import {
  isSoundMuted,
  toggleSoundMuted,
  playMenuHover,
  playCardHover,
  playCardSelect,
  playCardDrop,
} from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

export default function SquadDraft({
  mode = 'solo',
  roomCode = '',
  playerName = 'Pemain',
  opponentName = 'AI Lawan',
  ownedCharacters = STARTER_CHARACTER_IDS,
  equippedSkins = {},
  initialSelectedIds = [],
  pvpLocalReady = false,
  pvpOpponentReady = false,
  pvpOpponentCount = 0,
  onPvpDraftChange,
  onPvpReadyToggle,
  onOpenGuide,
  onStartDuel,
  onBackToMenu,
}) {
  const [selectedIds, setSelectedIds] = useState(() =>
    (initialSelectedIds || []).filter((id) => ownedCharacters.includes(id)).slice(0, 4)
  );
  const [aiDifficulty, setAiDifficulty] = useState('normal'); // 'normal' | 'hard'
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

  const toggleCharacter = (id) => {
    if (selectionLocked || !ownedCharacters.includes(id)) return;
    playCardSelect();
    const nextIds = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : selectedIds.length >= 4
        ? selectedIds
        : [...selectedIds, id];
    updateSelection(nextIds);
  };

  const handleRandomSquad = () => {
    if (selectionLocked) return;
    playCardSelect();
    const { playerIds } = pickRandomDraftIds(ownedAvailableIds);
    updateSelection(playerIds);
  };

  const aiCharacters = visibleRoster.filter((c) => !selectedIds.includes(c.id));
  const isReady = selectedIds.length === 4;

  return (
    <div className="cyber-duel-bg min-h-[100dvh] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
        {/* Header */}
        <header className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#111827] p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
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
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-400 sm:text-[11px]">
                {isPvp
                  ? `// PVP ROOM: ${roomCode}`
                  : '// ASTRAL DIVISION • SQUAD DRAFT'}
              </p>
            </div>
            <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-3xl">
              {isPvp ? 'PvP Squad Draft (4v4)' : 'Pre-Match Squad Draft (4v4)'}
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {isPvp ? (
                <>
                  Pilih <span className="font-semibold text-amber-300">4 Karakter</span> lalu
                  tekan <span className="font-semibold text-emerald-300">READY</span>. Duel
                  dimulai saat kedua pemain siap.
                </>
              ) : (
                <>
                  Pilih <span className="font-semibold text-amber-300">4 Karakter</span> yang kamu miliki dari{' '}
                  {visibleRoster.length} roster aktif (menang VS AI = <span className="font-semibold text-cyan-300">+100 Shard</span>, menang PvP = <span className="font-semibold text-amber-300">+135 Shard</span>).
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
              className={`inline-flex touch-manipulation cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition sm:py-2.5 sm:text-sm ${
                muted
                  ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                  : 'border-white/10 bg-[#0A0E17] text-cyan-300 hover:border-white/25'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {muted ? 'Muted' : 'SFX'}
            </button>

            {!isPvp && (
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0E17] p-0.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setAiDifficulty('normal');
                  }}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 font-bold transition ${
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
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 font-bold transition ${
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
              className={`inline-flex touch-manipulation items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0E17] px-3.5 py-2 text-xs font-bold text-cyan-200 transition sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                selectionLocked ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-cyan-400/50'
              }`}
            >
              <Shuffle className="h-4 w-4" />
              Random Squad
            </button>

            {isPvp ? (
              <button
                type="button"
                disabled={!isReady}
                onMouseEnter={() => {
                  if (isReady) playMenuHover();
                }}
                onClick={() => {
                  if (isReady) {
                    playCardDrop();
                    onPvpReadyToggle?.(selectedIds, !pvpLocalReady);
                  }
                }}
                className={`inline-flex flex-1 touch-manipulation items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition sm:flex-none sm:px-5 sm:py-2.5 sm:text-sm ${
                  !isReady
                    ? 'cursor-not-allowed border border-white/10 bg-[#0A0E17] text-slate-500'
                    : pvpLocalReady
                      ? 'cursor-pointer border border-emerald-400 bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {pvpLocalReady ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    READY! (Klik Batal)
                  </>
                ) : (
                  <>
                    <Swords className="h-4 w-4" />
                    READY ({selectedIds.length}/4)
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={!isReady}
                onMouseEnter={() => {
                  if (isReady) playMenuHover();
                }}
                onClick={() => {
                  if (isReady) {
                    playCardDrop();
                    onStartDuel(selectedIds, aiDifficulty);
                  }
                }}
                className={`inline-flex flex-1 touch-manipulation items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition sm:flex-none sm:px-5 sm:py-2.5 sm:text-sm ${
                  isReady
                    ? 'cursor-pointer bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    : 'cursor-not-allowed border border-white/10 bg-[#0A0E17] text-slate-500'
                }`}
              >
                <Swords className="h-4 w-4" />
                Mulai Duel ({selectedIds.length}/4)
              </button>
            )}
          </div>
        </header>

        {/* Live Squad Comparison Strip */}
        <section className="grid gap-2.5 sm:gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-sky-500/30 bg-slate-900/70 p-3 sm:p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-300 sm:mb-2.5 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {isPvp ? playerName : 'Squad Pemain'} ({selectedIds.length}/4)
              </span>
              {selectedIds.length > 0 && !selectionLocked && (
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    updateSelection([]);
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
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />{' '}
                {isPvp ? `Lawan: ${opponentName}` : `Squad AI (${isReady ? 'Acak 4 Sisa' : 'Otomatis 4'})`}
              </span>
              <span className="text-[10px] font-normal text-slate-400 sm:text-[11px]">
                {isPvp ? (
                  pvpOpponentReady ? (
                    <span className="font-bold text-emerald-300">READY!</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Loader2 className="h-3 w-3 animate-spin" /> Memilih ({pvpOpponentCount}/4)
                    </span>
                  )
                ) : (
                  `${aiCharacters.length} Kandidat`
                )}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className={`flex h-12 flex-col items-center justify-center rounded-lg border px-1.5 text-center sm:h-16 sm:px-2 ${
                    isPvp
                      ? pvpOpponentReady || slot < pvpOpponentCount
                        ? 'border-emerald-400/50 bg-emerald-950/35 text-emerald-200'
                        : 'border-dashed border-slate-800 bg-slate-950/40 text-slate-600'
                      : isReady
                        ? 'border-rose-400/45 bg-rose-950/35 text-rose-200'
                        : 'border-dashed border-slate-800 bg-slate-950/40 text-slate-600'
                  }`}
                >
                  <span className="text-[10px] font-bold sm:text-[11px]">
                    {isPvp
                      ? pvpOpponentReady
                        ? 'READY'
                        : slot < pvpOpponentCount
                          ? 'PICKED'
                          : `#${slot + 1}`
                      : isReady
                        ? 'RANDOM'
                        : `AI #${slot + 1}`}
                  </span>
                  <span className="hidden text-[9px] text-slate-400 sm:inline">
                    {isPvp
                      ? pvpOpponentReady
                        ? 'Terkunci'
                        : 'Drafting'
                      : isReady
                        ? 'Saat Duel Mulai'
                        : 'Menunggu'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roster Cards */}
        <section className="grid grid-cols-2 justify-items-center gap-2.5 sm:gap-4 lg:grid-cols-4">
          {visibleRoster.map((char) => {
            const isOwned = ownedCharacters.includes(char.id);
            const isSelected = selectedIds.includes(char.id);
            const isLimitedBannerChar =
              char.pool === 'limited' ||
              char.origin === 'Outer Rift' ||
              char.origin === 'Another Dimension';
            const el = ELEMENTS[char.element];
            const visuals = resolveCharacterVisuals(char, equippedSkins);
            const obtainLabel = getCharacterObtainLabel(char);
            const disabled =
              !isOwned || selectionLocked || (!isSelected && selectedIds.length >= 4);

            return (
              <button
                key={char.id}
                type="button"
                disabled={disabled}
                onMouseEnter={() => {
                  if (!disabled) playCardHover();
                }}
                onClick={() => toggleCharacter(char.id)}
                className={`relative flex w-full max-w-[260px] min-h-[250px] touch-manipulation flex-col justify-between rounded-xl border p-2.5 text-left transition duration-150 sm:min-h-[340px] sm:p-3.5 ${
                  isSelected
                    ? 'cursor-pointer border-amber-400 bg-[#171E2E] -translate-y-0.5'
                    : !isOwned
                      ? 'cursor-not-allowed border-white/5 bg-[#0A0E17]/80 opacity-75'
                      : disabled
                        ? 'cursor-not-allowed border-white/10 bg-[#111827] opacity-45'
                        : isLimitedBannerChar
                          ? 'cursor-pointer border-amber-400/35 bg-[#111827] hover:border-amber-400/70'
                          : 'cursor-pointer border-white/10 bg-[#111827] hover:border-cyan-400/50'
                }`}
              >
                <div className="relative flex h-full w-full flex-col justify-between gap-2 sm:gap-2.5">
                  {isLimitedBannerChar && (
                    <div className="flex items-center justify-between rounded border border-amber-400/35 bg-amber-500/10 px-2 py-0.5">
                      <span className="truncate font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-amber-300 sm:text-[9.5px]">
                        // {(char.origin || 'ASTRAL DIVISION').toUpperCase()} • S-LIMITED
                      </span>
                    </div>
                  )}
                  {/* 1:1 Portrait Artwork with Dark Vignette */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-xs border border-white/10 bg-slate-950">
                    <CharacterArt
                      src={visuals.portrait}
                      fallbackSrc={visuals.fallbackPortrait}
                      alt={char.name}
                      name={char.name}
                      ambientColor={char.ambientColor}
                      className={`h-full w-full object-cover object-top ${
                        !isOwned ? 'grayscale contrast-75 brightness-75' : ''
                      }`}
                    />
                    {visuals.isAltSkin && isOwned && (
                      <span className="absolute right-1.5 bottom-7 z-10 rounded bg-rose-500/90 px-1.5 py-0 font-mono text-[7.5px] font-black text-white">
                        SKIN AKTIF
                      </span>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                    {!isOwned && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-950/55 p-2 text-center backdrop-blur-[1px]">
                        <span className="inline-flex items-center gap-1 rounded-xs border border-amber-400/60 bg-slate-950/90 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                          <Lock className="h-3 w-3" /> TERKUNCI
                        </span>
                        <span className="rounded-xs border border-fuchsia-400/50 bg-fuchsia-950/85 px-1.5 py-0.5 font-mono text-[8px] font-bold text-fuchsia-200 sm:text-[9px]">
                          {obtainLabel}
                        </span>
                      </div>
                    )}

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
