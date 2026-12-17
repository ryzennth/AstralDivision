import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Coins,
  Copy,
  Gem,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Swords,
  Ticket,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AVAILABLE_CHARACTERS,
  STARTER_CHARACTER_IDS,
  getCharacterById,
} from '../data/characters.js';
import {
  SKINS,
  resolveCharacterVisuals,
  resolveCosmeticRefVisual,
} from '../data/skins.js';
import {
  APP_VERSION_LABEL,
  BANNERS,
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
import { playMenuHover } from '../utils/soundFx.js';
import AstralEmblem from './AstralEmblem.jsx';
import CharacterArt from './CharacterArt.jsx';
import RosterBuilder from './RosterBuilder.jsx';
import ShopScreen from './ShopScreen.jsx';
import SummonScreen from './SummonScreen.jsx';
import ThemeSwitcher from './ThemeSwitcher.jsx';

const LOBBY_CATEGORY_TABS = [
  { id: 'play', label: 'Play' },
  { id: 'division', label: 'Division' },
  { id: 'market', label: 'Market' },
];

const SUBVIEW_TABS = [
  { id: 'lobby', label: 'Lobby' },
  { id: 'roster', label: 'Roster' },
  { id: 'summon', label: 'Summon' },
  { id: 'shop', label: 'Shop' },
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
  const [activeView, setActiveView] = useState('lobby'); // 'lobby' | 'roster' | 'summon' | 'shop'
  const [lobbyCategory, setLobbyCategory] = useState('division'); // 'play' | 'division' | 'market'
  const [hoveredPillarId, setHoveredPillarId] = useState(null);
  const [selectedPillarId, setSelectedPillarId] = useState(null);

  const [showDuelPicker, setShowDuelPicker] = useState(false);
  const [duelPickerTab, setDuelPickerTab] = useState('solo'); // 'solo' | 'pvp'
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    return subscribeSoundMuted(setMuted);
  }, []);

  useEffect(() => {
    if (pvpRoomState?.active) {
      setActiveView('lobby');
      setDuelPickerTab('pvp');
      setShowDuelPicker(true);
    }
  }, [pvpRoomState?.active]);

  const ownedCharacters = player.ownedCharacters || STARTER_CHARACTER_IDS;
  const ownedSkins = player.ownedSkins || [];
  const equippedSkins = player.equippedSkins || {};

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

  const leadSquadChar = activeSquadChars[0] || AVAILABLE_CHARACTERS[0];
  const leadSquadVisuals = resolveCharacterVisuals(leadSquadChar, equippedSkins);

  const featuredBanner = BANNERS[0];
  const featuredBannerChar =
    getCharacterById(featuredBanner?.featuredId) ||
    getCharacterById('han') ||
    getCharacterById('kurumi');

  const featuredSkin = SKINS[0];
  const featuredSkinBase = getCharacterById(featuredSkin?.characterId);
  const secondarySkin = SKINS[1] || SKINS[0];
  const secondarySkinBase = getCharacterById(secondarySkin?.characterId);

  const duelHeroChar = getCharacterById('tohka') || getCharacterById('han') || leadSquadChar;
  const duelHeroVisuals = resolveCharacterVisuals(duelHeroChar, equippedSkins);

  const soloChar = getCharacterById('riku-mugen') || leadSquadChar;
  const pvpChar = getCharacterById('gojo') || getCharacterById('sukuna');
  const mahoragaChar = getCharacterById('mahoraga');
  const codexChar = getCharacterById('aileen') || getCharacterById('rihan');
  const patchChar = getCharacterById('karin') || getCharacterById('origami');

  const questDoneCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (player.eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const canClaimMahoraga =
    areAllEventQuestsComplete(player.eventQuests) &&
    !player.eventQuests?.mahoragaClaimed;

  const totalSocialBadge = pendingFriendCount + unreadMessageCount;
  const avatarVisual = resolveCosmeticRefVisual(player.profileAvatar, 'portrait');

  const handleCopyCode = async () => {
    if (!pvpRoomState?.roomCode) return;
    try {
      await navigator.clipboard.writeText(pvpRoomState.roomCode);
      setCopied(true);
      playSfx('tab_switch');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback noop
    }
  };

  const handleCreateRoom = () => {
    playSfx('card_pick');
    const code = generateRoomCode();
    onCreatePvpRoom(code);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const code = normalizeRoomCode(joinCodeInput);
    if (!code) return;
    playSfx('card_pick');
    onJoinPvpRoom(code);
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    playSfx('tab_switch');
    await onRefreshStats?.();
    setRefreshing(false);
  };

  // Pillar Cards per Segmented Category Tab
  const pillarCardsByCategory = {
    division: [
      {
        id: 'div-roster',
        title: 'Roster',
        subtitle: 'Manage squad & skins',
        badge: `${ownedCharacters.length}/${AVAILABLE_CHARACTERS.length} Units`,
        badgeGold: false,
        artSrc: leadSquadVisuals.ultimateArt,
        fallbackSrc: leadSquadVisuals.fallbackUltimateArt || leadSquadVisuals.portrait,
        artName: leadSquadChar?.name || 'Roster',
        ambientColor: leadSquadChar?.ambientColor,
        onEnter: () => setActiveView('roster'),
      },
      {
        id: 'div-summon',
        title: 'Summon',
        subtitle: 'Recruit astral units',
        badge: `Pity ${player.pityCounter || 0}/90`,
        badgeGold: true,
        artSrc: featuredBannerChar?.ultimateArt,
        fallbackSrc: featuredBannerChar?.portrait,
        artName: featuredBannerChar?.name || 'Summon',
        ambientColor: featuredBannerChar?.ambientColor,
        onEnter: () => setActiveView('summon'),
      },
      {
        id: 'div-play-duel',
        title: 'Play Duel',
        subtitle: 'Enter tactical duel',
        badge: pvpRoomState?.active ? `PvP · ${pvpRoomState.roomCode}` : 'VS AI · PvP',
        badgeGold: false,
        artSrc: duelHeroVisuals.ultimateArt,
        fallbackSrc: duelHeroVisuals.fallbackUltimateArt || duelHeroVisuals.portrait,
        artName: duelHeroChar?.name || 'Play Duel',
        ambientColor: duelHeroChar?.ambientColor,
        onEnter: () => {
          playSfx('modal_open');
          setShowDuelPicker(true);
        },
      },
      {
        id: 'div-shop',
        title: 'Shop',
        subtitle: 'Costumes & tactical items',
        badge: `${ownedSkins.length}/${SKINS.length} Skins`,
        badgeGold: true,
        artSrc: featuredSkin?.ultimateUrl,
        fallbackSrc: featuredSkin?.portraitUrl || featuredSkinBase?.ultimateArt,
        artName: featuredSkin?.name || 'Shop',
        ambientColor: featuredSkinBase?.ambientColor,
        onEnter: () => setActiveView('shop'),
      },
    ],
    play: [
      {
        id: 'play-solo',
        title: 'Solo Simulation',
        subtitle: 'Battle adaptive tactical AI',
        badge: 'VS AI · +100 Shard',
        badgeGold: false,
        artSrc: soloChar?.ultimateArt,
        fallbackSrc: soloChar?.portrait,
        artName: soloChar?.name || 'Solo Simulation',
        ambientColor: soloChar?.ambientColor,
        onEnter: () => onStartSolo?.(resolvedActiveSquad),
      },
      {
        id: 'play-pvp',
        title: 'PvP Duel',
        subtitle: 'Friends & room matchmaking',
        badge: 'Realtime · +135 Shard',
        badgeGold: false,
        artSrc: pvpChar?.ultimateArt,
        fallbackSrc: pvpChar?.portrait,
        artName: pvpChar?.name || 'PvP Duel',
        ambientColor: pvpChar?.ambientColor,
        onEnter: () => {
          playSfx('modal_open');
          setDuelPickerTab('pvp');
          setShowDuelPicker(true);
        },
      },
      {
        id: 'play-quests',
        title: 'Event Quests',
        subtitle: 'Claim S-Limited Mahoraga',
        badge: canClaimMahoraga ? 'Claim Ready' : `${questDoneCount}/4 Misi`,
        badgeGold: true,
        artSrc: mahoragaChar?.ultimateArt,
        fallbackSrc: mahoragaChar?.portrait,
        artName: mahoragaChar?.name || 'Event Quests',
        ambientColor: mahoragaChar?.ambientColor,
        onEnter: () => {
          playSfx('modal_open');
          onOpenQuest?.();
        },
      },
    ],
    market: [
      {
        id: 'mkt-skins',
        title: 'Featured Skins',
        subtitle: 'Date A Live Christmas edition',
        badge: 'Silent Night',
        badgeGold: true,
        artSrc: secondarySkin?.ultimateUrl,
        fallbackSrc: secondarySkin?.portraitUrl || secondarySkinBase?.ultimateArt,
        artName: secondarySkin?.name || 'Featured Skins',
        ambientColor: secondarySkinBase?.ambientColor,
        onEnter: () => setActiveView('shop'),
      },
      {
        id: 'mkt-codex',
        title: 'Astral Codex',
        subtitle: 'Mechanics, units & chaos pool',
        badge: `${AVAILABLE_CHARACTERS.length} Units`,
        badgeGold: false,
        artSrc: codexChar?.ultimateArt,
        fallbackSrc: codexChar?.portrait,
        artName: codexChar?.name || 'Astral Codex',
        ambientColor: codexChar?.ambientColor,
        onEnter: () => {
          playSfx('modal_open');
          onOpenGuide?.();
        },
      },
      {
        id: 'mkt-patch',
        title: `Patch Notes ${APP_VERSION_LABEL}`,
        subtitle: 'Balance, cards & audio engine',
        badge: hasUnreadPatchNotes ? 'NEW Update' : `${APP_VERSION_LABEL} Latest`,
        badgeGold: hasUnreadPatchNotes,
        artSrc: patchChar?.ultimateArt,
        fallbackSrc: patchChar?.portrait,
        artName: patchChar?.name || 'Patch Notes',
        ambientColor: patchChar?.ambientColor,
        onEnter: () => {
          playSfx('modal_open');
          onOpenPatchNotes?.();
        },
      },
    ],
  };

  const currentPillars = pillarCardsByCategory[lobbyCategory] || pillarCardsByCategory.division;

  return (
    <div
      className={`cyber-duel-bg relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        activeView === 'roster' ? 'roster-no-select select-none' : ''
      }`}
    >
      {/* ================================================================
          1. COMPACT TOP BAR (h-14)
         ================================================================ */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-5">
        {/* Left: Emblem & Brand */}
        <button
          type="button"
          onClick={() => {
            if (activeView !== 'lobby') {
              playSfx('tab_switch');
              setActiveView('lobby');
            } else if (lobbyCategory !== 'division') {
              playSfx('tab_switch');
              setLobbyCategory('division');
            }
          }}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[2px] py-1 pr-1 text-left transition active:scale-[0.98]"
        >
          <AstralEmblem className="h-6 w-6 shrink-0 text-[var(--accent-astral)]" />
          <div className="min-w-0">
            <span className="block truncate font-display text-[15px] font-bold leading-none text-[var(--text-primary)] sm:text-[16px]">
              Astral Division
            </span>
          </div>
        </button>

        {/* Center: Compact Currencies & Tickets (tabular-nums) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            title="Astral Shard"
            className="inline-flex h-8 items-center gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] px-2 text-[12px] font-semibold tabular-nums text-[var(--text-primary)] sm:px-2.5 sm:text-[13px]"
          >
            <Coins className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
            <span>{(player.astralShards || 0).toLocaleString()}</span>
          </div>

          <div
            title="Astral Prism"
            className="inline-flex h-8 items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] pl-2 pr-1 text-[12px] font-semibold tabular-nums text-[var(--accent-gold)] sm:gap-1.5 sm:pl-2.5 sm:text-[13px]"
          >
            <Gem className="h-3.5 w-3.5 shrink-0" />
            <span>{(player.astralPrisms || 0).toLocaleString()}</span>
            <button
              type="button"
              onClick={() => {
                playSfx('modal_open');
                onOpenTopUp?.();
              }}
              title="Top-Up Astral Prism"
              aria-label="Top-Up Astral Prism"
              className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.96]"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('tab_switch');
              setActiveView('summon');
            }}
            title={`F2P Ticket: ${player.f2pTickets || 0} · Paid Ticket: ${player.paidTickets || 0}`}
            className="hidden h-8 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 text-[13px] font-semibold tabular-nums text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] active:scale-[0.97] sm:inline-flex"
          >
            <Ticket className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
            <span>
              {player.f2pTickets || 0}
              <span className="mx-0.5 opacity-40">/</span>
              <span className="text-[var(--accent-gold)]">{player.paidTickets || 0}</span>
            </span>
          </button>
        </div>

        {/* Right: Theme Switcher, Sound Toggle, Profile Chip, Logout */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <ThemeSwitcher compact themeMode={themeMode} onChangeTheme={onChangeTheme} />

          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:opacity-85 active:scale-[0.97]"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[var(--accent-coral)]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            )}
          </button>

          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playSfx('modal_open');
              onOpenProfile?.();
            }}
            title="Buka Profil"
            className="flex h-8 cursor-pointer items-center gap-2 rounded-[2px] bg-[var(--bg-elevated)] pl-1 pr-2.5 text-left transition hover:opacity-90 active:scale-[0.97]"
          >
            <div className="h-6 w-6 shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-canvas)]">
              <CharacterArt
                src={avatarVisual.src}
                fallbackSrc={avatarVisual.fallbackSrc}
                alt={player.username}
                name={player.username}
                ambientColor={avatarVisual.character?.ambientColor}
              />
            </div>
            <span className="hidden max-w-[96px] truncate text-[13px] font-semibold text-[var(--text-primary)] sm:inline">
              {player.username}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('tab_switch');
              onLogout();
            }}
            title="Keluar"
            aria-label="Keluar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-coral)] active:scale-[0.97]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Live PvP Invite / Challenge Notification Strip */}
      {(duelInviteBanner || challengeToast) && (
        <div className="relative z-20 shrink-0 space-y-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 sm:px-5">
          {duelInviteBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-[var(--bg-elevated)] px-3 py-1.5">
              <div className="flex items-center gap-2 text-[13px]">
                <Swords className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <p>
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
                    playSfx('card_pick');
                    onAcceptDuelInvite?.(duelInviteBanner);
                  }}
                  className="cursor-pointer rounded-[2px] bg-[var(--cta-bg)] px-3 py-1 text-[12.5px] font-semibold text-[var(--cta-text)] active:scale-[0.97]"
                >
                  Gabung
                </button>
                <button
                  type="button"
                  onClick={() => onDismissDuelInvite?.()}
                  className="cursor-pointer rounded-[2px] px-2 py-1 text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {challengeToast && (
            <div className="flex items-center justify-between gap-2 px-1 py-0.5 text-[13px]">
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

      {/* ================================================================
          SUB-VIEW NAVIGATION BAR (saat berada di Roster / Summon / Shop)
         ================================================================ */}
      {activeView !== 'lobby' && (
        <div className="relative z-10 flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-5">
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                playSfx('tab_switch');
                setActiveView('lobby');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[13px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Menu</span>
            </button>
            <span className="mx-1 h-4 w-[1px] bg-[var(--border-subtle)]" />
            {SUBVIEW_TABS.filter((t) => t.id !== 'lobby').map((tab) => {
              const active = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (active) return;
                    playSfx('tab_switch');
                    setActiveView(tab.id);
                  }}
                  className={`cursor-pointer rounded-[2px] px-3 py-1 text-[13px] font-semibold transition active:scale-[0.97] ${
                    active
                      ? 'bg-[#0184FF] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              setShowDuelPicker(true);
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--cta-bg)] px-3 py-1 font-display text-[12.5px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Start Duel</span>
          </button>
        </div>
      )}

      {/* ================================================================
          2 & 3. MAIN STAGE: VERTICAL PILLAR CARD MENU / MODULE VIEWS
         ================================================================ */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {activeView === 'lobby' && (
          <div
            key="lobby-pillar-menu"
            className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-3 sm:px-6 sm:py-4"
          >
            {/* 2. Segmented Category Tabs (Play | Division | Market) */}
            <div className="flex shrink-0 items-center justify-center pb-3 sm:pb-4">
              <div
                role="tablist"
                aria-label="Kategori Menu"
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
              >
                {LOBBY_CATEGORY_TABS.map((tab) => {
                  const isActive = lobbyCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        if (isActive) return;
                        playSfx('tab_switch');
                        setLobbyCategory(tab.id);
                        setHoveredPillarId(null);
                        setSelectedPillarId(null);
                      }}
                      className={`min-w-[88px] cursor-pointer rounded-[2px] px-4 py-1.5 font-display text-[13px] font-semibold transition-colors duration-150 sm:min-w-[112px] sm:text-[14px] active:scale-[0.97] ${
                        isActive
                          ? 'bg-[#0184FF] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Vertical Pillar Cards Stage */}
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <div
                key={lobbyCategory}
                className={`animate-tactical-enter flex h-full max-h-[580px] w-full snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 md:grid md:gap-4 md:overflow-visible md:px-0 md:pb-0 ${
                  currentPillars.length === 4
                    ? 'max-w-[1280px] md:grid-cols-4'
                    : 'max-w-[1000px] md:grid-cols-3'
                }`}
              >
                {currentPillars.map((card, idx) => {
                  const isActiveCard =
                    hoveredPillarId === card.id || selectedPillarId === card.id;

                  return (
                    <article
                      key={card.id}
                      style={{ '--stagger-i': idx }}
                      onMouseEnter={() => {
                        playSfx('card_hover');
                        setHoveredPillarId(card.id);
                      }}
                      onMouseLeave={() => {
                        setHoveredPillarId((curr) => (curr === card.id ? null : curr));
                      }}
                      onClick={() => {
                        setSelectedPillarId(card.id);
                        playSfx('card_pick');
                        card.onEnter();
                      }}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPillarId(card.id);
                          playSfx('card_pick');
                          card.onEnter();
                        }
                      }}
                      className={`animate-stagger-item group relative flex h-full w-[72vw] max-w-[280px] shrink-0 snap-center cursor-pointer flex-col overflow-hidden rounded-[2px] border bg-[var(--bg-surface)] transition-all duration-200 ease-out focus:outline-none md:w-auto md:max-w-none ${
                        isActiveCard
                          ? '-translate-y-1 border-[#0184FF] shadow-lg'
                          : 'border-[var(--border-subtle)] shadow-xs hover:-translate-y-1 hover:border-[#0184FF]'
                      }`}
                    >
                      {/* Full-bleed Upper/Center Artwork */}
                      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#111317]">
                        <CharacterArt
                          src={card.artSrc}
                          fallbackSrc={card.fallbackSrc}
                          alt={card.artName}
                          name={card.artName}
                          ambientColor={card.ambientColor}
                          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />

                        {/* Smooth fade into bottom card surface */}
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                          style={{
                            background:
                              'linear-gradient(to top, var(--bg-surface) 0%, transparent 100%)',
                          }}
                        />

                        {/* Single clean corner badge */}
                        {card.badge && (
                          <span
                            className={`absolute left-3 top-3 rounded-[2px] px-2.5 py-1 text-[11px] font-semibold tabular-nums backdrop-blur-xs ${
                              card.badgeGold
                                ? 'bg-[#C8A97E] text-[#111317]'
                                : 'bg-[#111317]/80 text-[#ECEEF2]'
                            }`}
                          >
                            {card.badge}
                          </span>
                        )}
                      </div>

                      {/* Clean Lower Text & Enter Action Block */}
                      <div className="relative z-10 shrink-0 bg-[var(--bg-surface)] px-4 pb-4 pt-2">
                        <h2 className="font-display text-[20px] font-bold leading-tight text-[var(--text-primary)] lg:text-[22px]">
                          {card.title}
                        </h2>
                        <p className="mt-1 truncate text-[13px] text-[var(--text-secondary)]">
                          {card.subtitle}
                        </p>

                        <div
                          className={`mt-3 transition-all duration-200 ${
                            isActiveCard
                              ? 'translate-y-0 opacity-100'
                              : 'translate-y-0 opacity-95 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100'
                          }`}
                        >
                          <span className="flex w-full items-center justify-between rounded-[2px] bg-[var(--cta-bg)] px-3.5 py-2 font-display text-[13px] font-bold text-[var(--cta-text)]">
                            <span>Enter</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeView === 'roster' && (
          <div
            key="stage-roster"
            className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-5"
          >
            <RosterBuilder
              selectedIds={resolvedActiveSquad}
              ownedCharacters={ownedCharacters}
              equippedSkins={equippedSkins}
              ownedSkins={ownedSkins}
              teamPresets={player.teamPresets || []}
              compactCards
              onChangeSelectedIds={(nextIds) => onUpdateActiveSquad?.(nextIds)}
              onSelectSkin={onSelectSkin}
              onSavePreset={onSavePreset}
              onGoToShop={() => setActiveView('shop')}
              headerActions={
                <button
                  type="button"
                  onClick={() => {
                    playSfx('modal_open');
                    setShowDuelPicker(true);
                  }}
                  className="cursor-pointer rounded-[2px] bg-[var(--cta-bg)] px-3.5 py-1.5 font-display text-[13px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                >
                  Start Duel →
                </button>
              }
            />
          </div>
        )}

        {activeView === 'summon' && (
          <div
            key="stage-summon"
            className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-5"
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

        {activeView === 'shop' && (
          <div
            key="stage-shop"
            className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-5"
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

      {/* ================================================================
          4. SLIM BOTTOM UTILITY BAR (h-10)
         ================================================================ */}
      <footer className="relative z-20 flex h-10 shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12.5px] sm:px-5 sm:text-[13px]">
        {/* Left: Clean text utilities */}
        <div className="flex items-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenFriends?.();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <span>Friends</span>
            {totalSocialBadge > 0 && (
              <span className="inline-flex min-w-[16px] items-center justify-center rounded-[2px] bg-[var(--accent-coral)] px-1 text-[10.5px] font-bold leading-4 text-white tabular-nums">
                {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenGuide?.();
            }}
            className="cursor-pointer font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            Codex
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenPatchNotes?.();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <span>Patch Notes</span>
            {hasUnreadPatchNotes && (
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]" />
            )}
          </button>
        </div>

        {/* Right: Version & Sync Status */}
        <div className="flex items-center gap-3 text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={handleRefresh}
            title="Sinkronkan Data"
            className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[var(--text-primary)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
            <span className="hidden sm:inline">Connected</span>
            <RefreshCw
              className={`h-3 w-3 ${
                refreshing ? 'animate-spin text-[var(--accent-astral)]' : ''
              }`}
            />
          </button>
          <span className="font-semibold tabular-nums text-[var(--text-primary)]">
            {APP_VERSION_LABEL}
          </span>
        </div>
      </footer>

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
            className="animate-modal-enter w-full max-w-md overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl"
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
                  playSfx('tab_switch');
                  setShowDuelPicker(false);
                }}
                className="cursor-pointer rounded-[2px] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
                aria-label="Tutup Pemilih Mode"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] p-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setDuelPickerTab('solo');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-[2px] py-2.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                  duelPickerTab === 'solo'
                    ? 'bg-[#0184FF] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Bot className="h-4 w-4" />
                <span>VS AI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setDuelPickerTab('pvp');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-[2px] py-2.5 text-[13px] font-semibold transition active:scale-[0.97] ${
                  duelPickerTab === 'pvp'
                    ? 'bg-[#0184FF] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>PvP Arena</span>
              </button>
            </div>

            <div className="mt-4">
              {duelPickerTab === 'solo' ? (
                <div className="space-y-4">
                  <div className="rounded-[2px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
                    <p className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                      Solo Simulation
                    </p>
                    <p className="mt-1">
                      Lawan AI adaptif (Normal / Hard) untuk menguji komposisi squad dan meraih{' '}
                      <strong className="tabular-nums text-[var(--accent-astral)]">
                        +100 Astral Shard
                      </strong>
                      .
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('card_pick');
                      setShowDuelPicker(false);
                      onStartSolo?.(resolvedActiveSquad);
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                  >
                    <Bot className="h-4 w-4" />
                    Mulai Squad Draft (VS AI)
                  </button>
                </div>
              ) : pvpRoomState?.active ? (
                <div className="space-y-3 rounded-[2px] bg-[var(--bg-canvas)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[var(--accent-astral)]">
                      Room Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('tab_switch');
                        onCancelPvpRoom();
                      }}
                      className="cursor-pointer text-[13px] font-medium text-[var(--accent-coral)] hover:underline"
                    >
                      Batalkan
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[2px] bg-[var(--bg-surface)] px-3.5 py-2.5">
                    <span className="font-display text-[18px] font-bold tracking-wide tabular-nums text-[var(--accent-gold)]">
                      {pvpRoomState.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] font-semibold text-[var(--accent-astral)] active:scale-[0.97]"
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
                  <div className="rounded-[2px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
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
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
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
                      className="min-w-0 flex-1 rounded-[2px] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px] font-medium uppercase tracking-wide text-[var(--text-primary)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--text-secondary)]/65 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)]"
                    />
                    <button
                      type="submit"
                      disabled={pvpRoomState?.connecting}
                      className="cursor-pointer rounded-[2px] bg-[var(--bg-elevated)] px-4 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] transition hover:opacity-90 active:scale-[0.97] disabled:opacity-60"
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
