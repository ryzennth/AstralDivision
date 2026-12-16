import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  History,
  Image as ImageIcon,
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

const PROFILE_TABS = [
  { id: 'showcase', label: 'Showcase & Profil', icon: User },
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
  const [editing, setEditing] = useState(false);

  const [draftAvatar, setDraftAvatar] = useState(STARTER_CHARACTER_IDS[0]);
  const [draftBanner, setDraftBanner] = useState(STARTER_CHARACTER_IDS[0]);
  const [draftShowcase, setDraftShowcase] = useState(STARTER_CHARACTER_IDS);
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!isOpen || !profile) return;
    setActiveTab('showcase');
    setHistoryTab('match');
    setEditing(false);
    setSaveFeedback('');
    setDraftAvatar(profile.profileAvatar || STARTER_CHARACTER_IDS[0]);
    setDraftBanner(profile.profileBanner || STARTER_CHARACTER_IDS[0]);
    setDraftShowcase(
      Array.isArray(profile.showcaseCharacters) && profile.showcaseCharacters.length > 0
        ? profile.showcaseCharacters.slice(0, 4)
        : [...STARTER_CHARACTER_IDS]
    );
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const ownedCharacters = profile?.ownedCharacters || STARTER_CHARACTER_IDS;
  const ownedSkins = profile?.ownedSkins || [];
  const equippedSkins = profile?.equippedSkins || {};
  const wins = Number(profile?.wins || 0);
  const losses = Number(profile?.losses || 0);
  const totalMatches = wins + losses;
  const winrate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  const activeAvatarRef = editing ? draftAvatar : profile?.profileAvatar || STARTER_CHARACTER_IDS[0];
  const activeBannerRef = editing ? draftBanner : profile?.profileBanner || STARTER_CHARACTER_IDS[0];
  const activeShowcaseIds = (
    editing ? draftShowcase : profile?.showcaseCharacters || STARTER_CHARACTER_IDS
  ).slice(0, 4);

  const avatarVisual = resolveCosmeticRefVisual(activeAvatarRef, 'portrait');
  const bannerVisual = resolveCosmeticRefVisual(activeBannerRef, 'ultimate');

  // Pilihan Avatar / Banner hanya dari karakter yang dimiliki + Alt Skin dimiliki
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

  const handleToggleShowcaseChar = (charId) => {
    if (isViewOnly || !ownedCharacters.includes(charId)) return;
    playCardSelect();
    setDraftShowcase((prev) => {
      if (prev.includes(charId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== charId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), charId];
      }
      return [...prev, charId];
    });
  };

  const handleSaveProfile = () => {
    if (isViewOnly) return;
    playCardDrop();
    onSaveCustomization?.({
      profileAvatar: draftAvatar,
      profileBanner: draftBanner,
      showcaseCharacters: draftShowcase,
    });
    setEditing(false);
    setSaveFeedback('Kustomisasi profil & pajangan berhasil disimpan!');
  };

  const matchHistory = Array.isArray(profile?.matchHistory) ? profile.matchHistory : [];
  const summonHistory = Array.isArray(profile?.summonHistory) ? profile.summonHistory : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-3 py-4 backdrop-blur-xs sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A0E17] shadow-2xl"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
            <p className="font-mono text-xs text-slate-300">Memuat profil pemain...</p>
          </div>
        ) : errorMessage && !profile ? (
          <div className="space-y-4 p-6 text-center">
            <p className="font-mono text-xs text-rose-300">{errorMessage}</p>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-white/10 bg-[#111827] px-4 py-2 font-mono text-xs text-white"
            >
              Tutup
            </button>
          </div>
        ) : (
          <>
            {/* 16:9 Profile Banner Header */}
            <header className="relative aspect-[21/9] max-h-[210px] w-full shrink-0 overflow-hidden border-b border-white/10 bg-[#111827]">
              <CharacterArt
                src={bannerVisual.src}
                fallbackSrc={bannerVisual.fallbackSrc}
                alt={bannerVisual.label}
                name={profile?.username}
                ambientColor={bannerVisual.character?.ambientColor}
                className="h-full w-full object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0E17] via-[#0A0E17]/55 to-black/30" />

              {/* Top Controls */}
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {isViewOnly ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/40 bg-[#0A0E17]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200">
                    <Eye className="h-3 w-3" /> VIEW-ONLY
                  </span>
                ) : (
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardSelect();
                      setActiveTab('showcase');
                      setEditing((v) => !v);
                      setSaveFeedback('');
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                      editing
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-white/15 bg-[#0A0E17]/85 text-white hover:border-cyan-400/60'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{editing ? 'Mode Edit' : 'Kustomisasi'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-white/15 bg-[#0A0E17]/85 p-1.5 text-slate-200 hover:text-white"
                  aria-label="Tutup Profil"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Avatar 1:1 + Identity */}
              <div className="absolute bottom-3 left-3 right-3 flex items-end gap-3 sm:bottom-4 sm:left-5">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-cyan-400/75 bg-[#0A0E17] shadow-lg sm:h-20 sm:w-20">
                  <CharacterArt
                    src={avatarVisual.src}
                    fallbackSrc={avatarVisual.fallbackSrc}
                    alt={profile?.username}
                    name={profile?.username}
                    ambientColor={avatarVisual.character?.ambientColor}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                    // ASTRAL DIVISION OPERATIVE
                  </p>
                  <h2 className="truncate font-display text-xl font-bold text-white sm:text-2xl">
                    {profile?.username}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                    <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#0A0E17]/85 px-2 py-0.5 text-amber-300">
                      <Trophy className="h-3 w-3" />
                      {wins}W / {losses}L (WR {winrate}%)
                    </span>
                    <span className="rounded border border-white/10 bg-[#0A0E17]/85 px-2 py-0.5 text-slate-300">
                      {ownedCharacters.length} Karakter • {ownedSkins.length} Skin
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* Modal Sub-Tabs */}
            <nav className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-white/10 bg-[#0D1320] p-2 sm:px-5">
              {PROFILE_TABS.map((tab) => {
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
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-display text-xs font-bold transition ${
                      active
                        ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/5 bg-[#111827]/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {saveFeedback && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 font-mono text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{saveFeedback}</span>
                </div>
              )}

              {activeTab === 'showcase' && (
                <div className="space-y-5">
                  {/* 4-Slot Character Showcase */}
                  <section className="rounded-xl border border-white/10 bg-[#111827] p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
                          // PAJANGAN KARAKTER FAVORIT (4 SLOT)
                        </p>
                        <h3 className="font-display text-base font-bold text-white">
                          Character Showcase
                        </h3>
                      </div>
                      {editing && (
                        <span className="font-mono text-[10.5px] text-cyan-300">
                          Pilih hingga 4 karakter di bawah ({draftShowcase.length}/4)
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {[0, 1, 2, 3].map((slotIdx) => {
                        const charId = activeShowcaseIds[slotIdx];
                        const char = charId ? getCharacterById(charId) : null;
                        if (!char) {
                          return (
                            <div
                              key={slotIdx}
                              className="flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed border-white/10 bg-[#0A0E17] font-mono text-[11px] text-slate-600"
                            >
                              Slot #{slotIdx + 1} Kosong
                            </div>
                          );
                        }
                        const visuals = resolveCharacterVisuals(char, equippedSkins);
                        const el = ELEMENTS[char.element];
                        return (
                          <div
                            key={`${char.id}-${slotIdx}`}
                            className={`overflow-hidden rounded-lg border p-2 ${
                              visuals.isAltSkin
                                ? 'border-amber-400/55 bg-[#161D2E]'
                                : 'border-white/10 bg-[#0A0E17]'
                            }`}
                          >
                            <div className="relative aspect-square overflow-hidden rounded-md border border-white/10 bg-slate-950">
                              <CharacterArt
                                src={visuals.portrait}
                                fallbackSrc={visuals.fallbackPortrait}
                                alt={char.name}
                                name={char.name}
                                ambientColor={char.ambientColor}
                              />
                              <span
                                className={`absolute left-1 top-1 rounded border px-1 font-mono text-[8px] font-bold ${el.badgeClass}`}
                              >
                                {char.element}
                              </span>
                              {visuals.isAltSkin && (
                                <span className="absolute bottom-1 left-1 rounded bg-rose-500/90 px-1 py-0 font-mono text-[7.5px] font-black text-white">
                                  SKIN
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 truncate font-display text-xs font-bold text-white">
                              {char.name}
                            </p>
                            <p className="truncate font-mono text-[9.5px] text-slate-400">
                              {visuals.skin ? visuals.skin.name : char.title}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Customization Editor (Editable only for own profile) */}
                  {editing && !isViewOnly && (
                    <section className="space-y-4 rounded-xl border border-cyan-400/35 bg-[#111827] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                            // KUSTOMISASI PROFIL
                          </p>
                          <h4 className="font-display text-base font-bold text-white">
                            Atur Avatar (1:1), Banner (16:9), & 4 Slot Pajangan
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveProfile}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-cyan-400"
                        >
                          <Check className="h-4 w-4" />
                          Simpan Perubahan
                        </button>
                      </div>

                      {/* Avatar Selector */}
                      <div>
                        <p className="mb-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                          1. Pilih Avatar (1:1) — Karakter & Skin Dimiliki
                        </p>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                          {cosmeticOptions.map((opt) => {
                            const selected = draftAvatar === opt.refKey;
                            return (
                              <button
                                key={`av-${opt.refKey}`}
                                type="button"
                                onClick={() => {
                                  playCardSelect();
                                  setDraftAvatar(opt.refKey);
                                }}
                                className={`cursor-pointer overflow-hidden rounded-lg border p-1 text-left transition ${
                                  selected
                                    ? 'border-cyan-400 bg-cyan-950/40'
                                    : 'border-white/10 bg-[#0A0E17] hover:border-white/25'
                                }`}
                              >
                                <div className="relative aspect-square overflow-hidden rounded">
                                  <CharacterArt
                                    src={opt.portrait}
                                    fallbackSrc={opt.fallbackPortrait}
                                    alt={opt.label}
                                    name={opt.label}
                                    ambientColor={opt.ambientColor}
                                  />
                                  {opt.isSkin && (
                                    <span className="absolute bottom-0.5 right-0.5 rounded bg-rose-500 px-1 font-mono text-[6.5px] font-black text-white">
                                      ALT
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 truncate text-center font-mono text-[8.5px] text-slate-200">
                                  {opt.isSkin ? `${opt.label.split(' ')[0]}*` : opt.label.split(' ')[0]}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Banner Selector */}
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                          <ImageIcon className="h-3.5 w-3.5 text-amber-300" />
                          2. Pilih Profile Banner (16:9)
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                          {cosmeticOptions.map((opt) => {
                            const selected = draftBanner === opt.refKey;
                            return (
                              <button
                                key={`bn-${opt.refKey}`}
                                type="button"
                                onClick={() => {
                                  playCardSelect();
                                  setDraftBanner(opt.refKey);
                                }}
                                className={`cursor-pointer overflow-hidden rounded-lg border p-1.5 text-left transition ${
                                  selected
                                    ? 'border-amber-400 bg-amber-950/30'
                                    : 'border-white/10 bg-[#0A0E17] hover:border-white/25'
                                }`}
                              >
                                <div className="relative aspect-video overflow-hidden rounded">
                                  <CharacterArt
                                    src={opt.ultimateArt}
                                    fallbackSrc={opt.fallbackUltimateArt}
                                    alt={opt.label}
                                    name={opt.label}
                                    ambientColor={opt.ambientColor}
                                    className="h-full w-full object-cover object-center"
                                  />
                                  {opt.isSkin && (
                                    <span className="absolute right-1 top-1 rounded bg-rose-500 px-1 font-mono text-[7px] font-black text-white">
                                      ALT
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 truncate font-display text-[10px] font-bold text-white">
                                  {opt.label} {opt.isSkin ? `• ${opt.subLabel}` : ''}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Showcase 4 Slot Picker */}
                      <div>
                        <p className="mb-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                          3. Pilih 4 Karakter Pajangan Showcase
                        </p>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                          {ownedCharObjs.map((char) => {
                            const picked = draftShowcase.includes(char.id);
                            const visuals = resolveCharacterVisuals(char, equippedSkins);
                            return (
                              <button
                                key={`sc-${char.id}`}
                                type="button"
                                onClick={() => handleToggleShowcaseChar(char.id)}
                                className={`cursor-pointer overflow-hidden rounded-lg border p-1.5 text-left transition ${
                                  picked
                                    ? 'border-amber-400 bg-[#192135]'
                                    : 'border-white/10 bg-[#0A0E17] hover:border-white/25'
                                }`}
                              >
                                <div className="relative aspect-square overflow-hidden rounded">
                                  <CharacterArt
                                    src={visuals.portrait}
                                    fallbackSrc={visuals.fallbackPortrait}
                                    alt={char.name}
                                    name={char.name}
                                    ambientColor={char.ambientColor}
                                  />
                                  {picked && (
                                    <span className="absolute right-0.5 top-0.5 rounded bg-amber-400 px-1 font-mono text-[7.5px] font-black text-slate-950">
                                      #{draftShowcase.indexOf(char.id) + 1}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 truncate text-center font-display text-[10px] font-bold text-white">
                                  {char.name.split(' ')[0]}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-3">
                  <div className="inline-flex rounded-lg border border-white/10 bg-[#111827] p-1 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('match');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-bold transition ${
                        historyTab === 'match'
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Match History ({matchHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setHistoryTab('summon');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-bold transition ${
                        historyTab === 'summon'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Summon History ({summonHistory.length})
                    </button>
                  </div>

                  {historyTab === 'match' ? (
                    matchHistory.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 bg-[#111827]/60 px-4 py-8 text-center font-mono text-xs text-slate-400">
                        Belum ada riwayat duel tercatat. Selesaikan 1 duel untuk melihat Match History!
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {matchHistory.map((m) => {
                          const isWin = m.result === 'WIN';
                          const isDraw = m.result === 'DRAW';
                          return (
                            <div
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#111827] p-3"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-black ${
                                      isWin
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : isDraw
                                          ? 'bg-slate-700 text-slate-200'
                                          : 'bg-rose-500/20 text-rose-300'
                                    }`}
                                  >
                                    {m.result}
                                  </span>
                                  <span className="rounded border border-white/10 bg-[#0A0E17] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-cyan-300">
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
                                <p className="font-mono text-[10px] text-slate-400">
                                  Ronde {m.rounds || 1}
                                  {m.shardsEarned > 0 ? ` • +${m.shardsEarned} Shard` : ''}
                                  {m.playedAt
                                    ? ` • ${new Date(m.playedAt).toLocaleDateString('id-ID')}`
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
                                        className="h-9 w-9 overflow-hidden rounded border border-white/10 bg-[#0A0E17]"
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
                    <div className="rounded-xl border border-dashed border-white/10 bg-[#111827]/60 px-4 py-8 text-center font-mono text-xs text-slate-400">
                      Belum ada riwayat Summon. Lakukan tarikan di tab Summon!
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {summonHistory.map((item) => {
                        const isS = item.rarity === 'S';
                        return (
                          <div
                            key={item.id}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                              isS
                                ? 'border-amber-400/50 bg-[#181C2B]'
                                : 'border-white/10 bg-[#111827]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-black ${
                                  isS
                                    ? 'bg-amber-400 text-slate-950'
                                    : item.rarity === 'A'
                                      ? 'bg-cyan-500/20 text-cyan-200'
                                      : 'bg-slate-800 text-slate-400'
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
                                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-300">
                                  +320 SHARD
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-slate-400">
                              {item.bannerName} • {item.ticketType === 'paid' ? 'Paid' : 'F2P'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
