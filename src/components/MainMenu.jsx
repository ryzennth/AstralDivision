import { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Coins,
  Compass,
  Copy,
  FileText,
  Gem,
  Gift,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AVAILABLE_CHARACTERS,
  ELEMENTS,
  STARTER_CHARACTER_IDS,
  getCharacterById,
} from '../data/characters.js';
import {
  APP_VERSION_LABEL,
  EVENT_QUESTS_CONFIG,
  areAllEventQuestsComplete,
} from '../engine/gachaEngine.js';
import {
  isSoundMuted,
  toggleSoundMuted,
  playMenuHover,
  playCardSelect,
  playCardDrop,
} from '../utils/soundFx.js';
import { generateRoomCode, normalizeRoomCode } from '../engine/pvpSync.js';
import SummonScreen from './SummonScreen.jsx';
import ShopScreen from './ShopScreen.jsx';
import RosterBuilder from './RosterBuilder.jsx';
import CharacterArt from './CharacterArt.jsx';
import {
  resolveCharacterVisuals,
  resolveCosmeticRefVisual,
} from '../data/skins.js';

const BOTTOM_TABS = [
  { id: 'lobby', label: 'Lobby', icon: Compass },
  { id: 'roster', label: 'Roster', icon: Users },
  { id: 'summon', label: 'Summon', icon: Sparkles },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
];

