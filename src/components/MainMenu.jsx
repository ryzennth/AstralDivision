import { useEffect, useState } from 'react';
import {
  ArrowLeft,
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
import { playMenuHover } from '../utils/soundFx.js';
import AstralEmblem from './AstralEmblem.jsx';
import CharacterArt from './CharacterArt.jsx';
import RosterBuilder from './RosterBuilder.jsx';
import ShopScreen from './ShopScreen.jsx';
import SummonScreen from './SummonScreen.jsx';
import ThemeSwitcher from './ThemeSwitcher.jsx';

const SUBVIEW_TABS = [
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
  isProcessingTopUp = false,
  onExchangeTicket,
  onSummon,
  onCreatePvpRoom,
  onJoinPvpRoom,
  onCancelPvpRoom,
  onLogout,
}) {
  const [activeView, setActiveView] = useState('lobby'); // 'lobby' | 'roster' | 'summon' | 'shop'
  const [featuredCharId, setFeaturedCharId] = useState(null);
  const [squadWarning, setSquadWarning] = useState('');

  const [showDuelPicker, setShowDuelPicker] = useState(false);
  const [duelPickerTab, setDuelPickerTab] = useState('solo'); // 'solo' | 'pvp'
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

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

  // Hormati slot kosong saat user mengosongkan Roster; jangan isi paksa kembali ke 4
  const resolvedActiveSquad = (activeSquadIds || []).filter(
    (id) => ownedCharacters.includes(id) && getCharacterById(id)?.isAvailable !== false
  );

  const activeSquadChars = resolvedActiveSquad
    .map((id) => getCharacterById(id))
    .filter(Boolean);

  useEffect(() => {
    if (resolvedActiveSquad.length > 0 && squadWarning) {
      setSquadWarning('');
    }
  }, [resolvedActiveSquad.length, squadWarning]);

  const fallbackShowcaseChar =
    getCharacterById(ownedCharacters[0]) || AVAILABLE_CHARACTERS[0];
  const showcaseChar =
    activeSquadChars.find((c) => c.id === featuredCharId) ||
    activeSquadChars[0] ||
    fallbackShowcaseChar;
  const showcaseVisuals = showcaseChar
    ? resolveCharacterVisuals(showcaseChar, equippedSkins)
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

  const totalMatches = (player.wins || 0) + (player.losses || 0);
  const winrate =
    totalMatches > 0 ? Math.round(((player.wins || 0) / totalMatches) * 100) : 0;

  const totalSocialBadge = pendingFriendCount + unreadMessageCount;
  const avatarVisual = resolveCosmeticRefVisual(player.profileAvatar, 'portrait');

  const handleOpenPlayDuel = () => {
    if (resolvedActiveSquad.length === 0) {
      setSquadWarning('Pilih minimal 1 karakter sebelum bertarung');
      setActiveView('roster');
      playSfx('tab_switch');
      return;
    }
    playSfx('modal_open');
    setShowDuelPicker(true);
  };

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
    if (resolvedActiveSquad.length === 0) {
      setSquadWarning('Pilih minimal 1 karakter sebelum bertarung');
      setShowDuelPicker(false);
      setActiveView('roster');
      return;
    }
    playSfx('card_pick');
    const code = generateRoomCode();
    onCreatePvpRoom(code);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (resolvedActiveSquad.length === 0) {
      setSquadWarning('Pilih minimal 1 karakter sebelum bertarung');
      setShowDuelPicker(false);
      setActiveView('roster');
      return;
    }
    const code = normalizeRoomCode(joinCodeInput);
    if (!code) return;
    playSfx('card_pick');
    onJoinPvpRoom(code);
  };

  const dockItems = [
    {
      id: 'lobby',
      label: 'Lobby',
      title: 'Lobby Utama',
      icon: Compass,
      active: activeView === 'lobby',
      onClick: () => {
        playSfx('tab_switch');
        setActiveView('lobby');
      },
    },
    {
      id: 'roster',
      label: 'Roster',
      title: `Atur Squad (${resolvedActiveSquad.length}/4)`,
      icon: Users,
      active: activeView === 'roster',
      badgeText: `${resolvedActiveSquad.length}/4`,
      onClick: () => {
        playSfx('tab_switch');
        setActiveView('roster');
      },
    },
    {
      id: 'summon',
      label: 'Summon',
      title: 'Astral Resonance Summon',
      icon: Sparkles,
      active: activeView === 'summon',
      onClick: () => {
        playSfx('tab_switch');
        setActiveView('summon');
      },
    },
    {
      id: 'play',
      label: 'Play',
      title: pvpRoomState?.active ? `PvP · ${pvpRoomState.roomCode}` : 'Mulai Duel (VS AI / PvP)',
      icon: Swords,
      isPrimary: true,
      onClick: handleOpenPlayDuel,
    },
    {
      id: 'shop',
      label: 'Shop',
      title: 'Boutique Kosmetik',
      icon: ShoppingBag,
      active: activeView === 'shop',
      onClick: () => {
        playSfx('tab_switch');
        setActiveView('shop');
      },
    },
    {
      id: 'quests',
      label: 'Quests',
      title: `Event Quests (${questDoneCount}/4)`,
      icon: Gift,
      hasDot: canClaimMahoraga,
      onClick: () => {
        playSfx('tab_switch');
        onOpenQuest?.();
      },
    },
    {
      id: 'codex',
      label: 'Codex',
      title: 'Panduan Duel & Codex',
      icon: BookOpen,
      onClick: () => {
        playSfx('tab_switch');
        onOpenGuide?.();
      },
    },
  ];

  // Skewed / Parallelogram Resource Bars (Shard, Prism, Ticket)
  const renderSkewedResources = () => (
    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5">
      {/* 1. Astral Shard */}
      <div
        title="Astral Shard"
        className="inline-flex h-8 -skew-x-12 items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-2.5 text-[12px] font-semibold tabular-nums text-[var(--text-primary)] shadow-sm backdrop-blur-sm sm:h-9 sm:px-3 sm:text-[13px]"
      >
        <span className="inline-flex skew-x-12 items-center gap-1.5">
          <Coins className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
          <span>{(player.astralShards || 0).toLocaleString()}</span>
          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenTopUp?.('shard');
            }}
            title="Tambah Astral Shard"
            aria-label="Tambah Astral Shard"
            className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.95]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </span>
      </div>

      {/* 2. Astral Prism */}
      <div
        title="Astral Prism"
        className="inline-flex h-8 -skew-x-12 items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-2.5 text-[12px] font-semibold tabular-nums text-[var(--accent-gold)] shadow-sm backdrop-blur-sm sm:h-9 sm:px-3 sm:text-[13px]"
      >
        <span className="inline-flex skew-x-12 items-center gap-1.5">
          <Gem className="h-3.5 w-3.5 shrink-0" />
          <span>{(player.astralPrisms || 0).toLocaleString()}</span>
          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenTopUp?.('prism');
            }}
            title="Top-Up Astral Prism"
            aria-label="Top-Up Astral Prism"
            className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.95]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </span>
      </div>

      {/* 3. Summon Tickets (F2P / Paid) */}
      <div
        title={`F2P Ticket: ${player.f2pTickets || 0} · Paid Ticket: ${player.paidTickets || 0}`}
        className="inline-flex h-8 -skew-x-12 items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-2.5 text-[12px] font-semibold tabular-nums text-[var(--text-primary)] shadow-sm backdrop-blur-sm sm:h-9 sm:px-3 sm:text-[13px]"
      >
        <span className="inline-flex skew-x-12 items-center gap-1.5">
          <Ticket className="h-3.5 w-3.5 shrink-0 text-[var(--accent-astral)]" />
          <span>
            {player.f2pTickets || 0}
            <span className="mx-0.5 opacity-40">/</span>
            <span className="text-[var(--accent-gold)]">{player.paidTickets || 0}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              playSfx('modal_open');
              onOpenTopUp?.('ticket');
            }}
            title="Beli / Tukar Tickets"
            aria-label="Beli / Tukar Tickets"
            className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--cta-bg)] text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.95]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </span>
      </div>
    </div>
  );

  return (
    <div
      className={`cyber-duel-bg relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        activeView === 'roster' ? 'roster-no-select select-none' : ''
      }`}
    >
      {/* ================================================================
          LOBBY: FULL-BLEED KEY ART & DOCKED TACTICAL HUD
         ================================================================ */}
      {activeView === 'lobby' && (
        <div
          key="lobby-docked"
          className="animate-tactical-enter relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden"
        >
          {/* Full-Bleed Key Art Background (zero box frames) */}
          {showcaseChar && showcaseVisuals && (
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0E1015]">
              <CharacterArt
                src={showcaseVisuals.ultimateArt}
                fallbackSrc={showcaseVisuals.fallbackUltimateArt || showcaseVisuals.portrait}
                alt={showcaseChar.name}
                name={showcaseChar.name}
                ambientColor={showcaseChar.ambientColor}
                className="animate-astral-breathe h-full w-full object-cover object-[50%_22%]"
              />
              {/* Soft edge scrims only at corners/bottom so character face remains completely clear */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,14,18,0.42) 0%, transparent 26%, transparent 64%, rgba(12,14,18,0.72) 100%)',
                }}
              />
            </div>
          )}

          {/* Top Bar Floating Layer: Left Cut-Corner Profile + Right 3 Skewed Resource Bars */}
          <header className="relative z-20 flex items-start justify-between gap-2 p-3 sm:p-5">
            {/* Top-Left: Chamfer Cut-Corner Profile Panel + Compact Utilities */}
            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playSfx('modal_open');
                  onOpenProfile?.();
                }}
                title="Buka Profil & Showcase"
                className="clip-corner-panel group flex cursor-pointer items-center gap-2.5 bg-[var(--bg-surface)]/92 py-1.5 pl-1.5 pr-4 text-left shadow-md backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.98]"
              >
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-canvas)] sm:h-10 sm:w-10">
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
                    <span className="max-w-[92px] truncate font-display text-[14px] font-bold leading-tight text-[var(--text-primary)] sm:max-w-[140px] sm:text-[15px]">
                      {player.username}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--accent-astral)] opacity-80 group-hover:opacity-100">
                      Profil →
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-[var(--text-secondary)]">
                    {player.wins || 0}W · {player.losses || 0}L ({winrate}%)
                  </p>
                </div>
              </button>

              {/* Compact Quick Controls Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                <ThemeSwitcher compact themeMode={themeMode} onChangeTheme={onChangeTheme} />

                <button
                  type="button"
                  onClick={() => setMuted(toggleSoundMuted())}
                  title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
                  aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 text-[var(--accent-coral)]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('modal_open');
                    onOpenFriends?.();
                  }}
                  title="Friends & Direct Chat"
                  className="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-surface)]/90 px-2.5 text-[12.5px] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                  <span className="hidden sm:inline">Friends</span>
                  {totalSocialBadge > 0 && (
                    <span className="inline-flex min-w-[16px] items-center justify-center rounded-[2px] bg-[var(--accent-coral)] px-1 text-[10px] font-bold leading-4 text-white tabular-nums">
                      {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('modal_open');
                    onOpenPatchNotes?.();
                  }}
                  title={`Patch Notes ${APP_VERSION_LABEL}`}
                  className="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] bg-[var(--bg-surface)]/90 px-2.5 text-[12.5px] font-semibold tabular-nums text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>{APP_VERSION_LABEL}</span>
                  {hasUnreadPatchNotes && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    onLogout();
                  }}
                  title="Keluar Akun"
                  aria-label="Keluar Akun"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-surface)]/90 text-[var(--text-secondary)] shadow-sm backdrop-blur-sm transition hover:text-[var(--accent-coral)] active:scale-[0.97]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Top-Right: 3 Skewed Resource Bars */}
            <div className="max-w-[56vw] sm:max-w-none">
              {renderSkewedResources()}
            </div>
          </header>

          {/* Live PvP Invite / Warning Strip */}
          {(duelInviteBanner || challengeToast || squadWarning) && (
            <div className="relative z-20 mx-auto w-full max-w-2xl px-3">
              {squadWarning && (
                <div className="mb-1.5 flex items-center justify-between gap-2 rounded-[2px] bg-[var(--accent-coral)] px-3.5 py-2 text-[13px] font-semibold text-white shadow-md">
                  <span>{squadWarning}</span>
                  <button
                    type="button"
                    onClick={() => setSquadWarning('')}
                    className="cursor-pointer opacity-80 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {duelInviteBanner && (
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-[var(--bg-surface)]/95 px-3.5 py-2 shadow-lg backdrop-blur-sm">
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
                      className="cursor-pointer rounded-[2px] bg-[var(--cta-bg)] px-3 py-1 text-[12.5px] font-semibold text-[var(--cta-text)]"
                    >
                      Gabung
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissDuelInvite?.()}
                      className="cursor-pointer px-2 py-1 text-[12.5px] text-[var(--text-secondary)]"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              )}
              {challengeToast && (
                <div className="flex items-center justify-between gap-2 rounded-[2px] bg-[var(--bg-surface)]/95 px-3.5 py-2 text-[13px] shadow-md backdrop-blur-sm">
                  <span>{challengeToast}</span>
                  <button
                    type="button"
                    onClick={() => onDismissChallengeToast?.()}
                    className="cursor-pointer text-[var(--text-secondary)]"
                    aria-label="Tutup Notifikasi"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Bottom Section: Subtle Hero Switcher + Bottom-Center Trapezoid Navigation Dock */}
          <div className="relative z-20 mt-auto flex flex-col items-center justify-end px-2 pt-2">
            {/* Subtle Bottom-Left Hero Identity & Squad Key Art Switcher (desktop lg+ or stacked cleanly) */}
            <div className="mb-2 flex w-full max-w-6xl items-end justify-between gap-3 px-2 sm:px-4">
              {showcaseChar && (
                <div
                  className="pointer-events-none select-none"
                  style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.85)' }}
                >
                  <p className="text-[12px] font-medium text-[#E2C69B]">
                    {showcaseElement.label}
                    {showcaseVisuals?.isAltSkin ? ' · Alt View' : ''}
                  </p>
                  <h1 className="font-display text-[24px] font-bold leading-tight text-white sm:text-[32px]">
                    {showcaseChar.name}
                  </h1>
                </div>
              )}

              {activeSquadChars.length > 0 && (
                <div className="flex items-center gap-1.5">
                  {activeSquadChars.map((char) => {
                    const visuals = resolveCharacterVisuals(char, equippedSkins);
                    const isPreview = showcaseChar?.id === char.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          playSfx('tab_switch');
                          setFeaturedCharId(char.id);
                        }}
                        title={`Preview ${char.name}`}
                        className={`h-8 w-8 cursor-pointer overflow-hidden rounded-[2px] bg-[#111317] transition sm:h-10 sm:w-10 ${
                          isPreview
                            ? 'ring-2 ring-[#0184FF] -translate-y-0.5 opacity-100'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <CharacterArt
                          src={visuals.portrait}
                          fallbackSrc={visuals.fallbackPortrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom-Center Trapezoid Navigation Dock */}
            <nav
              aria-label="Navigasi Utama"
              className="clip-trapezoid-dock mx-auto flex w-full max-w-[660px] items-stretch justify-center gap-0.5 bg-[var(--bg-surface)]/95 px-5 pt-2 pb-1.5 shadow-2xl backdrop-blur-md sm:gap-1.5 sm:px-8"
            >
              {dockItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.title}
                    onMouseEnter={playMenuHover}
                    onClick={item.onClick}
                    className={`relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[2px] px-1 py-1.5 transition active:scale-[0.96] sm:px-2 ${
                      item.isPrimary
                        ? 'bg-[#0184FF] text-white hover:bg-[#1990ff]'
                        : item.active
                          ? 'bg-[var(--bg-elevated)] text-[var(--accent-astral)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" />
                    <span className="truncate text-[10.5px] font-semibold leading-none sm:text-[11.5px]">
                      {item.label}
                    </span>
                    {item.badgeText && (
                      <span className="hidden rounded-[2px] bg-[var(--bg-canvas)] px-1 text-[9px] font-bold tabular-nums text-[var(--text-secondary)] sm:inline">
                        {item.badgeText}
                      </span>
                    )}
                    {item.hasDot && (
                      <span className="absolute right-1.5 top-1 h-1.5 w-1.5 rounded-full bg-[var(--accent-gold)]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* ================================================================
          MODULE VIEWS (ROSTER / SUMMON / SHOP) + COMPACT TOP SUB-NAV
         ================================================================ */}
      {activeView !== 'lobby' && (
        <>
          <header className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 sm:px-5">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setActiveView('lobby');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>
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
                    className={`cursor-pointer rounded-[2px] px-3 py-1.5 text-[12.5px] font-semibold transition active:scale-[0.97] ${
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

            <div className="flex items-center gap-2">
              <div className="hidden md:block">{renderSkewedResources()}</div>
              <ThemeSwitcher compact themeMode={themeMode} onChangeTheme={onChangeTheme} />
              <button
                type="button"
                onClick={() => setMuted(toggleSoundMuted())}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                aria-label="Toggle Sound"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[var(--accent-coral)]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </header>

          <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-5">
            {activeView === 'roster' && (
              <div
                key="stage-roster"
                className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <RosterBuilder
                  selectedIds={resolvedActiveSquad}
                  ownedCharacters={ownedCharacters}
                  equippedSkins={equippedSkins}
                  ownedSkins={ownedSkins}
                  teamPresets={player.teamPresets || []}
                  compactCards
                  validationWarning={squadWarning}
                  onChangeSelectedIds={(nextIds) => onUpdateActiveSquad?.(nextIds)}
                  onSelectSkin={onSelectSkin}
                  onSavePreset={onSavePreset}
                  onGoToShop={() => setActiveView('shop')}
                  headerActions={
                    <button
                      type="button"
                      onClick={handleOpenPlayDuel}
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
                className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <SummonScreen
                  player={player}
                  embedded
                  isProcessingTopUp={isProcessingTopUp}
                  onExchangeTicket={onExchangeTicket}
                  onSummon={onSummon}
                  onOpenTopUp={(tab = 'prism') => onOpenTopUp?.(tab)}
                />
              </div>
            )}

            {activeView === 'shop' && (
              <div
                key="stage-shop"
                className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <ShopScreen
                  player={player}
                  onBuySkin={onBuySkin}
                  onToggleEquipSkin={onToggleEquipSkin}
                  onOpenTopUp={() => onOpenTopUp?.('prism')}
                />
              </div>
            )}
          </main>
        </>
      )}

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
                      if (resolvedActiveSquad.length === 0) {
                        setSquadWarning('Pilih minimal 1 karakter sebelum bertarung');
                        setShowDuelPicker(false);
                        setActiveView('roster');
                        return;
                      }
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
