import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
import { playSfx } from '../lib/sfx.js';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';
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
  useBodyScrollLock(isOpen);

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

  if (!isOpen || typeof document === 'undefined') return null;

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
    playSfx('equip_success');
    onSaveCustomization?.({
      profileAvatar: refKey,
      profileBanner: currentBannerRef,
      showcaseCharacters: currentShowcaseIds,
    });
    setSaveFeedback('Avatar diperbarui');
  };

  const handleSelectBanner = (refKey) => {
    if (isViewOnly) return;
    playSfx('equip_success');
    onSaveCustomization?.({
      profileAvatar: currentAvatarRef,
      profileBanner: refKey,
      showcaseCharacters: currentShowcaseIds,
    });
    setSaveFeedback('Banner diperbarui');
  };

  const handleToggleShowcaseChar = (charId) => {
    if (isViewOnly || !ownedCharacters.includes(charId)) return;
    playSfx('equip_success');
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

  return createPortal(
    <div
      className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter flex h-[min(85dvh,760px)] max-h-[85dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-[var(--bg-surface)]">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-astral)]" />
            <p className="text-[13px] text-[var(--text-secondary)]">Memuat profil pemain...</p>
          </div>
        ) : errorMessage && !profile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[var(--bg-surface)] p-6 text-center">
            <p className="text-[13px] text-[var(--accent-coral)]">{errorMessage}</p>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] px-4 py-2 text-[13px] font-semibold text-[var(--text-primary)]"
            >
              Tutup
            </button>
          </div>
        ) : (
          <>
            {/* STICKY HEADER: 16:9 Banner + 1:1 Avatar */}
            <header className="relative h-32 w-full shrink-0 overflow-hidden bg-[#111317] sm:h-44">
              <CharacterArt
                src={bannerVisual.src}
                fallbackSrc={bannerVisual.fallbackSrc}
                alt={bannerVisual.label}
                name={profile?.username}
                ambientColor={bannerVisual.character?.ambientColor}
                className="h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,14,18,0.25) 0%, rgba(12,14,18,0.86) 100%)',
                }}
              />

              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {isViewOnly && (
                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#111317]/80 px-2.5 py-1 text-[12px] font-semibold text-[#0184FF]">
                    <Eye className="h-3.5 w-3.5" /> View Only
                  </span>
                )}
                {saveFeedback && !isViewOnly && (
                  <span className="hidden items-center gap-1 rounded-[4px] bg-[#111317]/80 px-2.5 py-1 text-[12px] font-semibold text-[#6BA384] sm:inline-flex">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {saveFeedback}
                  </span>
                )}
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onClose();
                  }}
                  className="cursor-pointer rounded-[4px] bg-[#111317]/80 p-1.5 text-[#ECEEF2] hover:bg-[#22262F] active:scale-[0.97]"
                  aria-label="Tutup Profil"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute inset-x-0 bottom-0 flex items-end gap-3.5 px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[4px] bg-[#111317] shadow-lg sm:h-16 sm:w-16">
                  <CharacterArt
                    src={avatarVisual.src}
                    fallbackSrc={avatarVisual.fallbackSrc}
                    alt={profile?.username}
                    name={profile?.username}
                    ambientColor={avatarVisual.character?.ambientColor}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-[#62B0FF]">
                    Operative Profile
                  </p>
                  <h2 className="truncate font-display text-[20px] font-bold text-white sm:text-[24px]">
                    {profile?.username}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[12px] tabular-nums text-white/80">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#E2C69B]">
                      <Trophy className="h-3.5 w-3.5" />
                      {wins}W / {losses}L ({winrate}%)
                    </span>
                    <span>
                      {ownedCharacters.length} Karakter · {ownedSkins.length} Skin
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* STICKY SUB-MENU NAVIGATION TABS */}
            <nav
              aria-label="Sub-menu Profil"
              className={`grid shrink-0 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 sm:px-5 ${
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
                      playSfx('tab_switch');
                      setActiveTab(tab.id);
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2 py-2 font-display text-[13px] font-semibold transition active:scale-[0.97] ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[var(--accent-astral)]' : ''}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: AVATAR */}
            {activeTab === 'avatar' && !isViewOnly && (
              <div key="prof-avatar" className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <div className="shrink-0 bg-[var(--bg-surface)] px-4 py-2.5 sm:px-5">
                  <p className="text-[13px] font-medium tabular-nums text-[var(--text-secondary)]">
                    Pilih Foto Profil (1:1) · {cosmeticOptions.length} Opsi
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
                    {cosmeticOptions.map((opt, idx) => {
                      const selected = currentAvatarRef === opt.refKey;
                      return (
                        <button
                          key={`av-${opt.refKey}`}
                          type="button"
                          style={{ '--stagger-i': idx }}
                          onClick={() => handleSelectAvatar(opt.refKey)}
                          className={`animate-stagger-item cursor-pointer overflow-hidden rounded-[4px] p-1.5 text-left transition active:scale-[0.97] ${
                            selected
                              ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                              : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[3px] bg-[#111317]">
                            <CharacterArt
                              src={opt.portrait}
                              fallbackSrc={opt.fallbackPortrait}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                            />
                            {selected && (
                              <span className="absolute left-1 top-1 rounded-[3px] bg-[#0184FF] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Aktif
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute bottom-1 right-1 rounded-[3px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
                                Skin
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                            {opt.label}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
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
              <div key="prof-banner" className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <div className="shrink-0 bg-[var(--bg-surface)] px-4 py-2.5 sm:px-5">
                  <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                    Pilih Latar Header Profil (16:9) dari Ultimate Cut-in yang dimiliki
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {cosmeticOptions.map((opt, idx) => {
                      const selected = currentBannerRef === opt.refKey;
                      return (
                        <button
                          key={`bn-${opt.refKey}`}
                          type="button"
                          style={{ '--stagger-i': idx }}
                          onClick={() => handleSelectBanner(opt.refKey)}
                          className={`animate-stagger-item cursor-pointer overflow-hidden rounded-[4px] p-2 text-left transition active:scale-[0.97] ${
                            selected
                              ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                              : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="relative aspect-video overflow-hidden rounded-[3px] bg-[#111317]">
                            <CharacterArt
                              src={opt.ultimateArt}
                              fallbackSrc={opt.fallbackUltimateArt}
                              alt={opt.label}
                              name={opt.label}
                              ambientColor={opt.ambientColor}
                              className="h-full w-full object-cover object-center"
                            />
                            {selected && (
                              <span className="absolute left-1.5 top-1.5 rounded-[3px] bg-[#C8A97E] px-2 py-0.5 text-[10px] font-bold text-[#111317]">
                                Aktif
                              </span>
                            )}
                            {opt.isSkin && (
                              <span className="absolute right-1.5 top-1.5 rounded-[3px] bg-[#0184FF] px-2 py-0.5 text-[10px] font-bold text-white">
                                Alt
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate font-display text-[14px] font-bold text-[var(--text-primary)]">
                            {opt.label}
                          </p>
                          <p className="truncate text-[12px] text-[var(--text-secondary)]">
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
              <div key="prof-showcase" className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <section className="shrink-0 bg-[var(--bg-surface)] p-3.5 sm:px-5 sm:py-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-[var(--accent-gold)] tabular-nums">
                      Pajangan Karakter Favorit · {currentShowcaseIds.length}/4
                    </p>
                    {!isViewOnly && (
                      <span className="hidden text-[12px] text-[var(--text-secondary)] sm:inline">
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
                            className="flex aspect-square items-center justify-center rounded-[4px] bg-[var(--bg-canvas)] text-[12px] text-[var(--text-secondary)]/65"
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
                          className={`overflow-hidden rounded-[4px] p-1.5 ${
                            visuals.isAltSkin
                              ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                              : 'bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[3px]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                            />
                            <span
                              className={`absolute left-1 top-1 rounded-[3px] px-1 text-[9px] font-bold ${el.badgeClass}`}
                            >
                              {char.element}
                            </span>
                            {visuals.isAltSkin && (
                              <span className="absolute bottom-1 left-1 rounded-[3px] bg-[#C8A97E] px-1 text-[9px] font-bold text-[#111317]">
                                Alt
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 truncate text-center font-display text-[12px] font-bold text-[var(--text-primary)]">
                            {char.name.split(' ')[0]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {!isViewOnly ? (
                  <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
                      {ownedCharObjs.map((char, idx) => {
                        const slotPos = currentShowcaseIds.indexOf(char.id);
                        const picked = slotPos !== -1;
                        const visuals = resolveCharacterVisuals(char, equippedSkins);
                        return (
                          <button
                            key={`sc-${char.id}`}
                            type="button"
                            style={{ '--stagger-i': idx }}
                            onClick={() => handleToggleShowcaseChar(char.id)}
                            className={`animate-stagger-item cursor-pointer overflow-hidden rounded-[4px] p-1.5 text-left transition active:scale-[0.97] ${
                              picked
                                ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                                : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <div className="relative aspect-square overflow-hidden rounded-[3px] bg-[#111317]">
                              <CharacterArt
                                src={visuals.portrait}
                                fallbackSrc={visuals.fallbackPortrait}
                                alt={char.name}
                                name={char.name}
                                ambientColor={char.ambientColor}
                              />
                              {picked && (
                                <span className="absolute right-1 top-1 rounded-[3px] bg-[#C8A97E] px-1.5 text-[10px] font-bold tabular-nums text-[#111317]">
                                  0{slotPos + 1}
                                </span>
                              )}
                              {visuals.isAltSkin && (
                                <span className="absolute bottom-1 left-1 rounded-[3px] bg-[#0184FF] px-1 text-[9px] font-bold text-white">
                                  Alt
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 truncate text-center font-display text-[12px] font-bold text-[var(--text-primary)]">
                              {char.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 items-center justify-center p-4 text-center text-[13px] text-[var(--text-secondary)]">
                    Menampilkan pajangan karakter {profile?.username}.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: HISTORY */}
            {activeTab === 'history' && (
              <div key="prof-history" className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <div className="shrink-0 bg-[var(--bg-surface)] px-4 py-2.5 sm:px-5">
                  <div className="inline-flex rounded-[4px] bg-[var(--bg-canvas)] p-1 text-[13px] tabular-nums">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('match');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] px-3 py-1.5 font-semibold transition ${
                        historyTab === 'match'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                      Match ({matchHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('summon');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] px-3 py-1.5 font-semibold transition ${
                        historyTab === 'summon'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      Summon ({summonHistory.length})
                    </button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  {historyTab === 'match' ? (
                    matchHistory.length === 0 ? (
                      <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-center text-[13px] text-[var(--text-secondary)]">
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
                              className="flex flex-wrap items-center justify-between gap-2.5 rounded-[4px] bg-[var(--bg-surface)] p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${
                                      isWin
                                        ? 'bg-[var(--accent-sage)]/18 text-[var(--accent-sage)]'
                                        : isDraw
                                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                                          : 'bg-[var(--accent-coral)]/18 text-[var(--accent-coral)]'
                                    }`}
                                  >
                                    {m.result}
                                  </span>
                                  <span className="rounded-[3px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-astral)]">
                                    {m.mode === 'pvp'
                                      ? 'PvP Realtime'
                                      : m.aiDifficulty === 'hard'
                                        ? 'Hard AI'
                                        : 'VS AI'}
                                  </span>
                                  <span className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                                    vs {m.opponentName || 'Enemy'}
                                  </span>
                                </div>
                                <p className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                                  Ronde {m.rounds || 1}
                                  {m.shardsEarned > 0 ? ` · +${m.shardsEarned} Shard` : ''}
                                  {m.playedAt
                                    ? ` · ${new Date(m.playedAt).toLocaleDateString('id-ID')}`
                                    : ''}
                                </p>
                              </div>

                              {Array.isArray(m.playerTeamIds) && m.playerTeamIds.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                  {m.playerTeamIds.slice(0, 4).map((cid, idx) => {
                                    const char = getCharacterById(cid);
                                    const vis = resolveCharacterVisuals(char, equippedSkins);
                                    return (
                                      <div
                                        key={`${m.id}-${cid}-${idx}`}
                                        title={char?.name || cid}
                                        className="h-9 w-9 overflow-hidden rounded-[3px] bg-[#111317]"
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
                    <div className="flex items-center justify-center gap-2 rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-[13px] text-[var(--text-secondary)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-astral)]" />
                      Memuat riwayat Summon...
                    </div>
                  ) : summonHistory.length === 0 ? (
                    <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-center text-[13px] text-[var(--text-secondary)]">
                      Belum ada riwayat Summon.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {summonHistory.map((item) => {
                        const isS = item.rarity === 'S';
                        const charName = item.characterName || item.character_name || item.name;
                        const bannerName = item.bannerName || item.banner_name || 'Banner';
                        const pityCount = Number(item.pityCount ?? item.pity_count ?? 0);
                        const createdAt = item.createdAt || item.created_at || item.pulledAt;
                        return (
                          <div
                            key={item.id}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-[4px] px-3.5 py-2.5 ${
                              isS
                                ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]/55'
                                : 'bg-[var(--bg-surface)]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${
                                  isS
                                    ? 'bg-[#C8A97E] text-[#111317]'
                                    : item.rarity === 'A'
                                      ? 'bg-[#0184FF]/18 text-[#0184FF]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {item.rarity}-Rank
                              </span>
                              <span className="font-display text-[14px] font-bold text-[var(--text-primary)]">
                                {charName}
                              </span>
                              {item.isNew && (
                                <span className="rounded-[3px] bg-[#6BA384]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#6BA384]">
                                  Baru
                                </span>
                              )}
                              {item.isDuplicate && (
                                <span className="rounded-[3px] bg-[#0184FF]/18 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#0184FF]">
                                  +320 Shard
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[12px] tabular-nums text-[var(--text-secondary)]">
                              <span>{bannerName}</span>
                              {pityCount > 0 && (
                                <span className="rounded-[3px] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-semibold text-[var(--accent-gold)]">
                                  Pity #{pityCount}
                                </span>
                              )}
                              {createdAt && (
                                <span className="opacity-80">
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
    </div>,
    document.body
  );
}