export default function MainMenu({
  player,
  pvpRoomState,
  activeSquadIds = [],
  pendingFriendCount = 0,
  unreadMessageCount = 0,
  hasUnreadPatchNotes = false,
  duelInviteBanner = null,
  challengeToast = '',
  onDismissChallengeToast,
  onDismissDuelInvite,
  onAcceptDuelInvite,
  onUpdateActiveSquad,
  onStartSolo,
  onOpenGuide,
  onOpenQuest,
  onOpenFriends,
  onOpenPatchNotes,
  onOpenProfile,
  onBuySkin,
  onToggleEquipSkin,
  onSelectSkin,
  onSavePreset,
  onOpenTopUp,
  onExchangeTicket,
  onSummon,
  onCreatePvpRoom,
  onJoinPvpRoom,
  onCancelPvpRoom,
  onRefreshStats,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('lobby');
  const [playMode, setPlayMode] = useState('solo'); // 'solo' | 'pvp'
  const [featuredCharId, setFeaturedCharId] = useState(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (pvpRoomState?.active) {
      setActiveTab('lobby');
      setPlayMode('pvp');
    }
  }, [pvpRoomState?.active]);

  const ownedCharacters = player.ownedCharacters || STARTER_CHARACTER_IDS;
  const resolvedActiveSquad = (() => {
    const valid = (activeSquadIds || []).filter(
      (id) => ownedCharacters.includes(id) && getCharacterById(id)?.isAvailable !== false
    );
    if (valid.length === 4) return valid;
    const pool = AVAILABLE_CHARACTERS.filter((c) => ownedCharacters.includes(c.id)).map(
      (c) => c.id
    );
    const merged = [...valid];
    for (const id of pool) {
      if (merged.length >= 4) break;
      if (!merged.includes(id)) merged.push(id);
    }
    return merged.slice(0, 4);
  })();

  const activeSquadChars = resolvedActiveSquad
    .map((id) => getCharacterById(id))
    .filter(Boolean);

  const showcaseChar =
    activeSquadChars.find((c) => c.id === featuredCharId) ||
    activeSquadChars[0] ||
    AVAILABLE_CHARACTERS[0];
  const showcaseVisuals = showcaseChar
    ? resolveCharacterVisuals(showcaseChar, player.equippedSkins || {})
    : null;
  const showcaseElement = showcaseChar
    ? ELEMENTS[showcaseChar.element] || ELEMENTS.PUR
    : ELEMENTS.PUR;

  const questDoneCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (player.eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const canClaimMahoraga =
    areAllEventQuestsComplete(player.eventQuests) &&
    !player.eventQuests?.mahoragaClaimed;

  const totalMatches = player.wins + player.losses;
  const winrate =
    totalMatches > 0 ? Math.round((player.wins / totalMatches) * 100) : 0;

  const totalSocialBadge = pendingFriendCount + unreadMessageCount;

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

  const avatarVisual = resolveCosmeticRefVisual(player.profileAvatar, 'portrait');

  return (
    <div className="cyber-duel-bg relative flex h-[100dvh] flex-col overflow-hidden">
      {/* 1. COMPACT STICKY TOP BAR */}
      <header className="shrink-0 border-b border-white/[0.08] bg-[#111622]/95 px-3 py-2 sm:px-5 sm:py-2.5">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
          {/* Left: Compact Profile Pill */}
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onOpenProfile?.();
            }}
            title="Buka Profil, Showcase & History"
            className="group flex min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-white/[0.08] bg-[#090C12] py-1 pl-1 pr-2.5 text-left transition hover:border-[#0184FF]/50"
          >
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/[0.12] bg-[#182030] sm:h-9 sm:w-9">
              <CharacterArt
                src={avatarVisual.src}
                fallbackSrc={avatarVisual.fallbackSrc}
                alt={player.username}
                name={player.username}
                ambientColor={avatarVisual.character?.ambientColor}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-display text-xs font-bold text-white transition group-hover:text-[#60B0FF] sm:text-sm">
                  {player.username}
                </span>
              </div>
              <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums text-slate-400">
                <Trophy className="h-2.5 w-2.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {player.wins}W/{player.losses}L
                </span>
                <span className="hidden sm:inline text-slate-500">· {winrate}%</span>
              </div>
            </div>
          </button>

          {/* Right: Currencies & Quick Top-Up / Exchange + Utility Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Astral Shards */}
            <div
              title="Astral Shard (F2P)"
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#090C12] px-2 py-1.5 font-mono text-[11px] font-bold tabular-nums text-sky-300"
            >
              <Coins className="h-3.5 w-3.5 shrink-0 text-[#0184FF]" />
              <span>{(player.astralShards || 0).toLocaleString()}</span>
            </div>

            {/* Astral Prisms + Quick Top-Up */}
            <div
              title="Astral Prism"
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#090C12] py-1 pl-2 pr-1 font-mono text-[11px] font-bold tabular-nums text-[#FBBF24]"
            >
              <Gem className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
              <span>{(player.astralPrisms || 0).toLocaleString()}</span>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  onOpenTopUp?.();
                }}
                title="Top-Up Astral Prism"
                aria-label="Top-Up Astral Prism"
                className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-md bg-[#0184FF] text-white transition hover:bg-[#1a92ff]"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Summon Tickets + Quick Exchange */}
            <div
              title={`F2P Ticket: ${player.f2pTickets || 0} | Paid Ticket: ${player.paidTickets || 0}`}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#090C12] py-1 pl-2 pr-1 font-mono text-[11px] font-bold tabular-nums text-slate-200"
            >
              <Ticket className="h-3.5 w-3.5 shrink-0 text-[#0184FF]" />
              <span>
                {player.f2pTickets || 0}
                <span className="text-slate-500">/</span>
                <span className="text-[#F59E0B]">{player.paidTickets || 0}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setActiveTab('summon');
                }}
                title="Tukar Tiket di Summon"
                aria-label="Tukar Tiket di Summon"
                className="ml-0.5 hidden h-5 w-5 cursor-pointer items-center justify-center rounded-md border border-white/[0.1] bg-[#182030] text-slate-200 transition hover:border-[#0184FF]/60 hover:text-white sm:flex"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Desktop Utility Pills */}
            <div className="hidden items-center gap-1 border-l border-white/[0.08] pl-2 md:flex">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={handleRefresh}
                title="Sinkronkan Profil"
                className="cursor-pointer rounded-lg border border-white/[0.08] bg-[#090C12] p-1.5 text-slate-400 transition hover:border-white/20 hover:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#0184FF]' : ''}`} />
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => setMuted(toggleSoundMuted())}
                title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
                className={`cursor-pointer rounded-lg border p-1.5 transition ${
                  muted
                    ? 'border-rose-500/35 bg-rose-950/35 text-rose-300'
                    : 'border-white/[0.08] bg-[#090C12] text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  onLogout();
                }}
                title="Logout"
                className="cursor-pointer rounded-lg border border-white/[0.08] bg-[#090C12] p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Live Duel Invite / Toast Strip */}
      {(duelInviteBanner || challengeToast) && (
        <div className="shrink-0 space-y-1.5 px-3 pt-2 sm:px-5">
          <div className="mx-auto w-full max-w-6xl space-y-1.5">
            {duelInviteBanner && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/45 bg-[#182030] px-3 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <Swords className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <p className="text-slate-200">
                    <strong className="text-[#F59E0B]">{duelInviteBanner.fromUsername}</strong>{' '}
                    menantang Duel PvP · Room{' '}
                    <span className="font-mono font-bold text-[#60B0FF]">
                      {duelInviteBanner.roomCode}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playCardDrop();
                      onAcceptDuelInvite?.(duelInviteBanner);
                    }}
                    className="cursor-pointer rounded-lg bg-[#F59E0B] px-3 py-1 font-display text-xs font-bold uppercase text-slate-950 hover:bg-amber-400"
                  >
                    Gabung
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissDuelInvite?.()}
                    className="cursor-pointer rounded-lg border border-white/[0.08] bg-[#090C12] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {challengeToast && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#0184FF]/40 bg-[#182030] px-3 py-1.5 text-xs text-sky-100">
                <span>{challengeToast}</span>
                <button
                  type="button"
                  onClick={() => onDismissChallengeToast?.()}
                  className="cursor-pointer text-slate-400 hover:text-white"
                  aria-label="Tutup Notifikasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MAIN CONTENT STAGE */}
      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden px-3 py-2.5 sm:px-5 sm:py-3">
        {/* TAB 1: LOBBY HUB (1-Screen Mobile Tactical Game Hub) */}
        {activeTab === 'lobby' && (
          <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111622]">
            {/* Full-Bleed Showcase Illustration Background */}
            {showcaseChar && showcaseVisuals && (
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                <CharacterArt
                  src={showcaseVisuals.ultimateArt}
                  fallbackSrc={showcaseVisuals.fallbackUltimateArt}
                  alt={showcaseChar.name}
                  name={showcaseChar.name}
                  ambientColor={showcaseChar.ambientColor}
                  className="h-full w-full object-cover object-center opacity-55 sm:opacity-65"
                />
                {/* Layered Scrims for High Text Legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-[#090C12]/45 to-[#090C12]/70" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#090C12]/80 via-transparent to-[#090C12]/65" />
              </div>
            )}

            {/* Top Overlay Row: Featured Operative Info (Left) + Floating Side Rail (Right) */}
            <div className="relative z-10 flex items-start justify-between gap-2 p-3 sm:p-5">
              {/* Featured Operative Info */}
              {showcaseChar && (
                <div className="min-w-0 max-w-[76%] sm:max-w-md">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-[#F59E0B]/40 bg-[#090C12]/85 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F59E0B]">
                      {showcaseChar.pool === 'limited' ? 'S-Limited' : 'S-Standard'}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${showcaseElement.badgeClass}`}
                    >
                      {showcaseElement.code}
                    </span>
                    {showcaseVisuals?.isAltSkin && (
                      <span className="rounded-md border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-rose-200">
                        Alt Skin
                      </span>
                    )}
                  </div>

                  <h1 className="mt-1.5 truncate font-display text-xl font-bold tracking-tight text-white sm:text-3xl">
                    {showcaseChar.name}
                  </h1>
                  <p className="truncate text-xs text-slate-300 sm:text-sm">
                    {showcaseVisuals?.skin ? showcaseVisuals.skin.name : showcaseChar.title}
                  </p>

                  {/* Compact Tabular Telemetry */}
                  <div className="mt-2 inline-flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#090C12]/80 px-2.5 py-1 font-mono text-[10.5px] tabular-nums backdrop-blur-xs">
                    <span className="text-emerald-300">
                      <span className="text-slate-500">HP </span>
                      {showcaseChar.maxHp}
                    </span>
                    <span className="text-[#F59E0B]">
                      <span className="text-slate-500">ATK </span>
                      {showcaseChar.baseAtk}
                    </span>
                    <span className="text-[#60B0FF]">
                      <span className="text-slate-500">SPD </span>
                      {showcaseChar.speed}
                    </span>
                  </div>
                </div>
              )}

              {/* Floating Side Rail */}
              <aside
                aria-label="Akses Cepat"
                className="flex shrink-0 flex-col gap-1.5 rounded-xl border border-white/[0.08] bg-[#090C12]/85 p-1.5 backdrop-blur-xs"
              >
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenFriends?.();
                  }}
                  title="Friends & Direct Chat"
                  className="relative flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#111622] px-2.5 py-2 text-slate-200 transition hover:border-[#0184FF]/60 hover:text-white sm:justify-start"
                >
                  <UserPlus className="h-4 w-4 shrink-0 text-[#0184FF]" />
                  <span className="hidden font-mono text-[10.5px] font-semibold uppercase tracking-wider sm:inline">
                    Friends
                  </span>
                  {totalSocialBadge > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex min-w-[17px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold leading-4 text-white tabular-nums sm:static sm:ml-auto">
                      {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenQuest?.();
                  }}
                  title="Event Quest: Gratis Mahoraga"
                  className="relative flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#111622] px-2.5 py-2 text-slate-200 transition hover:border-[#F59E0B]/60 hover:text-white sm:justify-start"
                >
                  <Gift className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <span className="hidden font-mono text-[10.5px] font-semibold uppercase tracking-wider sm:inline">
                    Event
                  </span>
                  <span
                    className={`hidden rounded px-1 py-0 font-mono text-[9px] font-bold tabular-nums sm:ml-auto sm:inline ${
                      canClaimMahoraga
                        ? 'bg-[#F59E0B] text-slate-950'
                        : 'bg-[#182030] text-slate-300'
                    }`}
                  >
                    {questDoneCount}/4
                  </span>
                  {canClaimMahoraga && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] sm:hidden" />
                  )}
                </button>

                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenGuide?.();
                  }}
                  title="Panduan Duel & Codex"
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#111622] px-2.5 py-2 text-slate-200 transition hover:border-[#0184FF]/60 hover:text-white sm:justify-start"
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-sky-400" />
                  <span className="hidden font-mono text-[10.5px] font-semibold uppercase tracking-wider sm:inline">
                    Codex
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenPatchNotes?.();
                  }}
                  title="Patch Notes"
                  className="relative flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#111622] px-2.5 py-2 text-slate-200 transition hover:border-[#F59E0B]/60 hover:text-white sm:justify-start"
                >
                  <FileText className="h-4 w-4 shrink-0 text-slate-300" />
                  <span className="hidden font-mono text-[10.5px] font-semibold uppercase tracking-wider sm:inline">
                    {APP_VERSION_LABEL}
                  </span>
                  {hasUnreadPatchNotes && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-rose-500 sm:static sm:ml-auto" />
                  )}
                </button>

                {/* Mobile-only compact utility row (SFX & Logout) */}
                <div className="mt-0.5 flex flex-col gap-1 border-t border-white/[0.08] pt-1.5 md:hidden">
                  <button
                    type="button"
                    onClick={() => setMuted(toggleSoundMuted())}
                    title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
                    className={`flex cursor-pointer items-center justify-center rounded-lg border p-2 transition ${
                      muted
                        ? 'border-rose-500/35 bg-rose-950/40 text-rose-300'
                        : 'border-white/[0.08] bg-[#111622] text-slate-300'
                    }`}
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      onLogout();
                    }}
                    title="Logout"
                    className="flex cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#111622] p-2 text-slate-400 hover:text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </aside>
            </div>

            {/* Bottom Overlay Dock: Active Squad Strip + Dominant PLAY / DUEL Control */}
            <div className="relative z-10 mt-auto grid gap-3 p-3 sm:p-5 lg:grid-cols-[1.15fr_1fr] lg:items-end">
              {/* Active Squad Strip (Tap unit to preview artwork) */}
              <div className="rounded-xl border border-white/[0.08] bg-[#090C12]/85 p-2.5 backdrop-blur-xs">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tim Aktif · {activeSquadChars.length}/4
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setActiveTab('roster');
                    }}
                    className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-wider text-[#0184FF] hover:text-[#60B0FF]"
                  >
                    Atur Tim →
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {activeSquadChars.map((char) => {
                    const visuals = resolveCharacterVisuals(char, player.equippedSkins);
                    const isPreviewed = showcaseChar?.id === char.id;
                    const el = ELEMENTS[char.element] || ELEMENTS.PUR;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          playCardSelect();
                          setFeaturedCharId(char.id);
                        }}
                        className={`group cursor-pointer overflow-hidden rounded-lg border p-1 text-left transition ${
                          isPreviewed
                            ? 'border-[#0184FF] bg-[#182030]'
                            : 'border-white/[0.08] bg-[#111622] hover:border-white/25'
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden rounded-md bg-[#090C12]">
                          <CharacterArt
                            src={visuals.portrait}
                            fallbackSrc={visuals.fallbackPortrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span
                            className={`absolute left-1 top-1 rounded border px-1 py-0 font-mono text-[7px] font-bold ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                          {visuals.isAltSkin && (
                            <span className="absolute bottom-1 right-1 rounded bg-[#F59E0B] px-1 py-0 font-mono text-[6.5px] font-extrabold text-slate-950">
                              ALT
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-center font-display text-[10.5px] font-bold text-white">
                          {char.name.split(' ')[0]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dominant PLAY / DUEL Action Hub */}
              <div className="rounded-xl border border-white/[0.08] bg-[#111622]/95 p-3 shadow-2xl">
                {/* Mode Toggle: VS AI vs PvP */}
                <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#090C12] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setPlayMode('solo');
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                      playMode === 'solo'
                        ? 'bg-[#182030] text-white border border-[#0184FF]/50'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bot className="h-3.5 w-3.5 text-[#0184FF]" />
                    <span>VS AI</span>
                    <span className="font-mono text-[9px] tabular-nums text-sky-300">+100</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setPlayMode('pvp');
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                      playMode === 'pvp'
                        ? 'bg-[#182030] text-white border border-[#F59E0B]/50'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>PvP Arena</span>
                    <span className="font-mono text-[9px] tabular-nums text-[#F59E0B]">+135</span>
                  </button>
                </div>

                {playMode === 'solo' && !pvpRoomState?.active ? (
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardDrop();
                      onStartSolo(resolvedActiveSquad);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#0184FF] px-4 py-3.5 text-left text-white shadow-lg shadow-[#0184FF]/20 transition hover:bg-[#1a92ff] active:scale-[0.99]"
                  >
                    <div>
                      <span className="block font-display text-base font-bold uppercase tracking-wider sm:text-lg">
                        Play Duel
                      </span>
                      <span className="block font-mono text-[10px] text-sky-100/90">
                        Solo Draft · Normal & Hard AI · +100 Shard / Win
                      </span>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
                      <Swords className="h-5 w-5" />
                    </div>
                  </button>
                ) : pvpRoomState?.active && pvpRoomState.role === 'host' ? (
                  <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090C12] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Room PvP Aktif
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playCardSelect();
                          onCancelPvpRoom();
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-slate-400 hover:text-rose-300"
                      >
                        <X className="h-3 w-3" /> Tutup
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#111622] px-3 py-2">
                      <span className="font-mono text-base font-extrabold tracking-widest tabular-nums text-[#F59E0B]">
                        {pvpRoomState.roomCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.08] bg-[#090C12] px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#60B0FF] hover:border-[#0184FF]/60"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Disalin' : 'Salin'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0184FF]" />
                      <span>Menunggu lawan bergabung...</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onMouseEnter={playMenuHover}
                      onClick={handleCreateRoom}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F59E0B] py-2.5 font-display text-sm font-bold uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 active:scale-[0.99]"
                    >
                      <Swords className="h-4 w-4" />
                      Buat Room PvP (+35% Shard)
                    </button>
                    <form onSubmit={handleJoinSubmit} className="flex gap-1.5">
                      <input
                        type="text"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="Kode Room (ASTRAL-XXXX)"
                        className="min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#090C12] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white placeholder:text-slate-600 focus:border-[#0184FF] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={pvpRoomState?.connecting}
                        className="cursor-pointer rounded-lg bg-[#0184FF] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1a92ff] disabled:opacity-60"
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
        )}

        {/* TAB 2: ROSTER */}
        {activeTab === 'roster' && (
          <RosterBuilder
            selectedIds={resolvedActiveSquad}
            ownedCharacters={ownedCharacters}
            equippedSkins={player.equippedSkins || {}}
            ownedSkins={player.ownedSkins || []}
            teamPresets={player.teamPresets || []}
            compactCards
            onChangeSelectedIds={(nextIds) => onUpdateActiveSquad?.(nextIds)}
            onSelectSkin={onSelectSkin}
            onSavePreset={onSavePreset}
            onGoToShop={() => setActiveTab('shop')}
            headerActions={
              <button
                type="button"
                onClick={() => {
                  playCardDrop();
                  onStartSolo(resolvedActiveSquad);
                }}
                className="cursor-pointer rounded-lg bg-[#0184FF] px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#1a92ff]"
              >
                Mulai Duel →
              </button>
            }
          />
        )}

        {/* TAB 3: SUMMON */}
        {activeTab === 'summon' && (
          <SummonScreen
            player={player}
            embedded
            onExchangeTicket={onExchangeTicket}
            onSummon={onSummon}
            onOpenTopUp={onOpenTopUp}
          />
        )}

        {/* TAB 4: SHOP */}
        {activeTab === 'shop' && (
          <ShopScreen
            player={player}
            onBuySkin={onBuySkin}
            onToggleEquipSkin={onToggleEquipSkin}
            onOpenTopUp={onOpenTopUp}
          />
        )}
      </main>

      {/* 3. LOCKED BOTTOM TAB BAR (Lobby, Roster, Summon, Shop) */}
      <nav
        aria-label="Navigasi Utama"
        className="shrink-0 border-t border-white/[0.08] bg-[#111622] px-2 py-1.5 sm:px-5"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-4 gap-1.5">
          {BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  setActiveTab(tab.id);
                }}
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 font-display text-[10.5px] font-bold uppercase tracking-wider transition sm:flex-row sm:gap-2 sm:py-2.5 sm:text-xs ${
                  isActive
                    ? 'bg-[#182030] text-white border border-[#0184FF]/55'
                    : 'border border-transparent text-slate-400 hover:bg-[#182030]/60 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#0184FF]' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
