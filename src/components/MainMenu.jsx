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
  resolveCharacterVisuals,
  resolveCosmeticRefVisual,
} from '../data/skins.js';
import {
  APP_VERSION_LABEL,
  EVENT_QUESTS_CONFIG,
  areAllEventQuestsComplete,
} from '../engine/gachaEngine.js';
import { generateRoomCode, normalizeRoomCode } from '../engine/pvpSync.js';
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
import AstralEmblem from './AstralEmblem.jsx';
import CharacterArt from './CharacterArt.jsx';
import RosterBuilder from './RosterBuilder.jsx';
import ShopScreen from './ShopScreen.jsx';
import SummonScreen from './SummonScreen.jsx';
import ThemeSwitcher from './ThemeSwitcher.jsx';

const PRIMARY_TABS = [
  { id: 'lobby', label: 'Lobby', icon: Compass },
  { id: 'roster', label: 'Roster', icon: Users },
  { id: 'summon', label: 'Summon', icon: Sparkles },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
];

export default function MainMenu({
  player,
  themeMode = 'dark',
  onChangeTheme,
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
  const [showDuelPicker, setShowDuelPicker] = useState(false);
  const [duelPickerTab, setDuelPickerTab] = useState('solo'); // 'solo' | 'pvp'
  const [featuredCharId, setFeaturedCharId] = useState(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);

  useEffect(() => {
    if (pvpRoomState?.active) {
      setActiveTab('lobby');
      setDuelPickerTab('pvp');
      setShowDuelPicker(true);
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
  const activeNavMeta = PRIMARY_TABS.find((t) => t.id === activeTab) || PRIMARY_TABS[0];
  const isLobby = activeTab === 'lobby';

  const renderCurrencyStrip = (overArtwork = false) => (
    <div className="flex shrink-0 items-center gap-2">
      <div
        title="Astral Shard"
        className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[13px] font-semibold tabular-nums backdrop-blur-xs ${
          overArtwork
            ? 'bg-black/40 text-white'
            : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
        }`}
      >
        <Coins className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
        <span>{(player.astralShards || 0).toLocaleString()}</span>
      </div>

      <div
        title="Astral Prism"
        className={`inline-flex items-center gap-1.5 rounded-[4px] py-1 pl-2.5 pr-1 text-[13px] font-semibold tabular-nums backdrop-blur-xs ${
          overArtwork
            ? 'bg-black/40 text-[#E5C89B]'
            : 'bg-[var(--bg-canvas)] text-[var(--accent-gold)]'
        }`}
      >
        <Gem className="h-3.5 w-3.5 shrink-0" />
        <span>{(player.astralPrisms || 0).toLocaleString()}</span>
        <button
          type="button"
          onClick={() => {
            playCardSelect();
            onOpenTopUp?.();
          }}
          title="Top-Up Astral Prism"
          aria-label="Top-Up Astral Prism"
          className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[3px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          playCardSelect();
          setActiveTab('summon');
        }}
        title={`F2P Ticket: ${player.f2pTickets || 0} · Paid Ticket: ${player.paidTickets || 0}`}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[13px] font-semibold tabular-nums backdrop-blur-xs transition hover:opacity-85 active:scale-[0.97] ${
          overArtwork
            ? 'bg-black/40 text-white'
            : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
        }`}
      >
        <Ticket className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
        <span>
          {player.f2pTickets || 0}
          <span className="mx-0.5 opacity-45">/</span>
          <span className="text-[#C8A97E]">{player.paidTickets || 0}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={handleRefresh}
        title="Sinkronkan Data"
        aria-label="Sinkronkan Data"
        className={`hidden cursor-pointer rounded-[4px] p-2 backdrop-blur-xs transition sm:inline-flex active:scale-[0.97] ${
          overArtwork
            ? 'bg-black/40 text-white/80 hover:text-white'
            : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${
            refreshing ? 'animate-spin text-[var(--accent-astral)]' : ''
          }`}
        />
      </button>
    </div>
  );

  return (
    <div
      className={`cyber-duel-bg relative flex h-[100dvh] w-full overflow-hidden text-[var(--text-primary)] ${
        activeTab === 'roster' ? 'roster-no-select select-none' : ''
      }`}
    >
      {/* ================================================================
          DESKTOP LEFT SIDEBAR (Clean Editorial Rail, md: ke atas)
         ================================================================ */}
      <aside
        aria-label="Navigasi Utama"
        className="hidden w-[240px] shrink-0 flex-col justify-between bg-[var(--bg-surface)] md:flex"
      >
        {/* Top Brand + Roomy Navigation */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 px-5 pt-7 pb-6">
            <div className="flex items-center gap-3">
              <AstralEmblem className="h-7 w-7 shrink-0 text-[var(--text-primary)]" />
              <div className="min-w-0">
                <h2 className="truncate font-display text-[16px] font-bold leading-tight text-[var(--text-primary)]">
                  Astral Division
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Chaos Card Duel
                </p>
              </div>
            </div>
          </div>

          <nav
            aria-label="Menu Sidebar"
            className="flex-1 space-y-1 overflow-y-auto px-3 py-1"
          >
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playSfx('tab_switch');
                    setActiveTab(tab.id);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-4 py-3 text-left text-[14px] transition-all duration-150 active:scale-[0.97] ${
                    isActive
                      ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/50 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[var(--accent-astral)]' : ''
                    }`}
                  />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent-astral)]" />
                  )}
                </button>
              );
            })}

            <div className="pt-4">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  onOpenGuide?.();
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-4 py-3 text-left text-[14px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)]/50 hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>Codex</span>
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  onOpenQuest?.();
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-4 py-3 text-left text-[14px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)]/50 hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <Gift className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <span>Quests</span>
                <span
                  className={`ml-auto text-[13px] font-semibold tabular-nums ${
                    canClaimMahoraga
                      ? 'text-[var(--accent-gold)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {questDoneCount}/4
                </span>
              </button>
            </div>
          </nav>
        </div>

        {/* Clean Bottom Footer: Profile, 3 Utilities & Single Start Duel CTA */}
        <div className="shrink-0 space-y-3.5 px-4 pb-5 pt-3">
          {/* Compact Player Row */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playSfx('modal_open');
                onOpenProfile?.();
              }}
              title="Buka Profil"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-[4px] px-1.5 py-1.5 text-left transition hover:bg-[var(--bg-elevated)]/60 active:scale-[0.97]"
            >
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-[4px] bg-[var(--bg-elevated)]">
                <CharacterArt
                  src={avatarVisual.src}
                  fallbackSrc={avatarVisual.fallbackSrc}
                  alt={player.username}
                  name={player.username}
                  ambientColor={avatarVisual.character?.ambientColor}
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold leading-tight text-[var(--text-primary)]">
                  {player.username}
                </span>
                <span className="block text-[12px] tabular-nums text-[var(--text-secondary)]">
                  {player.wins}W · {player.losses}L ({winrate}%)
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMuted(toggleSoundMuted())}
              title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
              aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
              className="cursor-pointer rounded-[4px] p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[var(--accent-coral)]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playCardSelect();
                onLogout();
              }}
              title="Keluar"
              aria-label="Keluar"
              className="cursor-pointer rounded-[4px] p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-coral)] active:scale-[0.97]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          {/* 3 Utilities: Friends, Patch Notes, Theme Switcher */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  onOpenFriends?.();
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
                <span className="truncate">Friends</span>
                {totalSocialBadge > 0 && (
                  <span className="ml-auto inline-flex min-w-[18px] items-center justify-center rounded-[3px] bg-[var(--accent-coral)] px-1 text-[11px] font-semibold text-white tabular-nums">
                    {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
                  </span>
                )}
              </button>

              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  onOpenPatchNotes?.();
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] active:scale-[0.97]"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                <span className="truncate">Patch Notes</span>
                {hasUnreadPatchNotes && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]" />
                )}
              </button>
            </div>

            <ThemeSwitcher themeMode={themeMode} onChangeTheme={onChangeTheme} />
          </div>

          {/* Single Primary CTA */}
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playSfx('modal_open');
              setShowDuelPicker(true);
            }}
            className="flex w-full cursor-pointer items-center justify-between rounded-[4px] bg-[var(--cta-bg)] px-4 py-3 text-left text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
          >
            <span className="font-display text-[15px] font-bold">
              {pvpRoomState?.active ? `PvP Room · ${pvpRoomState.roomCode}` : 'Start Duel'}
            </span>
            <Swords className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </aside>

      {/* ================================================================
          RIGHT STAGE COLUMN
         ================================================================ */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header: Mobile always visible; Desktop only on Roster/Summon/Shop */}
        <header
          className={`shrink-0 bg-[var(--bg-surface)] px-3 py-2.5 sm:px-6 ${
            isLobby ? 'md:hidden' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                onOpenProfile?.();
              }}
              className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[4px] py-0.5 pr-2 text-left transition active:scale-[0.97] md:hidden"
            >
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-[4px] bg-[var(--bg-elevated)]">
                <CharacterArt
                  src={avatarVisual.src}
                  fallbackSrc={avatarVisual.fallbackSrc}
                  alt={player.username}
                  name={player.username}
                  ambientColor={avatarVisual.character?.ambientColor}
                />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-[var(--text-primary)]">
                  {player.username}
                </span>
                <span className="block text-[12px] tabular-nums text-[var(--text-secondary)]">
                  {player.wins}W · {player.losses}L
                </span>
              </div>
            </button>

            <div className="hidden items-center gap-3 md:flex">
              <h1 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
                {activeNavMeta.label}
              </h1>
            </div>

            <div className="flex items-center gap-1.5">
              {renderCurrencyStrip(false)}
              <div className="md:hidden">
                <ThemeSwitcher compact themeMode={themeMode} onChangeTheme={onChangeTheme} />
              </div>
            </div>
          </div>
        </header>

        {/* Live Duel Invite / Toast Strip */}
        {(duelInviteBanner || challengeToast) && (
          <div className="relative z-30 shrink-0 space-y-1.5 bg-[var(--bg-surface)] px-3 py-2 sm:px-6">
            {duelInviteBanner && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-elevated)] px-3.5 py-2">
                <div className="flex items-center gap-2 text-[13px]">
                  <Swords className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                  <p className="text-[var(--text-primary)]">
                    <strong className="text-[var(--accent-gold)]">
                      {duelInviteBanner.fromUsername}
                    </strong>{' '}
                    menantang Duel PvP ({duelInviteBanner.roomCode})
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playCardDrop();
                      onAcceptDuelInvite?.(duelInviteBanner);
                    }}
                    className="cursor-pointer rounded-[4px] bg-[var(--cta-bg)] px-3 py-1 text-[13px] font-semibold text-[var(--cta-text)] active:scale-[0.97]"
                  >
                    Gabung
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissDuelInvite?.()}
                    className="cursor-pointer rounded-[4px] px-2 py-1 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {challengeToast && (
              <div className="flex items-center justify-between gap-2 px-1 py-1 text-[13px] text-[var(--text-primary)]">
                <span>{challengeToast}</span>
                <button
                  type="button"
                  onClick={() => onDismissChallengeToast?.()}
                  className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Tutup Notifikasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* MAIN STAGE */}
        <main
          className={`flex min-h-0 flex-1 flex-col overflow-hidden ${
            isLobby ? '' : 'p-3 sm:p-5'
          }`}
        >
          {activeTab === 'lobby' && (
            <div
              key="stage-lobby"
              className="animate-tactical-enter relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden bg-[#0D0F13]"
            >
              {/* Open Full-Bleed Key Art Showcase (Zero Borders) */}
              {showcaseChar && showcaseVisuals && (
                <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                  <CharacterArt
                    src={showcaseVisuals.ultimateArt}
                    fallbackSrc={showcaseVisuals.fallbackUltimateArt}
                    alt={showcaseChar.name}
                    name={showcaseChar.name}
                    ambientColor={showcaseChar.ambientColor}
                    className="animate-astral-breathe h-full w-full object-cover object-center"
                  />
                  {/* Soft Scrims for Legibility in Any Theme */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(11,13,17,0.36) 0%, rgba(11,13,17,0.06) 44%, rgba(11,13,17,0.74) 84%, rgba(11,13,17,0.92) 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(11,13,17,0.68) 0%, rgba(11,13,17,0.12) 48%, transparent 100%)',
                    }}
                  />
                  <div className="absolute -right-14 -top-14 opacity-[0.06]">
                    <AstralEmblem className="h-80 w-80 text-white" spinSlow />
                  </div>
                </div>
              )}

              {/* Top Floating Utility Strip */}
              <div className="relative z-10 flex items-start justify-between gap-3 p-4 sm:p-6">
                <p className="hidden text-[13px] font-medium text-white/70 md:block">
                  Astral Division · {APP_VERSION_LABEL}
                </p>

                <div className="hidden md:flex">{renderCurrencyStrip(true)}</div>

                {/* Mobile Floating Quick Utilities (< md) */}
                <div className="ml-auto flex items-center gap-1.5 md:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('modal_open');
                      onOpenFriends?.();
                    }}
                    title="Friends"
                    className="relative flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white backdrop-blur-xs active:scale-[0.97]"
                  >
                    <UserPlus className="h-4 w-4 text-[#0184FF]" />
                    {totalSocialBadge > 0 && (
                      <span className="absolute -right-1 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-[3px] bg-[#C76D6D] px-1 text-[10px] font-semibold leading-[15px] text-white tabular-nums">
                        {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('modal_open');
                      onOpenQuest?.();
                    }}
                    title="Quests"
                    className="relative flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white backdrop-blur-xs active:scale-[0.97]"
                  >
                    <Gift className="h-4 w-4 text-[#C8A97E]" />
                    {canClaimMahoraga && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#C8A97E]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('modal_open');
                      onOpenGuide?.();
                    }}
                    title="Codex"
                    className="flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white backdrop-blur-xs active:scale-[0.97]"
                  >
                    <BookOpen className="h-4 w-4 text-[#0184FF]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('modal_open');
                      onOpenPatchNotes?.();
                    }}
                    title="Patch Notes"
                    className="relative flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white backdrop-blur-xs active:scale-[0.97]"
                  >
                    <FileText className="h-4 w-4 text-white/85" />
                    {hasUnreadPatchNotes && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#C76D6D]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted(toggleSoundMuted())}
                    title="Suara"
                    className="flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white backdrop-blur-xs active:scale-[0.97]"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4 text-[#C76D6D]" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      onLogout();
                    }}
                    title="Keluar"
                    className="flex cursor-pointer items-center justify-center rounded-[4px] bg-black/45 p-2 text-white/85 backdrop-blur-xs hover:text-[#C76D6D] active:scale-[0.97]"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Open Typography + Frameless 4-Character Strip */}
              <div className="relative z-10 mt-auto flex flex-col gap-5 px-5 pb-6 sm:px-9 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
                {/* Large Typographic Character Name & Subtitle Directly on Artwork */}
                {showcaseChar && (
                  <div
                    className="max-w-xl space-y-1.5"
                    style={{ textShadow: '0 2px 18px rgba(0, 0, 0, 0.78)' }}
                  >
                    <p className="text-[13px] font-medium text-[#E2C69B]">
                      {showcaseChar.pool === 'limited' ? 'S-Limited' : 'S-Standard'}
                      {' · '}
                      <span className="text-white/85">{showcaseElement.label}</span>
                      {showcaseVisuals?.isAltSkin && (
                        <span className="text-[#62B0FF]"> · Alt View</span>
                      )}
                    </p>

                    <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-[36px]">
                      {showcaseChar.name}
                    </h1>

                    <p className="font-display text-[16px] font-semibold text-white/85">
                      {showcaseVisuals?.skin ? showcaseVisuals.skin.name : showcaseChar.title}
                    </p>

                    <div className="flex items-center gap-5 pt-1 text-[13px] font-medium tabular-nums text-white/85">
                      <span>
                        <span className="text-white/60">HP </span>
                        <strong className="text-[#86CFA4]">{showcaseChar.maxHp}</strong>
                      </span>
                      <span>
                        <span className="text-white/60">ATK </span>
                        <strong className="text-[#E2C69B]">{showcaseChar.baseAtk}</strong>
                      </span>
                      <span>
                        <span className="text-white/60">SPD </span>
                        <strong className="text-[#62B0FF]">{showcaseChar.speed}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Frameless 4-Character Active Squad Strip */}
                <div className="flex flex-col gap-2.5 sm:items-end">
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-[13px] font-medium text-white/75">
                      Tim Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setActiveTab('roster');
                      }}
                      className="cursor-pointer text-[13px] font-semibold text-[#62B0FF] transition hover:text-white active:scale-[0.97]"
                    >
                      Atur Roster →
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-3 sm:w-[336px]">
                    {activeSquadChars.map((char) => {
                      const visuals = resolveCharacterVisuals(char, player.equippedSkins);
                      const isPreviewed = showcaseChar?.id === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => {
                            playCardSelect();
                            setFeaturedCharId(char.id);
                          }}
                          className={`group cursor-pointer text-left transition-all duration-150 active:scale-[0.97] ${
                            isPreviewed
                              ? '-translate-y-0.5 opacity-100'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#111317] shadow-lg">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                            />
                            {isPreviewed && (
                              <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#0184FF]" />
                            )}
                          </div>
                          <p
                            className={`mt-1.5 truncate text-center text-[13px] font-semibold ${
                              isPreviewed ? 'text-white' : 'text-white/75'
                            }`}
                            style={{ textShadow: '0 1px 8px rgba(0, 0, 0, 0.85)' }}
                          >
                            {char.name.split(' ')[0]}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Mobile Single Start Duel Button */}
                  <button
                    type="button"
                    onClick={() => {
                      playCardDrop();
                      setShowDuelPicker(true);
                    }}
                    className="mt-1 flex w-full cursor-pointer items-center justify-between rounded-[4px] bg-[#ECEEF2] px-4 py-3 text-[#111317] transition hover:opacity-90 active:scale-[0.97] md:hidden"
                  >
                    <span className="font-display text-[15px] font-bold">
                      {pvpRoomState?.active ? `PvP Room · ${pvpRoomState.roomCode}` : 'Start Duel'}
                    </span>
                    <Swords className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'roster' && (
            <div
              key="stage-roster"
              className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
            >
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
                      setShowDuelPicker(true);
                    }}
                    className="cursor-pointer rounded-[4px] bg-[var(--cta-bg)] px-3.5 py-1.5 font-display text-[13px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                  >
                    Start Duel →
                  </button>
                }
              />
            </div>
          )}

          {activeTab === 'summon' && (
            <div
              key="stage-summon"
              className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <SummonScreen
                player={player}
                embedded
                onExchangeTicket={onExchangeTicket}
                onSummon={onSummon}
                onOpenTopUp={onOpenTopUp}
              />
            </div>
          )}

          {activeTab === 'shop' && (
            <div
              key="stage-shop"
              className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <ShopScreen
                player={player}
                onBuySkin={onBuySkin}
                onToggleEquipSkin={onToggleEquipSkin}
                onOpenTopUp={onOpenTopUp}
              />
            </div>
          )}
        </main>

        {/* MOBILE BOTTOM NAVIGATION BAR (< md) */}
        <nav
          aria-label="Navigasi Mobile"
          className="shrink-0 bg-[var(--bg-surface)] px-2 py-2 md:hidden"
        >
          <div className="mx-auto grid w-full grid-cols-4 gap-1.5">
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    setActiveTab(tab.id);
                  }}
                  className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[4px] py-1.5 text-[12px] font-semibold transition active:scale-[0.97] ${
                    isActive
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[var(--accent-astral)]' : ''
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* ================================================================
          PLAY MODE SELECTOR MODAL (VS AI vs PvP Arena)
         ================================================================ */}
      {showDuelPicker && (
        <div
          className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] px-4 backdrop-blur-xs"
          onClick={() => setShowDuelPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-enter w-full max-w-md overflow-hidden rounded-[4px] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-bold text-[var(--text-primary)]">
                  Pilih Mode Duel
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Tim aktif siap bertempur ({activeSquadChars.length}/4 operatif).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setShowDuelPicker(false);
                }}
                className="cursor-pointer rounded-[4px] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
                aria-label="Tutup Pemilih Mode"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] p-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setDuelPickerTab('solo');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-[3px] py-2.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                  duelPickerTab === 'solo'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Bot className="h-4 w-4 text-[var(--accent-astral)]" />
                <span>VS AI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setDuelPickerTab('pvp');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-[3px] py-2.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                  duelPickerTab === 'pvp'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Users className="h-4 w-4 text-[var(--accent-gold)]" />
                <span>PvP Arena</span>
              </button>
            </div>

            <div className="mt-4">
              {duelPickerTab === 'solo' ? (
                <div className="space-y-4">
                  <div className="rounded-[4px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
                    <p className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                      Solo Simulation (Normal & Hard AI)
                    </p>
                    <p className="mt-1">
                      Menangkan duel untuk memperoleh{' '}
                      <strong className="tabular-nums text-[var(--accent-astral)]">
                        +100 Astral Shard
                      </strong>{' '}
                      dan progres misi Event Quest.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playCardDrop();
                      setShowDuelPicker(false);
                      onStartSolo(resolvedActiveSquad);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[4px] bg-[var(--cta-bg)] px-4 py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                  >
                    <span>Masuk Solo Draft</span>
                    <Swords className="h-4 w-4" />
                  </button>
                </div>
              ) : pvpRoomState?.active && pvpRoomState.role === 'host' ? (
                <div className="space-y-3 rounded-[4px] bg-[var(--bg-canvas)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      Room PvP Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        onCancelPvpRoom();
                      }}
                      className="cursor-pointer text-[13px] font-medium text-[var(--accent-coral)] hover:underline"
                    >
                      Batalkan
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] px-3.5 py-2.5">
                    <span className="font-display text-[18px] font-bold tracking-wide tabular-nums text-[var(--accent-gold)]">
                      {pvpRoomState.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] font-semibold text-[var(--accent-astral)] active:scale-[0.97]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-astral)]" />
                    <span>Menunggu lawan bergabung ke room...</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-[4px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
                    <p className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                      PvP Realtime Arena
                    </p>
                    <p className="mt-1">
                      Hadiah kemenangan +35% lebih besar:{' '}
                      <strong className="tabular-nums text-[var(--accent-gold)]">
                        +135 Astral Shard
                      </strong>
                      .
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                  >
                    <Swords className="h-4 w-4" />
                    Buat Room PvP
                  </button>

                  <form onSubmit={handleJoinSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="Masukkan kode room (ASTRAL-XXXX)"
                      className="min-w-0 flex-1 rounded-[4px] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px] font-medium uppercase tracking-wide text-[var(--text-primary)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--text-secondary)]/65 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)]"
                    />
                    <button
                      type="submit"
                      disabled={pvpRoomState?.connecting}
                      className="cursor-pointer rounded-[4px] bg-[var(--bg-elevated)] px-4 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] transition hover:opacity-90 active:scale-[0.97] disabled:opacity-60"
                    >
                      {pvpRoomState?.connecting ? '...' : 'Gabung'}
                    </button>
                  </form>

                  {pvpRoomState?.error && (
                    <p className="text-[13px] text-[var(--accent-coral)]">
                      {pvpRoomState.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
