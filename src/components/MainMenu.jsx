import { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Compass,
  Copy,
  Gift,
  Loader2,
  Settings,
  ShoppingBag,
  Sparkles,
  Swords,
  UserPlus,
  Users,
  X,
  Zap,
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
  EVENT_QUESTS_CONFIG,
  areAllEventQuestsComplete,
} from '../engine/gachaEngine.js';
import { generateRoomCode, normalizeRoomCode } from '../engine/pvpSync.js';
import { playSfx } from '../lib/sfx.js';
import { playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';
import LineupBuilder from './LineupBuilder.jsx';
import SettingsModal from './SettingsModal.jsx';
import ShopScreen from './ShopScreen.jsx';
import SummonScreen from './SummonScreen.jsx';
import BottomNavDock from './shared/BottomNavDock.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import ModalShell from './shared/ModalShell.jsx';
import ResourceBar from './shared/ResourceBar.jsx';

const PAGE_HEADER_META = {
  lineup: {
    title: 'Lineup',
    subtitle: 'Formasi 4 Unit & Detail Karakter',
  },
  summon: {
    title: 'Astral Resonance Summon',
    subtitle: 'Pity 90 · Banner Pre-Release',
  },
  shop: {
    title: 'Cosmetic Shop',
    subtitle: 'Alt View & Item Taktis',
  },
};

export default function MainMenu({
  player,
  themeMode = 'dark',
  onChangeTheme,
  pvpRoomState,
  activeSquadIds = [],
  lineup5v5Ids = [],
  pendingFriendCount = 0,
  unreadMessageCount = 0,
  hasUnreadPatchNotes = false,
  duelInviteBanner = null,
  challengeToast = '',
  onDismissChallengeToast,
  onDismissDuelInvite,
  onAcceptDuelInvite,
  onUpdateActiveSquad,
  onUpdateLineup5v5,
  onStartSolo,
  onStartRushBreak,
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
  isBuyingSkin = false,
  onExchangeTicket,
  onSummon,
  onCreatePvpRoom,
  onJoinPvpRoom,
  onCancelPvpRoom,
  onLogout,
}) {
  const [activeView, setActiveView] = useState('lobby'); // 'lobby' | 'lineup' | 'summon' | 'shop'
  const [featuredCharId, setFeaturedCharId] = useState(null);
  const [squadWarning, setSquadWarning] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [showDuelPicker, setShowDuelPicker] = useState(false);
  const [duelCategory, setDuelCategory] = useState('card'); // 'card' | 'rush_break'
  const [duelPickerTab, setDuelPickerTab] = useState('solo'); // 'solo' | 'pvp'
  const [personaDifficulty, setPersonaDifficulty] = useState('normal'); // 'normal' | 'hard' | 'nightmare'
  const [pvpMode, setPvpMode] = useState('card_duel'); // 'card_duel' | 'rush_break'
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (pvpRoomState?.active) {
      setActiveView('lobby');
      setDuelCategory('card');
      setDuelPickerTab('pvp');
      if (pvpRoomState.pvpMode) {
        setPvpMode(pvpRoomState.pvpMode);
      }
      setShowDuelPicker(true);
    }
  }, [pvpRoomState?.active, pvpRoomState?.pvpMode]);

  const ownedCharacters = player.ownedCharacters || STARTER_CHARACTER_IDS;
  const ownedSkins = player.ownedSkins || [];
  const equippedSkins = player.equippedSkins || {};

  // Hormati slot kosong saat user mengosongkan Lineup; jangan isi paksa kembali ke 4/5
  const resolvedActiveSquad = (activeSquadIds || []).filter(
    (id) => ownedCharacters.includes(id) && getCharacterById(id)?.isAvailable !== false
  );
  const resolvedLineup5v5 = (lineup5v5Ids || []).filter(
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
    if (resolvedActiveSquad.length === 0 && resolvedLineup5v5.length === 0) {
      setSquadWarning('Pilih minimal 1 karakter sebelum bertarung');
      setActiveView('lineup');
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
    const neededList = pvpMode === 'rush_break' ? resolvedLineup5v5 : resolvedActiveSquad;
    if (neededList.length === 0) {
      setSquadWarning(
        pvpMode === 'rush_break'
          ? 'Pilih minimal 1 karakter pada Lineup 5v5 (Rush Break)'
          : 'Pilih minimal 1 karakter sebelum bertarung'
      );
      setShowDuelPicker(false);
      setActiveView('lineup');
      return;
    }
    playSfx('card_pick');
    const code = generateRoomCode();
    onCreatePvpRoom(code, pvpMode);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const neededList = pvpMode === 'rush_break' ? resolvedLineup5v5 : resolvedActiveSquad;
    if (neededList.length === 0) {
      setSquadWarning(
        pvpMode === 'rush_break'
          ? 'Pilih minimal 1 karakter pada Lineup 5v5 (Rush Break)'
          : 'Pilih minimal 1 karakter sebelum bertarung'
      );
      setShowDuelPicker(false);
      setActiveView('lineup');
      return;
    }
    const code = normalizeRoomCode(joinCodeInput);
    if (!code) return;
    playSfx('card_pick');
    onJoinPvpRoom(code, pvpMode);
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
      id: 'lineup',
      label: 'Lineup',
      title: `Atur Lineup (${resolvedActiveSquad.length}/4)`,
      icon: Users,
      active: activeView === 'lineup',
      badgeText: `${resolvedActiveSquad.length}/4`,
      onClick: () => {
        playSfx('tab_switch');
        setActiveView('lineup');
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

  const renderTopLeftControls = () => (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Clean Profile Trigger: Avatar + Username only (zero "Profile" label) */}
      <button
        type="button"
        onMouseEnter={playMenuHover}
        onClick={() => {
          playSfx('modal_open');
          onOpenProfile?.();
        }}
        title={player.username}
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
          <p className="max-w-[96px] truncate font-display text-[14px] font-bold leading-tight text-[var(--text-primary)] sm:max-w-[150px] sm:text-[15px]">
            {player.username}
          </p>
          <p className="mt-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
            {player.wins || 0}W · {player.losses || 0}L ({winrate}%)
          </p>
        </div>
      </button>

      {/* Add Friend Button directly beside Profile */}
      <button
        type="button"
        onMouseEnter={playMenuHover}
        onClick={() => {
          playSfx('modal_open');
          onOpenFriends?.();
        }}
        title="Add Friend & Chat"
        aria-label="Add Friend & Chat"
        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.97]"
      >
        <UserPlus className="h-4 w-4 text-[var(--accent-astral)]" />
        {totalSocialBadge > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[17px] items-center justify-center rounded-[2px] bg-[var(--accent-coral)] px-1 text-[10px] font-bold leading-4 text-white tabular-nums">
            {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
          </span>
        )}
      </button>

      {/* Settings Gear Button directly beside Profile / Friends */}
      <button
        type="button"
        onMouseEnter={playMenuHover}
        onClick={() => {
          playSfx('modal_open');
          setShowSettingsModal(true);
        }}
        title="Pengaturan (Audio, Tema, Patch Notes)"
        aria-label="Pengaturan"
        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition hover:bg-[var(--bg-surface)] active:scale-[0.97]"
      >
        <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
        {hasUnreadPatchNotes && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent-coral)]" />
        )}
      </button>
    </div>
  );

  return (
    <div
      className={`cyber-duel-bg safe-area-shell relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        activeView === 'lineup' ? 'roster-no-select select-none' : ''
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
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,14,18,0.42) 0%, transparent 26%, transparent 64%, rgba(12,14,18,0.72) 100%)',
                }}
              />
            </div>
          )}

          {/* Top Bar Floating Layer */}
          <header className="relative z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4 [@media(max-height:500px)]:p-2">
            {renderTopLeftControls()}

            {/* Top-Right: 4 Separate Skewed Resource Bars */}
            <div className="max-w-full sm:max-w-[58vw] lg:max-w-none">
              <ResourceBar
                astralShards={player.astralShards}
                astralPrisms={player.astralPrisms}
                f2pTickets={player.f2pTickets}
                paidTickets={player.paidTickets}
                onOpenTopUp={(tab) => onOpenTopUp?.(tab)}
              />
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
                      menantang{' '}
                      <strong className="text-[var(--text-primary)]">
                        {duelInviteBanner.mode === 'rush_break'
                          ? 'Rush Break (5v5)'
                          : 'Card Duel (4v4)'}
                      </strong>{' '}
                      ({duelInviteBanner.roomCode})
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

          {/* Bottom Section: Hero Identity + Shared BottomNavDock */}
          <div className="relative z-20 mt-auto flex flex-col items-center justify-end">
            <div className="mb-2 flex w-full max-w-6xl items-end justify-between gap-3 px-4 sm:px-6">
              {showcaseChar && (
                <div
                  className="pointer-events-none select-none"
                  style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.85)' }}
                >
                  <div className="mb-1 flex items-center gap-1.5">
                    <ClassBadge character={showcaseChar} size="xs" />
                    <span className="text-[12px] font-medium text-[#E2C69B]">
                      {showcaseElement.label}
                      {showcaseVisuals?.isAltSkin ? ' · Alt View' : ''}
                    </span>
                  </div>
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

            <BottomNavDock items={dockItems} floating />
          </div>
        </div>
      )}

      {/* ================================================================
          MODULE VIEWS (LINEUP / SUMMON / SHOP) + CONSISTENT BOTTOM NAV DOCK
         ================================================================ */}
      {activeView !== 'lobby' && (
        <>
          <header className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 sm:px-5 [@media(max-height:500px)]:py-1.5">
            <div className="min-w-0">
              <p className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                {PAGE_HEADER_META[activeView]?.subtitle}
              </p>
              <h1 className="truncate font-display text-[18px] font-bold leading-tight text-[var(--text-primary)] sm:text-[20px]">
                {PAGE_HEADER_META[activeView]?.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <div className="hidden md:block">
                <ResourceBar
                  compact
                  astralShards={player.astralShards}
                  astralPrisms={player.astralPrisms}
                  f2pTickets={player.f2pTickets}
                  paidTickets={player.paidTickets}
                  onOpenTopUp={(tab) => onOpenTopUp?.(tab)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  playSfx('modal_open');
                  onOpenFriends?.();
                }}
                title="Add Friend & Chat"
                aria-label="Add Friend & Chat"
                className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:opacity-85 active:scale-[0.97]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                {totalSocialBadge > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[15px] items-center justify-center rounded-[2px] bg-[var(--accent-coral)] px-1 text-[9px] font-bold leading-3.5 text-white tabular-nums">
                    {totalSocialBadge > 99 ? '99+' : totalSocialBadge}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('modal_open');
                  setShowSettingsModal(true);
                }}
                title="Pengaturan"
                aria-label="Pengaturan"
                className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <Settings className="h-3.5 w-3.5" />
                {hasUnreadPatchNotes && (
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]" />
                )}
              </button>
            </div>
          </header>

          <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-2.5 sm:p-4 [@media(max-height:500px)]:p-1.5">
            {activeView === 'lineup' && (
              <div
                key="stage-lineup"
                className="animate-tactical-enter flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <LineupBuilder
                  selectedIds={resolvedActiveSquad}
                  lineup5v5Ids={resolvedLineup5v5}
                  ownedCharacters={ownedCharacters}
                  equippedSkins={equippedSkins}
                  ownedSkins={ownedSkins}
                  teamPresets={player.teamPresets || []}
                  compactCards
                  validationWarning={squadWarning}
                  onChangeSelectedIds={(nextIds) => onUpdateActiveSquad?.(nextIds)}
                  onChangeLineup5v5Ids={(nextIds) => onUpdateLineup5v5?.(nextIds)}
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
                  isBuyingSkin={isBuyingSkin}
                  onBuySkin={onBuySkin}
                  onToggleEquipSkin={onToggleEquipSkin}
                  onOpenTopUp={() => onOpenTopUp?.('prism')}
                />
              </div>
            )}
          </main>

          {/* Persistent BottomNavDock across all module views */}
          <BottomNavDock items={dockItems} floating={false} />
        </>
      )}

      {/* ================================================================
          SETTINGS MODAL (Audio / Mute + Light/Dark/System + Patch Notes / Logout)
         ================================================================ */}
      <SettingsModal
        isOpen={showSettingsModal}
        themeMode={themeMode}
        onChangeTheme={onChangeTheme}
        hasUnreadPatchNotes={hasUnreadPatchNotes}
        onOpenPatchNotes={onOpenPatchNotes}
        onLogout={onLogout}
        onClose={() => setShowSettingsModal(false)}
      />

      {/* ================================================================
          PLAY MODE SELECTOR MODAL (VS AI vs PvP Arena)
         ================================================================ */}
      <ModalShell
        isOpen={showDuelPicker}
        onClose={() => setShowDuelPicker(false)}
        title="Pilih Mode Duel"
        subtitle={`Lineup aktif siap bertempur (${activeSquadChars.length}/4 operatif).`}
        icon={Swords}
        maxWidthClass="max-w-md"
        bodyClassName="space-y-4 bg-[var(--bg-surface)] p-5"
      >
        <div className="grid grid-cols-2 gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
          <button
            type="button"
            onClick={() => {
              playSfx('tab_switch');
              setDuelCategory('card');
            }}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-[2px] py-2 text-[12.5px] font-semibold transition active:scale-[0.97] ${
              duelCategory === 'card'
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Card Duel</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('tab_switch');
              setDuelCategory('rush_break');
            }}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-[2px] py-2 text-[12.5px] font-semibold transition active:scale-[0.97] ${
              duelCategory === 'rush_break'
                ? 'bg-[#C8A97E] text-[#111317]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Rush Break</span>
          </button>
        </div>

        {duelCategory === 'rush_break' ? (
          <div className="space-y-4">
            <div className="rounded-[2px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                  Rush Break (5v5 Turn-Based AE)
                </p>
                <span className="rounded-[2px] border border-[#C8A97E]/40 bg-[#C8A97E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#C8A97E]">
                  1 MORE &amp; SWAP
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed">
                Mode turn-based 5v5 memakai{' '}
                <strong className="text-[var(--accent-astral)]">Team AE (Astral Energy, 3–6 AE)</strong>. Bebas pilih unit tim mana saja untuk beraksi (Basic Attack{' '}
                <strong className="text-[var(--text-primary)]">+1 AE</strong>, Skill, dan Ultimate). Pecahkan{' '}
                <strong className="text-[#C8A97E]">Break Meter</strong> musuh untuk memicu STUN (+40% DMG),{' '}
                <strong className="text-[#C8A97E]">1 MORE!</strong>, dan <strong className="text-[var(--text-primary)]">Swap Card (+20%)</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setPersonaDifficulty('normal');
                }}
                className={`cursor-pointer rounded-[2px] border px-3 py-2 text-left transition ${
                  personaDifficulty === 'normal'
                    ? 'border-[#0184FF] bg-[#0184FF]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                <p className="text-[12.5px] font-bold">Normal AI</p>
                <p className="text-[11px] opacity-80">Simulasi standar · +100 Shard</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setPersonaDifficulty('hard');
                }}
                className={`cursor-pointer rounded-[2px] border px-3 py-2 text-left transition ${
                  personaDifficulty === 'hard'
                    ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                <p className="text-[12.5px] font-bold">Hard AI</p>
                <p className="text-[11px] opacity-80">Stat +15% · +100 Shard</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setPersonaDifficulty('nightmare');
                }}
                className={`cursor-pointer rounded-[2px] border px-3 py-2 text-left transition ${
                  personaDifficulty === 'nightmare'
                    ? 'border-[#991B1B] bg-[#991B1B]/25 text-[#FCA5A5]'
                    : 'border-[#C76D6D]/35 bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[#C76D6D]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[12.5px] font-bold text-[#E05252]">Nightmare</p>
                  <span className="rounded-[2px] bg-[#991B1B] px-1 py-0 text-[9px] font-bold text-white">
                    HARDCORE
                  </span>
                </div>
                <p className="text-[11px] opacity-85">1.65× HP · 1.45× ATK · 4 AE AI</p>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  if (resolvedLineup5v5.length === 0) {
                    setSquadWarning('Pilih minimal 1 karakter pada Lineup 5v5 (Rush Break)');
                    setShowDuelPicker(false);
                    setActiveView('lineup');
                    return;
                  }
                  playSfx('card_pick');
                  setShowDuelPicker(false);
                  onStartRushBreak?.(resolvedLineup5v5, personaDifficulty);
                }}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] py-3 font-display text-[14px] font-bold transition hover:opacity-90 active:scale-[0.97] ${
                  personaDifficulty === 'nightmare'
                    ? 'bg-[#991B1B] text-white'
                    : 'bg-[#C8A97E] text-[#111317]'
                }`}
              >
                <Zap className="h-4 w-4" />
                Mulai VS AI ({resolvedLineup5v5.length}/5)
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('tab_switch');
                  setPvpMode('rush_break');
                  setDuelCategory('card');
                  setDuelPickerTab('pvp');
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#0184FF]/50 bg-[#0184FF]/15 py-3 font-display text-[14px] font-bold text-[#0184FF] transition hover:bg-[#0184FF]/22 active:scale-[0.97]"
              >
                <Users className="h-4 w-4" />
                PvP Rush Break (5v5)
              </button>
            </div>
          </div>
        ) : (
        <>
        <div className="grid grid-cols-2 gap-1.5 rounded-[2px] bg-[var(--bg-canvas)] p-1">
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

        {duelPickerTab === 'solo' ? (
          <div className="space-y-4">
            <div className="rounded-[2px] bg-[var(--bg-canvas)] p-4 text-[13px] text-[var(--text-secondary)]">
              <p className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Solo Simulation
              </p>
              <p className="mt-1">
                Lawan AI adaptif (Normal / Hard) untuk menguji komposisi lineup dan meraih{' '}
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
                  setActiveView('lineup');
                  return;
                }
                playSfx('card_pick');
                setShowDuelPicker(false);
                onStartSolo?.(resolvedActiveSquad);
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
            >
              <Bot className="h-4 w-4" />
              Mulai Lineup Draft (VS AI)
            </button>
          </div>
        ) : pvpRoomState?.active ? (
          <div className="space-y-3 rounded-[2px] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-[var(--accent-astral)]">
                  Room Aktif
                </span>
                <span className="rounded-[2px] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-gold)]">
                  {pvpRoomState.pvpMode === 'rush_break'
                    ? 'Rush Break (5v5)'
                    : 'Card Duel (4v4)'}
                </span>
              </div>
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
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    setPvpMode('card_duel');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border py-2 text-[12px] font-bold transition ${
                    pvpMode === 'card_duel'
                      ? 'border-[#0184FF] bg-[#0184FF]/15 text-[#0184FF]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  Card Duel (4v4)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    setPvpMode('rush_break');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border py-2 text-[12px] font-bold transition ${
                    pvpMode === 'rush_break'
                      ? 'border-[#C8A97E] bg-[#C8A97E]/15 text-[#C8A97E]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Rush Break (5v5)
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                {pvpMode === 'rush_break'
                  ? `Memakai Lineup 5v5 aktif (${resolvedLineup5v5.length}/5 unit · 2 Depan + 3 Belakang).`
                  : `Draft squad 4v4 (${resolvedActiveSquad.length}/4 unit) setelah terhubung.`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCreateRoom}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[var(--cta-bg)] py-3 font-display text-[15px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
            >
              <Swords className="h-4 w-4" />
              Buat Room {pvpMode === 'rush_break' ? 'Rush Break (5v5)' : 'Card Duel (4v4)'}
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
        </>
        )}
      </ModalShell>
    </div>
  );
}
