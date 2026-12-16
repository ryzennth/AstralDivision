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
import { fetchSummonHistory } from '../lib/supabase.js';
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
  const [historyTab, setHistoryTab] = useState('match');
  const [saveFeedback, setSaveFeedback] = useState('');
  const [remoteSummonHistory, setRemoteSummonHistory] = useState(null);
  const [loadingSummonHistory, setLoadingSummonHistory] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('showcase');
    setHistoryTab('match');
    setSaveFeedback('');
    setRemoteSummonHistory(null);
  }, [isOpen, profile?.username]);

  useEffect(() => {
    if (!isOpen || !profile?.username || activeTab !== 'history') return;
    let active = true;
    setLoadingSummonHistory(true);
    fetchSummonHistory(profile.username, profile?.summonHistory || []).then((res) => {
      if (!active) return;
      setRemoteSummonHistory(res.history || []);
      setLoadingSummonHistory(false);
    });
    return () => {
      active = false;
    };
  }, [isOpen, profile?.username, activeTab, profile?.summonHistory]);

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
  const localSummonHistory = Array.isArray(profile?.summonHistory) ? profile.summonHistory : [];
  const summonHistory = Array.isArray(remoteSummonHistory)
    ? remoteSummonHistory
    : localSummonHistory;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-2.5 py-3 backdrop-blur-xs sm:px-6 sm:py-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#23262E] shadow-2xl sm:h-[86dvh]"
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#1A1C21]">
            <Loader2 className="h-7 w-7 animate-spin text-[#5B8FB9]" />
            <p className="font-mono text-xs text-[#9499A6]">Memuat profil pemain...</p>
          </div>
        ) : errorMessage && !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#1A1C21] p-6 text-center">
            <p className="font-mono text-xs text-[#C76D6D]">{errorMessage}</p>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] px-4 py-2 font-mono text-xs text-[#ECEEF2]"
            >
              Tutup
            </button>
          </div>
        ) : (
          <>
            {/* STICKY HEADER: 16:9 Banner + 1:1 Avatar */}
            <header className="relative h-32 w-full shrink-0 overflow-hidden border-b border-white/[0.08] bg-[#1A1C21] sm:h-44">
              <CharacterArt
                src={bannerVisual.src}
                fallbackSrc={bannerVisual.fallbackSrc}
                alt={bannerVisual.label}
                name={profile?.username}
                ambientColor={bannerVisual.character?.ambientColor}
                className="h-full w-full object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-[#121316]/50" />

              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {isViewOnly && (
                  <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#5B8FB9]/45 bg-[#121316]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#5B8FB9]">
                    <Eye className="h-3 w-3" /> VIEW-ONLY
                  </span>
                )}
                {saveFeedback && !isViewOnly && (
                  <span className="hidden items-center gap-1 rounded-[4px] border border-[#6BA384]/45 bg-[#121316]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#6BA384] sm:inline-flex">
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
                  className="cursor-pointer rounded-[4px] border border-white/[0.12] bg-[#121316]/90 p-1.5 text-[#ECEEF2] hover:bg-[#23262E]"
                  aria-label="Tutup Profil"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 border-t border-white/[0.08] bg-[#121316]/85 px-3 py-2.5 sm:px-5 sm:py-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[4px] border border-[#5B8FB9]/70 bg-[#121316] sm:h-16 sm:w-16">
                  <CharacterArt
                    src={avatarVisual.src}
                    fallbackSrc={avatarVisual.fallbackSrc}
                    alt={profile?.username}
                    name={profile?.username}
                    ambientColor={avatarVisual.character?.ambientColor}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5B8FB9]">
                    Astral Division Operative
                  </p>
                  <h2 className="truncate font-display text-lg font-bold text-[#ECEEF2] sm:text-xl">
                    {profile?.username}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2 py-0.5 text-[#C8A97E]">
                      <Trophy className="h-3 w-3" />
                      {wins}W / {losses}L ({winrate}%)
                    </span>
                    <span className="rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-2 py-0.5 text-[#9499A6]">
                      {ownedCharacters.length} Karakter · {ownedSkins.length} Skin
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* STICKY SUB-MENU NAVIGATION TABS */}
            <nav
              aria-label="Sub-menu Profil"
              className={`grid shrink-0 gap-1.5 border-b border-white/[0.08] bg-[#1A1C21] p-2 sm:px-5 ${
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
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border px-2 py-2 font-display text-[11px] font-bold uppercase tracking-wider transition sm:text-xs ${
                      active
                        ? 'border-[#5B8FB9]/65 bg-[#23262E] text-[#ECEEF2]'
                        : 'border-transparent bg-[#121316]/60 text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#5B8FB9]' : ''}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: AVATAR */}
            {activeTab === 'avatar' && !isViewOnly && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#121316]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#1A1C21] px-4 py-2.5 sm:px-5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] tabular-nums text-[#9499A6]">
                    Pilih Foto Profil (1:1) · {cosmeticOptions.length} Opsi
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
                          className={`cursor-pointer overflow-hidden rounded-[4px] border p-1.5 text-left transition ${
                            selected
                              ? 'border-[#5B8FB9] bg-[#23262E]'
                              : 'border-white/[0.08] bg-[#1A1C21] hover:border-white/20 hover:bg-[#23262E]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316]">
                            <CharacterArt
                              src={opt.portrait}
                              fallbackSrc={opt.fallbackPortrait}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                            />
                            {selected && (
                              <span className="absolute left-1 top-1 rounded-[2px] bg-[#5B8FB9] px-1 font-mono text-[7.5px] font-bold text-[#121316]">
                                AKTIF
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute bottom-1 right-1 rounded-[2px] bg-[#C8A97E] px-1 font-mono text-[7px] font-bold text-[#121316]">
                                SKIN
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate font-display text-[11px] font-bold text-[#ECEEF2]">
                            {opt.label}
                          </p>
                          <p className="truncate font-mono text-[8.5px] text-[#9499A6]">
                            {opt.subLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: BANNER */}
            {activeTab === 'banner' && !isViewOnly && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#121316]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#1A1C21] px-4 py-2.5 sm:px-5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9499A6]">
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
                          className={`cursor-pointer overflow-hidden rounded-[4px] border p-2 text-left transition ${
                            selected
                              ? 'border-[#C8A97E] bg-[#23262E]'
                              : 'border-white/[0.08] bg-[#1A1C21] hover:border-white/20 hover:bg-[#23262E]'
                          }`}
                        >
                          <div className="relative aspect-video overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316]">
                            <CharacterArt
                              src={opt.ultimateArt}
                              fallbackSrc={opt.fallbackUltimateArt}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                              className="h-full w-full object-cover object-center"
                            />
                            {selected && (
                              <span className="absolute left-1.5 top-1.5 rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#121316]">
                                AKTIF
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute right-1.5 top-1.5 rounded-[2px] bg-[#5B8FB9] px-1.5 py-0.5 font-mono text-[7.5px] font-bold text-[#121316]">
                                ALT
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate font-display text-xs font-bold text-[#ECEEF2]">
                            {opt.label}
                          </p>
                          <p className="truncate font-mono text-[9.5px] text-[#9499A6]">
                            {opt.subLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SHOWCASE */}
            {activeTab === 'showcase' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#121316]">
                <section className="shrink-0 border-b border-white/[0.08] bg-[#1A1C21] p-3 sm:px-5 sm:py-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E] tabular-nums">
                      Pajangan Karakter Favorit · {currentShowcaseIds.length}/4
                    </p>
                    {!isViewOnly && (
                      <span className="hidden font-mono text-[10px] text-[#9499A6] sm:inline">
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
                            className="flex aspect-square items-center justify-center rounded-[4px] border border-dashed border-white/[0.1] bg-[#121316] font-mono text-[10px] text-[#9499A6]/60"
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
                          className={`overflow-hidden rounded-[4px] border p-1.5 ${
                            visuals.isAltSkin
                              ? 'border-[#C8A97E]/60 bg-[#23262E]'
                              : 'border-white/[0.08] bg-[#121316]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[2px] border border-white/[0.08]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                            />
                            <span
                              className={`absolute left-1 top-1 rounded-[2px] border px-1 font-mono text-[7px] font-bold ${el.badgeClass}`}
                            >
                              {char.element}
                            </span>
                            {visuals.isAltSkin && (
                              <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#C8A97E] px-1 font-mono text-[6.5px] font-bold text-[#121316]">
                                ALT
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-[#ECEEF2] sm:text-xs">
                            {char.name.split(' ')[0]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>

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
                            className={`cursor-pointer overflow-hidden rounded-[4px] border p-1.5 text-left transition ${
                              picked
                                ? 'border-[#C8A97E] bg-[#23262E]'
                                : 'border-white/[0.08] bg-[#1A1C21] hover:border-white/20 hover:bg-[#23262E]'
                            }`}
                          >
                            <div className="relative aspect-square overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316]">
                              <CharacterArt
                                src={visuals.portrait}
                                fallbackSrc={visuals.fallbackPortrait}
                                alt={char.name}
                                name={char.name}
                                ambientColor={char.ambientColor}
                              />
                              {picked && (
                                <span className="absolute right-1 top-1 rounded-[2px] bg-[#C8A97E] px-1.5 font-mono text-[8px] font-bold tabular-nums text-[#121316]">
                                  0{slotPos + 1}
                                </span>
                              )}
                              {visuals.isAltSkin && (
                                <span className="absolute bottom-1 left-1 rounded-[2px] bg-[#5B8FB9] px-1 font-mono text-[6.5px] font-bold text-[#121316]">
                                  ALT
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-[#ECEEF2]">
                              {char.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 items-center justify-center p-4 text-center font-mono text-xs text-[#9499A6]">
                    Menampilkan pajangan karakter {profile?.username}.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: HISTORY */}
            {activeTab === 'history' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#121316]">
                <div className="shrink-0 border-b border-white/[0.08] bg-[#1A1C21] px-4 py-2.5 sm:px-5">
                  <div className="inline-flex rounded-[4px] border border-white/[0.08] bg-[#121316] p-1 font-mono text-xs tabular-nums">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('match');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-3 py-1 font-bold transition ${
                        historyTab === 'match'
                          ? 'border border-[#5B8FB9]/55 bg-[#23262E] text-[#ECEEF2]'
                          : 'border border-transparent text-[#9499A6] hover:text-[#ECEEF2]'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5 text-[#5B8FB9]" />
                      Match ({matchHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('summon');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-3 py-1 font-bold transition ${
                        historyTab === 'summon'
                          ? 'border border-[#C8A97E]/55 bg-[#23262E] text-[#ECEEF2]'
                          : 'border border-transparent text-[#9499A6] hover:text-[#ECEEF2]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#C8A97E]" />
                      Summon ({summonHistory.length})
                    </button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  {historyTab === 'match' ? (
                    matchHistory.length === 0 ? (
                      <div className="rounded-[4px] border border-dashed border-white/[0.08] bg-[#1A1C21] px-4 py-8 text-center font-mono text-xs text-[#9499A6]">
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
                              className="flex flex-wrap items-center justify-between gap-2.5 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] p-3"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-bold ${
                                      isWin
                                        ? 'bg-[#6BA384]/20 text-[#6BA384]'
                                        : isDraw
                                          ? 'bg-[#23262E] text-[#ECEEF2]'
                                          : 'bg-[#C76D6D]/20 text-[#C76D6D]'
                                    }`}
                                  >
                                    {m.result}
                                  </span>
                                  <span className="rounded-[2px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#5B8FB9]">
                                    {m.mode === 'pvp'
                                      ? 'PvP REALTIME'
                                      : m.aiDifficulty === 'hard'
                                        ? 'HARD AI'
                                        : 'VS AI'}
                                  </span>
                                  <span className="font-display text-sm font-bold text-[#ECEEF2]">
                                    vs {m.opponentName || 'Enemy'}
                                  </span>
                                </div>
                                <p className="font-mono text-[10px] tabular-nums text-[#9499A6]">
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
                                        className="h-9 w-9 overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#121316]"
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
                  ) : loadingSummonHistory && summonHistory.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-4 py-8 font-mono text-xs text-[#9499A6]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#5B8FB9]" />
                      Memuat riwayat Summon...
                    </div>
                  ) : summonHistory.length === 0 ? (
                    <div className="rounded-[4px] border border-dashed border-white/[0.08] bg-[#1A1C21] px-4 py-8 text-center font-mono text-xs text-[#9499A6]">
                      Belum ada riwayat Summon.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {summonHistory.map((item) => {
                        const isS = item.rarity === 'S';
                        const charName = item.characterName || item.character_name || item.name;
                        const bannerName = item.bannerName || item.banner_name || 'Banner';
                        const pityCount = Number(item.pityCount ?? item.pity_count ?? 0);
                        const createdAt = item.createdAt || item.created_at || item.pulledAt;
                        return (
                          <div
                            key={item.id}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-[4px] border px-3 py-2 ${
                              isS
                                ? 'border-[#C8A97E]/55 bg-[#23262E]'
                                : 'border-white/[0.08] bg-[#1A1C21]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  isS
                                    ? 'bg-[#C8A97E] text-[#121316]'
                                    : item.rarity === 'A'
                                      ? 'bg-[#5B8FB9]/20 text-[#5B8FB9]'
                                      : 'bg-[#121316] text-[#9499A6]'
                                }`}
                              >
                                {item.rarity}-RANK
                              </span>
                              <span className="font-display text-xs font-bold text-[#ECEEF2] sm:text-sm">
                                {charName}
                              </span>
                              {item.isNew && (
                                <span className="rounded-[2px] bg-[#6BA384]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#6BA384]">
                                  NEW
                                </span>
                              )}
                              {item.isDuplicate && (
                                <span className="rounded-[2px] bg-[#5B8FB9]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5B8FB9]">
                                  +320 SHARD
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums text-[#9499A6]">
                              <span>{bannerName}</span>
                              {pityCount > 0 && (
                                <span className="rounded-[2px] border border-white/[0.08] bg-[#121316] px-1.5 py-0.5 text-[#C8A97E]">
                                  Pity #{pityCount}
                                </span>
                              )}
                              {createdAt && (
                                <span className="text-[#9499A6]/80">
                                  {new Date(createdAt).toLocaleString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              )}
                            </div>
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
