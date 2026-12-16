import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Sparkles,
  Swords,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  ELEMENTS,
  STARTER_CHARACTER_IDS,
  getCharacterById,
} from '../data/characters.js';
import {
  SKINS,
  resolveCharacterVisuals,
  resolveCosmeticRefVisual,
} from '../data/skins.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

const EDIT_PROFILE_TABS = [
  { id: 'showcase', label: 'Showcase', icon: Layers },
  { id: 'avatar', label: 'Avatar', icon: User },
  { id: 'banner', label: 'Banner', icon: ImageIcon },
  { id: 'history', label: 'History', icon: History },
];

const VIEW_PROFILE_TABS = [
  { id: 'showcase', label: 'Showcase', icon: Layers },
  { id: 'history', label: 'History', icon: History },
];

export default function ProfileModal({
  isOpen,
  profile,
  isViewOnly = false,
  loading = false,
  errorMessage = '',
  onSaveCustomization,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('showcase');
  const [historyTab, setHistoryTab] = useState('match'); // 'match' | 'summon'
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('showcase');
    setHistoryTab('match');
    setSaveFeedback('');
  }, [isOpen, profile?.username]);

  if (!isOpen) return null;

  const ownedCharacters = profile?.ownedCharacters || STARTER_CHARACTER_IDS;
  const ownedSkins = profile?.ownedSkins || [];
  const equippedSkins = profile?.equippedSkins || {};
  const wins = Number(profile?.wins || 0);
  const losses = Number(profile?.losses || 0);
  const totalMatches = wins + losses;
  const winrate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  const currentAvatarRef = profile?.profileAvatar || STARTER_CHARACTER_IDS[0];
  const currentBannerRef = profile?.profileBanner || STARTER_CHARACTER_IDS[0];
  const currentShowcaseIds = (
    Array.isArray(profile?.showcaseCharacters) && profile.showcaseCharacters.length > 0
      ? profile.showcaseCharacters
      : STARTER_CHARACTER_IDS
  ).slice(0, 4);

  const avatarVisual = resolveCosmeticRefVisual(currentAvatarRef, 'portrait');
  const bannerVisual = resolveCosmeticRefVisual(currentBannerRef, 'ultimate');

  const ownedCharObjs = ownedCharacters
    .map((id) => getCharacterById(id))
    .filter(Boolean);
  const ownedSkinOptions = SKINS.filter(
    (s) => ownedSkins.includes(s.id) && ownedCharacters.includes(s.characterId)
  );

  const cosmeticOptions = [
    ...ownedCharObjs.map((c) => ({
      refKey: c.id,
      label: c.name,
      subLabel: 'Default',
      portrait: c.portrait,
      fallbackPortrait: c.portrait,
      ultimateArt: c.ultimateArt,
      fallbackUltimateArt: c.ultimateArt,
      ambientColor: c.ambientColor,
      isSkin: false,
    })),
    ...ownedSkinOptions.map((s) => {
      const base = getCharacterById(s.characterId);
      return {
        refKey: `skin:${s.id}`,
        label: base?.name || s.characterId,
        subLabel: s.name,
        portrait: s.portraitUrl,
        fallbackPortrait: base?.portrait,
        ultimateArt: s.ultimateUrl,
        fallbackUltimateArt: base?.ultimateArt,
        ambientColor: base?.ambientColor,
        isSkin: true,
      };
    }),
  ];

  const handleSelectAvatar = (refKey) => {
    if (isViewOnly) return;
    playCardDrop();
    onSaveCustomization?.({
      profileAvatar: refKey,
      profileBanner: currentBannerRef,
      showcaseCharacters: currentShowcaseIds,
    });
    setSaveFeedback('Avatar diperbarui');
  };

  const handleSelectBanner = (refKey) => {
    if (isViewOnly) return;
    playCardDrop();
    onSaveCustomization?.({
      profileAvatar: currentAvatarRef,
      profileBanner: refKey,
      showcaseCharacters: currentShowcaseIds,
    });
    setSaveFeedback('Banner diperbarui');
  };

  const handleToggleShowcaseChar = (charId) => {
    if (isViewOnly || !ownedCharacters.includes(charId)) return;
    playCardSelect();
    let nextShowcase;
    if (currentShowcaseIds.includes(charId)) {
      if (currentShowcaseIds.length <= 1) return;
      nextShowcase = currentShowcaseIds.filter((id) => id !== charId);
    } else if (currentShowcaseIds.length >= 4) {
      nextShowcase = [...currentShowcaseIds.slice(1), charId];
    } else {
      nextShowcase = [...currentShowcaseIds, charId];
    }
    onSaveCustomization?.({
      profileAvatar: currentAvatarRef,
      profileBanner: currentBannerRef,
      showcaseCharacters: nextShowcase,
    });
    setSaveFeedback('Showcase diperbarui');
  };

  const tabs = isViewOnly ? VIEW_PROFILE_TABS : EDIT_PROFILE_TABS;
  const matchHistory = Array.isArray(profile?.matchHistory) ? profile.matchHistory : [];
  const summonHistory = Array.isArray(profile?.summonHistory) ? profile.summonHistory : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-2.5 py-3 backdrop-blur-xs sm:px-6 sm:py-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#182030] shadow-2xl sm:h-[86dvh]"
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-[#0184FF]" />
            <p className="font-mono text-xs text-slate-300">Memuat profil pemain...</p>
          </div>
        ) : errorMessage && !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="font-mono text-xs text-rose-300">{errorMessage}</p>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#111622] px-4 py-2 font-mono text-xs text-white"
            >
              Tutup
            </button>
          </div>
        ) : (
          <>
            {/* STICKY HEADER: 16:9 Banner + 1:1 Avatar */}
            <header className="relative h-32 w-full shrink-0 overflow-hidden border-b border-white/[0.08] bg-[#111622] sm:h-44">
              <CharacterArt
                src={bannerVisual.src}
                fallbackSrc={bannerVisual.fallbackSrc}
                alt={bannerVisual.label}
                name={profile?.username}
                ambientColor={bannerVisual.character?.ambientColor}
                className="h-full w-full object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090C12] via-[#090C12]/55 to-black/25" />

              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {isViewOnly && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#0184FF]/40 bg-[#090C12]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#60B0FF]">
                    <Eye className="h-3 w-3" /> VIEW-ONLY
                  </span>
                )}
                {saveFeedback && !isViewOnly && (
                  <span className="hidden items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-950/90 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 sm:inline-flex">
                    <CheckCircle2 className="h-3 w-3" /> {saveFeedback}
                  </span>
                )}
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onClose();
                  }}
                  className="cursor-pointer rounded-xl border border-white/[0.12] bg-[#090C12]/85 p-1.5 text-slate-200 hover:text-white"
                  aria-label="Tutup Profil"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute bottom-2.5 left-3 right-3 flex items-end gap-3 sm:bottom-3.5 sm:left-5">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-[#0184FF]/80 bg-[#090C12] shadow-lg sm:h-20 sm:w-20">
                  <CharacterArt
                    src={avatarVisual.src}
                    fallbackSrc={avatarVisual.fallbackSrc}
                    alt={profile?.username}
                    name={profile?.username}
                    ambientColor={avatarVisual.character?.ambientColor}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#60B0FF]">
                    Astral Division Operative
                  </p>
                  <h2 className="truncate font-display text-lg font-bold text-white sm:text-2xl">
                    {profile?.username}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#090C12]/90 px-2 py-0.5 text-[#F59E0B]">
                      <Trophy className="h-3 w-3" />
                      {wins}W / {losses}L ({winrate}%)
                    </span>
                    <span className="rounded-md border border-white/[0.08] bg-[#090C12]/90 px-2 py-0.5 text-slate-300">
                      {ownedCharacters.length} Karakter · {ownedSkins.length} Skin
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* STICKY SUB-MENU NAVIGATION TABS (Showcase / Avatar / Banner / History) */}
            <nav
              aria-label="Sub-menu Profil"
              className={`grid shrink-0 gap-1.5 border-b border-white/[0.08] bg-[#111622] p-2 sm:px-5 ${
                isViewOnly ? 'grid-cols-2' : 'grid-cols-4'
              }`}
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setActiveTab(tab.id);
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition sm:text-xs ${
                      active
                        ? 'border-[#0184FF]/60 bg-[#182030] text-white'
                        : 'border-transparent bg-[#090C12]/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#0184FF]' : ''}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: AVATAR (1:1) */}
            {activeTab === 'avatar' && !isViewOnly && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#111622] px-4 py-2.5 sm:px-5">
                  <p className="font-mono text-[10.5px] font-bold text-slate-300 tabular-nums">
                    Pilih Foto Profil (1:1) dari {cosmeticOptions.length} karakter & Alt Skin dimiliki
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                    {cosmeticOptions.map((opt) => {
                      const selected = currentAvatarRef === opt.refKey;
                      return (
                        <button
                          key={`av-${opt.refKey}`}
                          type="button"
                          onClick={() => handleSelectAvatar(opt.refKey)}
                          className={`cursor-pointer overflow-hidden rounded-xl border p-1.5 text-left transition ${
                            selected
                              ? 'border-[#0184FF] bg-[#182030]'
                              : 'border-white/[0.08] bg-[#111622] hover:border-white/25'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/[0.08] bg-[#090C12]">
                            <CharacterArt
                              src={opt.portrait}
                              fallbackSrc={opt.fallbackPortrait}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                            />
                            {selected && (
                              <span className="absolute left-1 top-1 rounded bg-[#0184FF] px-1 font-mono text-[7.5px] font-black text-white">
                                AKTIF
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute bottom-1 right-1 rounded bg-[#F59E0B] px-1 font-mono text-[7px] font-black text-slate-950">
                                SKIN
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate font-display text-[11px] font-bold text-white">
                            {opt.label}
                          </p>
                          <p className="truncate font-mono text-[8.5px] text-slate-400">
                            {opt.subLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: BANNER (16:9) */}
            {activeTab === 'banner' && !isViewOnly && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#111622] px-4 py-2.5 sm:px-5">
                  <p className="font-mono text-[10.5px] font-bold text-slate-300">
                    Pilih Latar Header Profil (16:9) dari Ultimate Cut-in dimiliki
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                    {cosmeticOptions.map((opt) => {
                      const selected = currentBannerRef === opt.refKey;
                      return (
                        <button
                          key={`bn-${opt.refKey}`}
                          type="button"
                          onClick={() => handleSelectBanner(opt.refKey)}
                          className={`cursor-pointer overflow-hidden rounded-xl border p-2 text-left transition ${
                            selected
                              ? 'border-[#F59E0B] bg-[#182030]'
                              : 'border-white/[0.08] bg-[#111622] hover:border-white/25'
                          }`}
                        >
                          <div className="relative aspect-video overflow-hidden rounded-lg border border-white/[0.08] bg-[#090C12]">
                            <CharacterArt
                              src={opt.ultimateArt}
                              fallbackSrc={opt.fallbackUltimateArt}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                              className="h-full w-full object-cover object-center"
                            />
                            {selected && (
                              <span className="absolute left-1.5 top-1.5 rounded bg-[#F59E0B] px-1.5 py-0.5 font-mono text-[8px] font-black text-slate-950">
                                AKTIF
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute right-1.5 top-1.5 rounded bg-[#0184FF] px-1.5 py-0.5 font-mono text-[7.5px] font-bold text-white">
                                ALT
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate font-display text-xs font-bold text-white">
                            {opt.label}
                          </p>
                          <p className="truncate font-mono text-[9.5px] text-slate-400">
                            {opt.subLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SHOWCASE (4-SLOT PAJANGAN) */}
            {activeTab === 'showcase' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12]">
                {/* Sticky 4-Slot Showcase Preview */}
                <section className="shrink-0 border-b border-white/[0.08] bg-[#111622] p-3 sm:px-5 sm:py-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B] tabular-nums">
                      Pajangan Karakter Favorit · {currentShowcaseIds.length}/4
                    </p>
                    {!isViewOnly && (
                      <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                        Ketuk karakter di bawah · Alt Skin tampil otomatis
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {[0, 1, 2, 3].map((slotIdx) => {
                      const charId = currentShowcaseIds[slotIdx];
                      const char = charId ? getCharacterById(charId) : null;
                      if (!char) {
                        return (
                          <div
                            key={slotIdx}
                            className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#090C12] font-mono text-[10px] text-slate-600"
                          >
                            Slot 0{slotIdx + 1}
                          </div>
                        );
                      }
                      const visuals = resolveCharacterVisuals(char, equippedSkins);
                      const el = ELEMENTS[char.element];
                      return (
                        <div
                          key={`${char.id}-${slotIdx}`}
                          className={`overflow-hidden rounded-xl border p-1.5 ${
                            visuals.isAltSkin
                              ? 'border-[#F59E0B]/55 bg-[#182030]'
                              : 'border-white/[0.08] bg-[#090C12]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-lg border border-white/[0.08]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                            />
                            <span
                              className={`absolute left-1 top-1 rounded border px-1 font-mono text-[7px] font-bold ${el.badgeClass}`}
                            >
                              {char.element}
                            </span>
                            {visuals.isAltSkin && (
                              <span className="absolute bottom-1 left-1 rounded bg-[#F59E0B] px-1 font-mono text-[6.5px] font-black text-slate-950">
                                ALT
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-white sm:text-xs">
                            {char.name.split(' ')[0]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Scrollable Showcase Picker (Editable only) */}
                {!isViewOnly ? (
                  <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                      {ownedCharObjs.map((char) => {
                        const slotPos = currentShowcaseIds.indexOf(char.id);
                        const picked = slotPos !== -1;
                        const visuals = resolveCharacterVisuals(char, equippedSkins);
                        return (
                          <button
                            key={`sc-${char.id}`}
                            type="button"
                            onClick={() => handleToggleShowcaseChar(char.id)}
                            className={`cursor-pointer overflow-hidden rounded-xl border p-1.5 text-left transition ${
                              picked
                                ? 'border-[#F59E0B] bg-[#182030]'
                                : 'border-white/[0.08] bg-[#111622] hover:border-white/25'
                            }`}
                          >
                            <div className="relative aspect-square overflow-hidden rounded-lg border border-white/[0.08] bg-[#090C12]">
                              <CharacterArt
                                src={visuals.portrait}
                                fallbackSrc={visuals.fallbackPortrait}
                                alt={char.name}
                                name={char.name}
                                ambientColor={char.ambientColor}
                              />
                              {picked && (
                                <span className="absolute right-1 top-1 rounded bg-[#F59E0B] px-1.5 font-mono text-[8px] font-black tabular-nums text-slate-950">
                                  0{slotPos + 1}
                                </span>
                              )}
                              {visuals.isAltSkin && (
                                <span className="absolute bottom-1 left-1 rounded bg-[#0184FF] px-1 font-mono text-[6.5px] font-black text-white">
                                  ALT
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-white">
                              {char.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 items-center justify-center p-4 text-center font-mono text-xs text-slate-500">
                    Menampilkan pajangan karakter {profile?.username}.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: HISTORY (MATCH & SUMMON) */}
            {activeTab === 'history' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#111622] px-4 py-2.5 sm:px-5">
                  <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#090C12] p-1 font-mono text-xs tabular-nums">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('match');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-bold transition ${
                        historyTab === 'match'
                          ? 'bg-[#182030] text-white border border-[#0184FF]/50'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5 text-[#0184FF]" />
                      Match ({matchHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('summon');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-bold transition ${
                        historyTab === 'summon'
                          ? 'bg-[#182030] text-white border border-[#F59E0B]/50'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                      Summon ({summonHistory.length})
                    </button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  {historyTab === 'match' ? (
                    matchHistory.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#111622] px-4 py-8 text-center font-mono text-xs text-slate-400">
                        Belum ada riwayat duel tercatat.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {matchHistory.map((m) => {
                          const isWin = m.result === 'WIN';
                          const isDraw = m.result === 'DRAW';
                          return (
                            <div
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#111622] p-3"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-black ${
                                      isWin
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : isDraw
                                          ? 'bg-slate-700 text-slate-200'
                                          : 'bg-rose-500/20 text-rose-300'
                                    }`}
                                  >
                                    {m.result}
                                  </span>
                                  <span className="rounded-md border border-white/[0.08] bg-[#090C12] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#60B0FF]">
                                    {m.mode === 'pvp'
                                      ? 'PvP REALTIME'
                                      : m.aiDifficulty === 'hard'
                                        ? 'HARD AI'
                                        : 'VS AI'}
                                  </span>
                                  <span className="font-display text-sm font-bold text-white">
                                    vs {m.opponentName || 'Enemy'}
                                  </span>
                                </div>
                                <p className="font-mono text-[10px] tabular-nums text-slate-400">
                                  Ronde {m.rounds || 1}
                                  {m.shardsEarned > 0 ? ` · +${m.shardsEarned} Shard` : ''}
                                  {m.playedAt
                                    ? ` · ${new Date(m.playedAt).toLocaleDateString('id-ID')}`
                                    : ''}
                                </p>
                              </div>

                              {Array.isArray(m.playerTeamIds) && m.playerTeamIds.length > 0 && (
                                <div className="flex items-center gap-1">
                                  {m.playerTeamIds.slice(0, 4).map((cid, idx) => {
                                    const char = getCharacterById(cid);
                                    const vis = resolveCharacterVisuals(char, equippedSkins);
                                    return (
                                      <div
                                        key={`${m.id}-${cid}-${idx}`}
                                        title={char?.name || cid}
                                        className="h-9 w-9 overflow-hidden rounded-lg border border-white/[0.08] bg-[#090C12]"
                                      >
                                        <CharacterArt
                                          src={vis.portrait}
                                          fallbackSrc={vis.fallbackPortrait}
                                          alt={char?.name || cid}
                                          name={char?.name || cid}
                                          ambientColor={char?.ambientColor}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : summonHistory.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#111622] px-4 py-8 text-center font-mono text-xs text-slate-400">
                      Belum ada riwayat Summon.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {summonHistory.map((item) => {
                        const isS = item.rarity === 'S';
                        return (
                          <div
                            key={item.id}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                              isS
                                ? 'border-[#F59E0B]/50 bg-[#182030]'
                                : 'border-white/[0.08] bg-[#111622]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-black ${
                                  isS
                                    ? 'bg-[#F59E0B] text-slate-950'
                                    : item.rarity === 'A'
                                      ? 'bg-[#0184FF]/20 text-[#60B0FF]'
                                      : 'bg-[#090C12] text-slate-400'
                                }`}
                              >
                                {item.rarity}-RANK
                              </span>
                              <span className="font-display text-xs font-bold text-white sm:text-sm">
                                {item.name}
                              </span>
                              {item.isNew && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                                  NEW
                                </span>
                              )}
                              {item.isDuplicate && (
                                <span className="rounded bg-[#0184FF]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#60B0FF]">
                                  +320 SHARD
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-slate-400">
                              {item.bannerName} · {item.ticketType === 'paid' ? 'Paid' : 'F2P'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
