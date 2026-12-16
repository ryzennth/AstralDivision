import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  FileText,
  Gem,
  Gift,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShoppingBag,
  Skull,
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
  getCharacterObtainLabel,
} from '../data/characters.js';
import {
  APP_VERSION_LABEL,
  BANNER_DURATION_BADGE,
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
import { EventQuestPanel } from './EventQuestModal.jsx';
import CharacterArt from './CharacterArt.jsx';
import {
  resolveCharacterVisuals,
  resolveCosmeticRefVisual,
} from '../data/skins.js';

const MENU_TABS = [
  { id: 'arena', label: 'Arena', icon: Swords },
  { id: 'roster', label: 'Roster', icon: Users },
  { id: 'summon', label: 'Summon', icon: Sparkles },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
  { id: 'event', label: 'Event', icon: Gift },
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
  onOpenFriends,
  onOpenPatchNotes,
  onOpenProfile,
  onBuySkin,
  onToggleEquipSkin,
  onOpenTopUp,
  onExchangeTicket,
  onSummon,
  onClaimMahoraga,
  questFeedback = '',
  onCreatePvpRoom,
  onJoinPvpRoom,
  onCancelPvpRoom,
  onRefreshStats,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('arena');
  const [showPvpPanel, setShowPvpPanel] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (pvpRoomState?.active) {
      setActiveTab('arena');
      setShowPvpPanel(true);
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

  const questDoneCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (player.eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const canClaimMahoraga =
    areAllEventQuestsComplete(player.eventQuests) &&
    !player.eventQuests?.mahoragaClaimed;

  const totalMatches = player.wins + player.losses;
  const winrate =
    totalMatches > 0 ? Math.round((player.wins / totalMatches) * 100) : 0;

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

  const toggleRosterSlot = (charId) => {
    if (!ownedCharacters.includes(charId)) return;
    playCardSelect();
    if (resolvedActiveSquad.includes(charId)) {
      if (resolvedActiveSquad.length <= 1) return;
      onUpdateActiveSquad?.(resolvedActiveSquad.filter((id) => id !== charId));
    } else if (resolvedActiveSquad.length < 4) {
      onUpdateActiveSquad?.([...resolvedActiveSquad, charId]);
    } else {
      onUpdateActiveSquad?.([...resolvedActiveSquad.slice(1), charId]);
    }
  };

  const avatarVisual = resolveCosmeticRefVisual(player.profileAvatar, 'portrait');

  return (
    <div className="cyber-duel-bg relative flex min-h-[100dvh] flex-col px-3 py-3 sm:px-6 sm:py-5">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-4">
        <div className="space-y-3 sm:space-y-4">
          {/* 1. COMPACT TOP BAR (Username, Currencies, Panduan, Controls) */}
          <header className="rounded-xl border border-white/10 bg-[#111827] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Clickable Profile Block (Avatar + Username + W/L) */}
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardSelect();
                  onOpenProfile?.();
                }}
                title="Buka Profil, Showcase & History"
                className="group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-white/5"
              >
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-cyan-400/50 bg-[#0A0E17] transition group-hover:border-cyan-300 sm:h-10 sm:w-10">
                  <CharacterArt
                    src={avatarVisual.src}
                    fallbackSrc={avatarVisual.fallbackSrc}
                    alt={player.username}
                    name={player.username}
                    ambientColor={avatarVisual.character?.ambientColor}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-display text-sm font-bold text-white transition group-hover:text-cyan-200 sm:text-base">
                      {player.username}
                    </h2>
                    <span className="hidden rounded border border-white/10 bg-[#0A0E17] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 sm:inline-flex items-center gap-1.5">
                      <Trophy className="h-3 w-3 text-amber-400" />
                      {player.wins}W / {player.losses}L ({winrate}%)
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-cyan-300/90 sm:text-[10.5px]">
                    <span className="sm:hidden">{player.wins}W • {player.losses}L • </span>
                    Ketuk untuk Profil & Showcase →
                  </p>
                </div>
              </button>

              {/* Action Buttons (Friends, Panduan, Refresh, SFX, Logout) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenFriends?.();
                  }}
                  className="relative inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#0A0E17] px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  <UserPlus className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Friends</span>
                  {pendingFriendCount + unreadMessageCount > 0 && (
                    <span className="inline-flex min-w-[17px] items-center justify-center rounded-full bg-rose-500 px-1 py-0 font-mono text-[9.5px] font-black leading-4 text-white">
                      {pendingFriendCount + unreadMessageCount > 99
                        ? '99+'
                        : pendingFriendCount + unreadMessageCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenGuide?.();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Panduan</span>
                </button>
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={handleRefresh}
                  title="Refresh Profil"
                  className="cursor-pointer rounded-lg border border-white/10 bg-[#0A0E17] p-1.5 text-slate-300 transition hover:border-white/25 hover:text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => setMuted(toggleSoundMuted())}
                  title={muted ? 'Aktifkan SFX' : 'Bisukan SFX'}
                  className={`cursor-pointer rounded-lg border p-1.5 transition ${
                    muted
                      ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                      : 'border-white/10 bg-[#0A0E17] text-cyan-300 hover:border-white/25'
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-950/30 px-2.5 py-1.5 font-mono text-[11px] font-bold text-rose-200 transition hover:bg-rose-900/45"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </div>

            {/* Currencies & Event Timer Bar */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0E17] px-2 py-1 font-mono text-[11px] font-bold text-cyan-300">
                  <Coins className="h-3.5 w-3.5" />
                  {(player.astralShards || 0).toLocaleString()}
                  <span className="hidden text-slate-400 sm:inline">Shard</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0E17] px-2 py-1 font-mono text-[11px] font-bold text-amber-300">
                  <Gem className="h-3.5 w-3.5" />
                  {(player.astralPrisms || 0).toLocaleString()}
                  <span className="hidden text-slate-400 sm:inline">Prism</span>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      onOpenTopUp?.();
                    }}
                    title="Dummy Top-Up Astral Prism"
                    className="ml-0.5 inline-flex cursor-pointer items-center gap-0.5 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9.5px] text-cyan-200 hover:bg-cyan-500/35"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    <span className="hidden sm:inline">Top-Up</span>
                  </button>
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0E17] px-2 py-1 font-mono text-[11px] font-bold text-slate-200">
                  <Ticket className="h-3.5 w-3.5 text-cyan-400" />
                  {player.f2pTickets || 0} F2P • {player.paidTickets || 0} Paid
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardSelect();
                    onOpenPatchNotes?.();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-amber-400/40 bg-[#0A0E17] px-2.5 py-1 font-mono text-[10.5px] font-bold text-amber-300 transition hover:border-amber-300 hover:bg-amber-500/10"
                >
                  <FileText className="h-3 w-3" />
                  <span>{APP_VERSION_LABEL} // PATCH NOTES</span>
                  {hasUnreadPatchNotes && (
                    <span className="rounded bg-rose-500 px-1 py-0 font-mono text-[8.5px] font-black text-white">
                      NEW
                    </span>
                  )}
                </button>
                <span className="hidden items-center gap-1 font-mono text-[10px] font-semibold text-amber-300 sm:inline-flex">
                  <Sparkles className="h-3 w-3" />
                  {BANNER_DURATION_BADGE}
                </span>
              </div>
            </div>
          </header>

          {/* Live Challenge / Duel Invite Notifications */}
          {duelInviteBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-[#171E2E] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs">
                <Swords className="h-4 w-4 shrink-0 text-amber-300" />
                <p className="font-mono text-slate-200">
                  <strong className="text-amber-300">{duelInviteBanner.fromUsername}</strong>{' '}
                  menantangmu Duel PvP! Room:{' '}
                  <strong className="text-cyan-300">{duelInviteBanner.roomCode}</strong>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playCardDrop();
                    onAcceptDuelInvite?.(duelInviteBanner);
                  }}
                  className="cursor-pointer rounded-md bg-amber-400 px-3 py-1 font-display text-xs font-extrabold uppercase text-slate-950 hover:bg-amber-300"
                >
                  Terima & Gabung
                </button>
                <button
                  type="button"
                  onClick={() => onDismissDuelInvite?.()}
                  className="cursor-pointer rounded-md border border-white/10 bg-[#0A0E17] px-2 py-1 font-mono text-[10.5px] text-slate-300 hover:text-white"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {challengeToast && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/40 bg-cyan-950/35 px-3.5 py-2 font-mono text-xs text-cyan-200">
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

          {/* 2. CLEAN 5-TAB NAVIGATION (Arena, Roster, Summon, Shop, Event) */}
          <nav
            aria-label="Navigasi Utama"
            className="grid grid-cols-5 gap-1 rounded-xl border border-white/10 bg-[#111827] p-1.5 sm:gap-1.5"
          >
            {MENU_TABS.map((tab) => {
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
                  className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-2 font-display text-[10px] font-bold uppercase tracking-wider transition sm:flex-row sm:gap-1.5 sm:py-2.5 sm:text-sm ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-[#0A0E17] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>{tab.label}</span>
                  {tab.id === 'event' && canClaimMahoraga && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* 3. TAB CONTENT STAGE */}
          {activeTab === 'arena' && (
            <div className="space-y-4">
              {/* Active Squad Preview Strip */}
              <section className="rounded-xl border border-white/10 bg-[#111827] p-3.5 sm:p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                      // TIM AKTIF (4/4)
                    </p>
                    <h3 className="font-display text-sm font-bold text-white sm:text-base">
                      Astral Division: Chaos Card Duel
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setActiveTab('roster');
                    }}
                    className="cursor-pointer rounded-md border border-white/10 bg-[#0A0E17] px-2.5 py-1 font-mono text-[10.5px] font-bold text-cyan-300 transition hover:border-cyan-400/50"
                  >
                    Atur Roster
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {activeSquadChars.map((char) => {
                    const el = ELEMENTS[char.element];
                    const visuals = resolveCharacterVisuals(char, player.equippedSkins);
                    return (
                      <div
                        key={char.id}
                        className="overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17] p-1.5"
                      >
                        <div className="relative aspect-square overflow-hidden rounded">
                          <CharacterArt
                            src={visuals.portrait}
                            fallbackSrc={visuals.fallbackPortrait}
                            alt={char.name}
                            name={char.name}
                            ambientColor={char.ambientColor}
                          />
                          <span
                            className={`absolute left-1 top-1 rounded border px-1 font-mono text-[7.5px] font-bold ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                          {visuals.isAltSkin && (
                            <span className="absolute bottom-1 left-1 rounded bg-rose-500/90 px-1 font-mono text-[7px] font-black text-white">
                              SKIN
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate font-display text-[11px] font-bold text-white sm:text-xs">
                          {char.name}
                        </p>
                        <p className="hidden truncate font-mono text-[9px] text-slate-400 sm:block">
                          {char.maxHp} HP • {char.speed} SPD
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2 Mode Cards: VS AI & VS Pemain */}
              <section className="grid gap-3 md:grid-cols-2">
                {/* Mode 1: Solo AI */}
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={() => {
                    playCardDrop();
                    onStartSolo(resolvedActiveSquad);
                  }}
                  className="group flex cursor-pointer flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111827] p-5 text-left transition hover:border-cyan-400/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 p-2.5 text-cyan-300">
                      <Bot className="h-6 w-6" />
                    </div>
                    <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      +100 SHARD / WIN
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      DUEL VS AI
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                      Bertarung solo melawan AI Normal atau Hard untuk menyelesaikan Event Quest dan mengumpulkan Astral Shard.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-cyan-300 group-hover:text-cyan-200">
                    Masuk Squad Draft <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* Mode 2: PvP Room Code */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111827] p-5">
                  <div className="flex items-start justify-between">
                    <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-2.5 text-amber-300">
                      <Users className="h-6 w-6" />
                    </div>
                    <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      +135 SHARD (+35%)
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      DUEL VS PEMAIN (PvP)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                      Tantang pemain lain secara real-time dengan kode room. Kemenangan memberi +35% Astral Shard lebih banyak.
                    </p>
                  </div>

                  {!showPvpPanel && !pvpRoomState?.active ? (
                    <button
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setShowPvpPanel(true);
                      }}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-cyan-500 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400"
                    >
                      Buka Lobby PvP <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : pvpRoomState?.active && pvpRoomState.role === 'host' ? (
                    <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0A0E17] p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">
                          Kode Room Anda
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
                      <div className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#111827] px-3 py-2">
                        <span className="font-mono text-base font-extrabold tracking-widest text-amber-300">
                          {pvpRoomState.roomCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/10 bg-[#0A0E17] px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-300 hover:border-cyan-400/50"
                        >
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copied ? 'Disalin' : 'Salin'}
                        </button>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                        <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                        <span>Menunggu lawan bergabung...</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0A0E17] p-3">
                      <button
                        type="button"
                        onMouseEnter={playMenuHover}
                        onClick={handleCreateRoom}
                        className="w-full cursor-pointer rounded-lg bg-amber-400 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-amber-300"
                      >
                        + Buat Room Baru
                      </button>
                      <form onSubmit={handleJoinSubmit} className="flex gap-2">
                        <input
                          type="text"
                          value={joinCodeInput}
                          onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                          placeholder="ASTRAL-7X9M2"
                          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={pvpRoomState?.connecting}
                          className="cursor-pointer rounded-lg bg-cyan-500 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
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
              </section>
            </div>
          )}

          {activeTab === 'roster' && (
            <section className="space-y-3 rounded-xl border border-white/10 bg-[#111827] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                    // KOLEKSI & TIM AKTIF
                  </p>
                  <h3 className="font-display text-base font-bold text-white sm:text-lg">
                    Roster Aktif ({ownedCharacters.length}/{AVAILABLE_CHARACTERS.length} Dimiliki)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ketuk karakter yang dimiliki untuk mengatur 4 slot tim default Anda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playCardDrop();
                    onStartSolo(resolvedActiveSquad);
                  }}
                  className="cursor-pointer rounded-lg bg-cyan-500 px-3.5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-cyan-400"
                >
                  Lanjut ke Duel →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {AVAILABLE_CHARACTERS.map((char) => {
                  const isOwned = ownedCharacters.includes(char.id);
                  const isInActive = resolvedActiveSquad.includes(char.id);
                  const el = ELEMENTS[char.element];
                  const visuals = resolveCharacterVisuals(char, player.equippedSkins);
                  return (
                    <button
                      key={char.id}
                      type="button"
                      disabled={!isOwned}
                      onClick={() => toggleRosterSlot(char.id)}
                      className={`rounded-lg border p-2.5 text-left transition ${
                        isInActive
                          ? 'cursor-pointer border-amber-400 bg-[#182032]'
                          : isOwned
                            ? 'cursor-pointer border-white/10 bg-[#0A0E17] hover:border-cyan-400/50'
                            : 'cursor-not-allowed border-white/5 bg-[#0A0E17]/70 opacity-75'
                      }`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-md border border-white/10">
                        <CharacterArt
                          src={visuals.portrait}
                          fallbackSrc={visuals.fallbackPortrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                          className={`h-full w-full object-cover object-top ${
                            !isOwned ? 'grayscale brightness-75' : ''
                          }`}
                        />
                        {visuals.isAltSkin && isOwned && (
                          <span className="absolute bottom-1 left-1 rounded bg-rose-500/90 px-1 py-0 font-mono text-[7.5px] font-black text-white">
                            SKIN
                          </span>
                        )}
                        <span
                          className={`absolute left-1 top-1 rounded border px-1 font-mono text-[8px] font-bold ${el.badgeClass}`}
                        >
                          {char.element}
                        </span>
                        {isInActive && (
                          <span className="absolute right-1 top-1 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[8px] font-black text-slate-950">
                            <CheckCircle2 className="h-2.5 w-2.5" /> AKTIF
                          </span>
                        )}
                        {!isOwned && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 p-1.5 text-center">
                            <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-[#0A0E17] px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-amber-300">
                              <Lock className="h-2.5 w-2.5" /> TERKUNCI
                            </span>
                            <span className="font-mono text-[8px] text-slate-200">
                              {getCharacterObtainLabel(char)}
                            </span>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 truncate font-display text-xs font-bold text-white sm:text-sm">
                        {char.name}
                      </p>
                      <p className="truncate font-mono text-[9.5px] text-slate-400">
                        {char.maxHp} HP • {char.baseAtk} ATK • {char.speed} SPD
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'summon' && (
            <SummonScreen
              player={player}
              embedded
              onExchangeTicket={onExchangeTicket}
              onSummon={onSummon}
              onOpenTopUp={onOpenTopUp}
            />
          )}

          {activeTab === 'shop' && (
            <ShopScreen
              player={player}
              onBuySkin={onBuySkin}
              onToggleEquipSkin={onToggleEquipSkin}
              onOpenTopUp={onOpenTopUp}
            />
          )}

          {activeTab === 'event' && (
            <section className="rounded-xl border border-white/10 bg-[#0A0E17] p-4 sm:p-5">
              <EventQuestPanel
                eventQuests={player.eventQuests}
                ownedCharacters={ownedCharacters}
                feedbackMessage={questFeedback}
                onClaimMahoraga={onClaimMahoraga}
              />
            </section>
          )}
        </div>

        <footer className="pb-1 text-center font-mono text-[10px] text-slate-500">
          ASTRAL DIVISION {APP_VERSION_LABEL} • CLEAN TACTICAL INTERFACE
        </footer>
      </div>
    </div>
  );
}
