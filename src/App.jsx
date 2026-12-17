import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import AuthScreen from './components/AuthScreen.jsx';
import MainMenu from './components/MainMenu.jsx';
import SquadDraft from './components/SquadDraft.jsx';
import DuelTable from './components/DuelTable.jsx';
import PersonaBattle from './components/PersonaBattle.jsx';
import SummonScreen from './components/SummonScreen.jsx';
import EventQuestModal from './components/EventQuestModal.jsx';
import TopUpModal from './components/TopUpModal.jsx';
import GuideModal from './components/GuideModal.jsx';
import FriendsModal from './components/FriendsModal.jsx';
import PatchNotesModal, { PATCH_NOTES_SEEN_KEY } from './components/PatchNotesModal.jsx';
import ProfileModal from './components/ProfileModal.jsx';
import OrientationPrompt from './components/shared/OrientationPrompt.jsx';
import {
  clearAccountLoadedFlag,
  clearPlayerSession,
  fetchPlayerProfile,
  fetchPublicPlayerProfile,
  getFriends,
  getIncomingRequests,
  getOutgoingRequests,
  getStoredPlayerSession,
  getUnreadCount,
  insertSummonHistoryRecords,
  isSupabaseConfigured,
  markAccountAsLoaded,
  savePlayerProgression,
  sendDuelInvite,
  subscribeToDuelInvites,
  subscribeToFriendMessages,
  subscribeToFriendships,
  updatePlayerCosmeticsByUsername,
} from './lib/supabase.js';
import {
  buySkinWithPrisms,
  claimMahoragaReward,
  exchangeTickets,
  grantDummyTopUp,
  grantShardTopUp,
  performBannerSummon,
  saveTeamPresetSlot,
  selectCharacterSkin,
  toggleEquipSkin,
  updatePlayerProfileCustomization,
} from './engine/gachaEngine.js';
import { STARTER_CHARACTER_IDS } from './data/characters.js';
import { createPvpDuelState } from './engine/cardDuelEngine.js';
import { createPvpRoomSession, generateRoomCode } from './engine/pvpSync.js';
import {
  applyDocumentTheme,
  getStoredThemeMode,
  saveThemeMode,
} from './utils/theme.js';
import { playSfx } from './lib/sfx.js';

function App() {
  const [themeMode, setThemeMode] = useState(() => {
    const initial = getStoredThemeMode();
    applyDocumentTheme(initial);
    return initial;
  });
  const [player, setPlayer] = useState(() => getStoredPlayerSession());
  const [isAccountLoaded, setIsAccountLoaded] = useState(false);
  const [screen, setScreen] = useState(() =>
    getStoredPlayerSession() ? 'MENU' : 'AUTH'
  );

  // Solo state
  const [soloDraftedIds, setSoloDraftedIds] = useState(null);
  const [soloAiDifficulty, setSoloAiDifficulty] = useState('normal');
  const [rushBreakConfig, setRushBreakConfig] = useState(null);

  // Event / Summon / TopUp / Guide / Friends / Patch Notes modals + active squad
  const [showQuestModal, setShowQuestModal] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpInitialTab, setTopUpInitialTab] = useState('prism');
  const [isProcessingTopUp, setIsProcessingTopUp] = useState(false);
  const [isBuyingSkin, setIsBuyingSkin] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showPatchNotesModal, setShowPatchNotesModal] = useState(false);
  const [profileModalState, setProfileModalState] = useState({
    isOpen: false,
    isViewOnly: false,
    loading: false,
    error: '',
    targetProfile: null,
  });
  const [hasUnreadPatchNotes, setHasUnreadPatchNotes] = useState(() => {
    try {
      return !window.localStorage.getItem(PATCH_NOTES_SEEN_KEY);
    } catch {
      return true;
    }
  });
  const [friendData, setFriendData] = useState({
    friends: [],
    incomingRequests: [],
    outgoingRequests: [],
    loading: false,
    error: '',
  });
  const [unreadMessages, setUnreadMessages] = useState({
    totalUnread: 0,
    unreadBySender: {},
  });
  const [duelInviteBanner, setDuelInviteBanner] = useState(null);
  const [challengeToast, setChallengeToast] = useState('');
  const [topUpFeedback, setTopUpFeedback] = useState('');
  const [questFeedback, setQuestFeedback] = useState('');
  const [activeSquadIds, setActiveSquadIds] = useState(() => {
    try {
      const session = getStoredPlayerSession();
      const pid = session?.id;
      if (!pid) return [];
      const raw = window.localStorage.getItem(`astral_division_active_squad_${pid}`);
      if (raw === null) {
        const owned = session.ownedCharacters || STARTER_CHARACTER_IDS;
        return owned.slice(0, 4);
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const handleUpdateActiveSquad = (nextIds) => {
    const clean = Array.isArray(nextIds) ? nextIds.filter(Boolean).slice(0, 4) : [];
    setActiveSquadIds(clean);
    const pid = playerRef.current?.id || player?.id;
    if (pid) {
      try {
        window.localStorage.setItem(
          `astral_division_active_squad_${pid}`,
          JSON.stringify(clean)
        );
      } catch {
        // ignore storage errors
      }
    }
  };

  const [lineup5v5Ids, setLineup5v5Ids] = useState(() => {
    try {
      const session = getStoredPlayerSession();
      const pid = session?.id;
      if (!pid) return [];
      const raw = window.localStorage.getItem(`astral_division_lineup_5v5_${pid}`);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
      if (Array.isArray(session.lineup5v5) && session.lineup5v5.length > 0) {
        return session.lineup5v5;
      }
      // Fallback di memori ke 4 slot aktif tanpa menimpa profil/Supabase
      const fallbackRaw4 = window.localStorage.getItem(`astral_division_active_squad_${pid}`);
      const fallback4 = fallbackRaw4 ? JSON.parse(fallbackRaw4) : null;
      return Array.isArray(fallback4) ? fallback4.slice(0, 4) : [];
    } catch {
      return [];
    }
  });

  const handleUpdateLineup5v5 = (nextIds) => {
    const clean = Array.isArray(nextIds) ? nextIds.filter(Boolean).slice(0, 5) : [];
    setLineup5v5Ids(clean);
    const current = playerRef.current;
    const pid = current?.id;
    if (pid) {
      try {
        window.localStorage.setItem(
          `astral_division_lineup_5v5_${pid}`,
          JSON.stringify(clean)
        );
      } catch {
        // ignore storage errors
      }
    }
    if (!current?.id || !isAccountLoadedRef.current) {
      console.warn('[App] lineup5v5 diperbarui lokal saja (menunggu isAccountLoaded === true).');
      return;
    }
    if (!Array.isArray(current.ownedCharacters) || current.ownedCharacters.length === 0) {
      console.error('[App] Guard: ownedCharacters kosong, membatalkan sinkronisasi lineup5v5 ke Supabase.');
      return;
    }
    setPlayer((prev) => (prev ? { ...prev, lineup5v5: clean } : prev));
    persistProgression({ lineup5v5: clean });
  };

  useEffect(() => {
    if (!player?.id) {
      setActiveSquadIds([]);
      setLineup5v5Ids([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`astral_division_active_squad_${player.id}`);
      let resolved4 = [];
      if (raw === null) {
        const seeded = (player.ownedCharacters || STARTER_CHARACTER_IDS).slice(0, 4);
        if (isAccountLoadedRef.current) {
          window.localStorage.setItem(
            `astral_division_active_squad_${player.id}`,
            JSON.stringify(seeded)
          );
        }
        resolved4 = seeded;
        setActiveSquadIds(seeded);
      } else {
        const parsed = JSON.parse(raw);
        resolved4 = Array.isArray(parsed) ? parsed : [];
        setActiveSquadIds(resolved4);
      }

      const raw5 = window.localStorage.getItem(`astral_division_lineup_5v5_${player.id}`);
      if (raw5 !== null) {
        const parsed5 = JSON.parse(raw5);
        setLineup5v5Ids(Array.isArray(parsed5) ? parsed5 : []);
      } else if (Array.isArray(player.lineup5v5) && player.lineup5v5.length > 0) {
        setLineup5v5Ids(player.lineup5v5);
      } else {
        // Inisialisasi di memori saja tanpa memicu auto-save atau localStorage overwrite
        setLineup5v5Ids(resolved4.slice(0, 4));
      }
    } catch {
      setActiveSquadIds([]);
      setLineup5v5Ids([]);
    }
  }, [player?.id]);

  // PvP state
  const [pvpRoom, setPvpRoom] = useState({
    active: false,
    connecting: false,
    role: null, // 'host' | 'guest'
    roomCode: '',
    pvpMode: 'card_duel', // 'card_duel' | 'rush_break'
    opponentName: 'Lawan',
    opponentReconnecting: false,
    opponentLeft: false,
    error: '',
  });
  const [pvpRushMatch, setPvpRushMatch] = useState(null);
  const [pvpDraft, setPvpDraft] = useState({
    localIds: [],
    localReady: false,
    opponentIds: [],
    opponentReady: false,
    opponentCount: 0,
    opponentSkins: {},
  });
  const [pvpInitialState, setPvpInitialState] = useState(null);

  const pvpSessionRef = useRef(null);
  const duelHandlerRef = useRef(null);
  const pendingDuelMsgsRef = useRef([]);
  const pvpDraftRef = useRef(pvpDraft);
  pvpDraftRef.current = pvpDraft;
  const pvpRoomRef = useRef(pvpRoom);
  pvpRoomRef.current = pvpRoom;
  const lineup5v5IdsRef = useRef(lineup5v5Ids);
  lineup5v5IdsRef.current = lineup5v5Ids;
  const playerRef = useRef(player);
  playerRef.current = player;
  const isAccountLoadedRef = useRef(isAccountLoaded);
  isAccountLoadedRef.current = isAccountLoaded;
  const txSeqRef = useRef(0);
  const supabaseSaveChainRef = useRef(Promise.resolve());
  const topUpLockRef = useRef(false);
  const skinTxLockRef = useRef(false);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const pvpHandlersRef = useRef({
    onStatus: null,
    onEvent: null,
    onOpponentLeave: null,
  });

  // Kelola tema Light / Dark / System (+ listener prefers-color-scheme live saat mode 'system')
  useEffect(() => {
    saveThemeMode(themeMode);
    applyDocumentTheme(themeMode);
    if (themeMode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      applyDocumentTheme('system');
    };
    mq.addEventListener?.('change', handleMediaChange);
    return () => {
      mq.removeEventListener?.('change', handleMediaChange);
    };
  }, [themeMode]);

  // Aktifkan fullscreen immersive mode di Android/iOS native dengan menyembunyikan status bar
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      StatusBar.hide().catch(() => {});
    } catch {
      // Abaikan jika StatusBar tidak tersedia
    }
  }, []);

  // Refresh profil terbaru dari Supabase saat startup bila ada sesi tersimpan (blokir semua save sebelum fetch sukses)
  useEffect(() => {
    if (!player?.id) {
      isAccountLoadedRef.current = false;
      setIsAccountLoaded(false);
      return;
    }
    if (!isSupabaseConfigured) {
      markAccountAsLoaded(player.id);
      isAccountLoadedRef.current = true;
      setIsAccountLoaded(true);
      return;
    }
    const mountSeq = txSeqRef.current;
    fetchPlayerProfile(player.id)
      .then((fresh) => {
        if (!fresh) {
          console.error('[App] Gagal memuat profil terbaru dari Supabase — mempertahankan sesi lokal aman & memblokir auto-save agar tidak menimpa progres.');
          return;
        }
        markAccountAsLoaded(fresh.id);
        isAccountLoadedRef.current = true;
        setIsAccountLoaded(true);
        if (txSeqRef.current === mountSeq) {
          playerRef.current = fresh;
          setPlayer(fresh);
        }
      })
      .catch((err) => {
        console.error('[App] Exception saat refresh profil startup — memblokir auto-save:', err);
      });
  }, []);

  const cleanupPvpSession = useCallback(async () => {
    if (pvpSessionRef.current) {
      await pvpSessionRef.current.destroy();
      pvpSessionRef.current = null;
    }
    setPvpRoom({
      active: false,
      connecting: false,
      role: null,
      roomCode: '',
      pvpMode: 'card_duel',
      opponentName: 'Lawan',
      opponentReconnecting: false,
      opponentLeft: false,
      error: '',
    });
    setPvpRushMatch(null);
    duelHandlerRef.current = null;
    setPvpDraft({
      localIds: [],
      localReady: false,
      opponentIds: [],
      opponentReady: false,
      opponentCount: 0,
      opponentSkins: {},
    });
    setPvpInitialState(null);
    pendingDuelMsgsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      if (pvpSessionRef.current) {
        pvpSessionRef.current.destroy();
      }
    };
  }, []);

  // Host otomatis mulai duel saat kedua pemain READY di PvP Draft
  useEffect(() => {
    if (
      screen === 'PVP_DRAFT' &&
      pvpRoom.role === 'host' &&
      pvpDraft.localReady &&
      pvpDraft.opponentReady &&
      pvpDraft.localIds.length >= 1 &&
      pvpDraft.opponentIds.length >= 1 &&
      pvpSessionRef.current
    ) {
      const initialState = createPvpDuelState(
        pvpDraft.localIds,
        pvpDraft.opponentIds,
        player?.username || 'Host',
        pvpRoom.opponentName || 'Guest',
        player?.equippedSkins || {},
        pvpDraft.opponentSkins || {}
      );
      pendingDuelMsgsRef.current = [];
      setPvpInitialState(initialState);
      pvpSessionRef.current.send('INITIAL_STATE', { initialState });
      setScreen('PVP_DUEL');
    }
  }, [screen, pvpRoom.role, pvpRoom.opponentName, pvpDraft, player?.username, player?.equippedSkins]);

  // Selalu perbarui handler PvP di useRef agar onEvent membaca state terbaru (hindari stale closure)
  pvpHandlersRef.current = {
    onStatus: (status, info) => {
      const currentRole = pvpRoomRef.current.role;
      const activeSession = pvpSessionRef.current;
      if (status === 'PEER_CONNECTED') {
        const currentMode = pvpRoomRef.current.pvpMode || 'card_duel';
        setPvpRoom((prev) => ({
          ...prev,
          connecting: false,
          opponentName: info?.username || prev.opponentName,
          opponentReconnecting: false,
          opponentLeft: false,
        }));
        if (currentRole === 'host' && activeSession) {
          activeSession.send('JOIN_ACK', {
            hostPlayer: playerRef.current,
            pvpMode: currentMode,
            lineup5v5Ids: lineup5v5IdsRef.current,
          });
        }
        if (currentMode !== 'rush_break') {
          setScreen((curr) => (curr === 'MENU' ? 'PVP_DRAFT' : curr));
        }
      } else if (status === 'PEER_RECONNECTING') {
        setPvpRoom((prev) => ({
          ...prev,
          opponentReconnecting: true,
        }));
      } else if (status === 'PEER_RECONNECTED') {
        setPvpRoom((prev) => ({
          ...prev,
          opponentReconnecting: false,
          opponentLeft: false,
        }));
      } else if (status === 'ERROR') {
        setPvpRoom((prev) => ({
          ...prev,
          connecting: false,
          error: 'Gagal terhubung ke channel Supabase Realtime.',
        }));
      }
    },
    onEvent: (msg) => {
      const { type, payload, senderName } = msg || {};
      const currentRole = pvpRoomRef.current.role;
      const activeSession = pvpSessionRef.current;

      if (type === 'JOIN_HELLO' && currentRole === 'host') {
        const hostMode = pvpRoomRef.current.pvpMode || 'card_duel';
        const oppName = payload?.player?.username || senderName || 'Guest';
        setPvpRoom((prev) => ({
          ...prev,
          connecting: false,
          opponentName: oppName,
          opponentLeft: false,
        }));
        activeSession?.send('JOIN_ACK', {
          hostPlayer: playerRef.current,
          pvpMode: hostMode,
          lineup5v5Ids: lineup5v5IdsRef.current,
        });
        if (hostMode === 'rush_break') {
          setPvpRushMatch({
            localIds: lineup5v5IdsRef.current,
            opponentIds: payload?.lineup5v5Ids || [],
            opponentSkins: payload?.player?.equippedSkins || {},
          });
          setScreen((curr) => (curr === 'PVP_RUSH_BREAK' ? curr : 'PVP_RUSH_BREAK'));
        } else {
          setScreen('PVP_DRAFT');
        }
      } else if (type === 'JOIN_ACK' && currentRole === 'guest') {
        const agreedMode = payload?.pvpMode || pvpRoomRef.current.pvpMode || 'card_duel';
        const oppName = payload?.hostPlayer?.username || senderName || 'Host';
        setPvpRoom((prev) => ({
          ...prev,
          connecting: false,
          pvpMode: agreedMode,
          opponentName: oppName,
          opponentLeft: false,
        }));
        if (agreedMode === 'rush_break') {
          if (screenRef.current !== 'PVP_RUSH_BREAK') {
            activeSession?.send('JOIN_HELLO', {
              player: playerRef.current,
              pvpMode: 'rush_break',
              lineup5v5Ids: lineup5v5IdsRef.current,
            });
            setPvpRushMatch({
              localIds: lineup5v5IdsRef.current,
              opponentIds: payload?.lineup5v5Ids || [],
              opponentSkins: payload?.hostPlayer?.equippedSkins || {},
            });
            setScreen('PVP_RUSH_BREAK');
          }
        } else {
          setScreen('PVP_DRAFT');
        }
      } else if (type === 'DRAFT_PROGRESS') {
        setPvpDraft((prev) => ({
          ...prev,
          opponentCount: payload?.count ?? 0,
        }));
      } else if (type === 'DRAFT_READY') {
        setPvpDraft((prev) => ({
          ...prev,
          opponentIds: payload?.ids || [],
          opponentReady: Boolean(payload?.ready),
          opponentCount: payload?.ids?.length ?? prev.opponentCount,
          opponentSkins: payload?.equippedSkins || prev.opponentSkins || {},
        }));
      } else if (type === 'INITIAL_STATE' && currentRole === 'guest') {
        pendingDuelMsgsRef.current = [];
        setPvpInitialState(payload.initialState);
        setScreen('PVP_DUEL');
      } else if (duelHandlerRef.current) {
        duelHandlerRef.current(msg);
      } else {
        pendingDuelMsgsRef.current.push(msg);
      }
    },
    onOpponentLeave: () => {
      setPvpRoom((prev) => ({
        ...prev,
        opponentReconnecting: false,
        opponentLeft: true,
      }));
    },
  };

  useEffect(() => {
    pvpSessionRef.current?.setHandlers(pvpHandlersRef.current);
  }, [screen, pvpRoom, pvpDraft, player]);

  const startPvpConnection = useCallback(
    async (roomCode, role, pvpMode = 'card_duel') => {
      await cleanupPvpSession();

      const nextRoom = {
        active: true,
        connecting: role === 'guest',
        role,
        roomCode,
        pvpMode: pvpMode === 'rush_break' ? 'rush_break' : 'card_duel',
        opponentName: 'Lawan',
        opponentReconnecting: false,
        opponentLeft: false,
        error: '',
      };
      pvpRoomRef.current = nextRoom;
      setPvpRoom(nextRoom);

      const session = createPvpRoomSession({
        roomCode,
        role,
        player: playerRef.current,
        pvpMode: nextRoom.pvpMode,
        lineup5v5Ids: lineup5v5IdsRef.current,
        onStatus: (status, info) => pvpHandlersRef.current.onStatus?.(status, info),
        onEvent: (msg) => pvpHandlersRef.current.onEvent?.(msg),
        onOpponentLeave: () => pvpHandlersRef.current.onOpponentLeave?.(),
      });

      pvpSessionRef.current = session;
      session.setHandlers(pvpHandlersRef.current);
    },
    [cleanupPvpSession]
  );

  const registerDuelHandler = useCallback((fn) => {
    duelHandlerRef.current = fn;
    if (pendingDuelMsgsRef.current.length > 0) {
      const queued = [...pendingDuelMsgsRef.current];
      pendingDuelMsgsRef.current = [];
      (async () => {
        for (const msg of queued) {
          if (duelHandlerRef.current !== fn) break;
          await fn?.(msg);
        }
      })();
    }
    return () => {
      if (duelHandlerRef.current === fn) {
        duelHandlerRef.current = null;
      }
    };
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    const uname = playerRef.current?.username;
    if (!uname) return;
    const res = await getUnreadCount(uname);
    if (res.ok) {
      setUnreadMessages({
        totalUnread: res.totalUnread || 0,
        unreadBySender: res.unreadBySender || {},
      });
    }
  }, []);

  const refreshFriendData = useCallback(async () => {
    const uname = playerRef.current?.username;
    if (!uname) return;
    setFriendData((prev) => ({ ...prev, loading: true }));
    const [friendsRes, inRes, outRes, unreadRes] = await Promise.all([
      getFriends(uname),
      getIncomingRequests(uname),
      getOutgoingRequests(uname),
      getUnreadCount(uname),
    ]);
    const err =
      (!friendsRes.ok && friendsRes.error) ||
      (!inRes.ok && inRes.error) ||
      (!outRes.ok && outRes.error) ||
      '';
    setFriendData({
      friends: friendsRes.friends || [],
      incomingRequests: inRes.requests || [],
      outgoingRequests: outRes.requests || [],
      loading: false,
      error: err,
    });
    if (unreadRes.ok) {
      setUnreadMessages({
        totalUnread: unreadRes.totalUnread || 0,
        unreadBySender: unreadRes.unreadBySender || {},
      });
    }
  }, []);

  useEffect(() => {
    if (!player?.username) {
      setFriendData({
        friends: [],
        incomingRequests: [],
        outgoingRequests: [],
        loading: false,
        error: '',
      });
      setUnreadMessages({ totalUnread: 0, unreadBySender: {} });
      setDuelInviteBanner(null);
      return undefined;
    }

    refreshFriendData();
    const unsubFriends = subscribeToFriendships(player.username, () => {
      refreshFriendData();
    });
    const unsubMessages = subscribeToFriendMessages(player.username, (payload) => {
      const sender = String(payload?.new?.sender_username || '').toLowerCase();
      if (sender && sender !== player.username.toLowerCase()) {
        playSfx('chat_notif');
      }
      refreshUnreadCount();
    });
    const unsubInvites = subscribeToDuelInvites(player.username, (invite) => {
      playSfx('chat_notif');
      setDuelInviteBanner(invite);
    });
    const pollId = setInterval(() => {
      if (screenRef.current === 'MENU') {
        refreshFriendData();
      }
    }, 20000);

    return () => {
      unsubFriends();
      unsubMessages();
      unsubInvites();
      clearInterval(pollId);
    };
  }, [player?.username, refreshFriendData, refreshUnreadCount]);

  const handleOpenPatchNotes = () => {
    setShowPatchNotesModal(true);
    setHasUnreadPatchNotes(false);
    try {
      window.localStorage.setItem(PATCH_NOTES_SEEN_KEY, '1');
    } catch {
      // ignore storage error
    }
  };

  const handleLogout = async () => {
    await cleanupPvpSession();
    clearPlayerSession();
    isAccountLoadedRef.current = false;
    setIsAccountLoaded(false);
    playerRef.current = null;
    setPlayer(null);
    setSoloDraftedIds(null);
    setShowQuestModal(false);
    setShowTopUpModal(false);
    setShowGuideModal(false);
    setShowFriendsModal(false);
    setShowPatchNotesModal(false);
    setProfileModalState({
      isOpen: false,
      isViewOnly: false,
      loading: false,
      error: '',
      targetProfile: null,
    });
    setDuelInviteBanner(null);
    setChallengeToast('');
    setScreen('AUTH');
  };

  const persistProgression = (nextProg) => {
    const base = playerRef.current || player;
    if (!base?.id || !isAccountLoadedRef.current) {
      console.warn('[App] persistProgression dibatalkan: akun belum selesai di-load (!isAccountLoaded).');
      return null;
    }
    const mergedOwned = Array.isArray(nextProg?.ownedCharacters)
      ? nextProg.ownedCharacters
      : base.ownedCharacters;
    if (!Array.isArray(mergedOwned) || mergedOwned.length === 0) {
      console.error('[App] Guard: ownedCharacters kosong — auto-save ke Supabase dibatalkan.');
      return null;
    }
    const txSeq = ++txSeqRef.current;
    const mergedFull = {
      ...base,
      ...(nextProg || {}),
      astralShards: Math.max(0, Number(nextProg?.astralShards ?? base.astralShards ?? 0)),
      astralPrisms: Math.max(0, Number(nextProg?.astralPrisms ?? base.astralPrisms ?? 0)),
      f2pTickets: Math.max(0, Number(nextProg?.f2pTickets ?? base.f2pTickets ?? 0)),
      paidTickets: Math.max(0, Number(nextProg?.paidTickets ?? base.paidTickets ?? 0)),
    };
    playerRef.current = mergedFull;
    setPlayer((prev) => (prev ? { ...prev, ...mergedFull } : mergedFull));

    const queuedSave = supabaseSaveChainRef.current
      .catch(() => {})
      .then(() => savePlayerProgression(mergedFull, mergedFull))
      .then((synced) => {
        if (synced && txSeqRef.current === txSeq) {
          const { _syncError: _ignored, ...cleanSynced } = synced;
          playerRef.current = cleanSynced;
          setPlayer(cleanSynced);
        }
        return synced;
      });
    supabaseSaveChainRef.current = queuedSave;
    return queuedSave;
  };

  const withTopUpLock = async (fn) => {
    if (topUpLockRef.current) {
      return { ok: false, error: 'Transaksi sedang diproses...' };
    }
    topUpLockRef.current = true;
    setIsProcessingTopUp(true);
    const minCooldown = new Promise((resolve) => setTimeout(resolve, 480));
    try {
      const result = await fn();
      await Promise.all([supabaseSaveChainRef.current.catch(() => {}), minCooldown]);
      return result;
    } finally {
      topUpLockRef.current = false;
      setIsProcessingTopUp(false);
    }
  };

  const applyPlayerTransaction = (computeFn, defaultError) => {
    const base = playerRef.current || player;
    if (!base) return { ok: false, error: 'Sesi pemain belum siap.' };
    if (!isAccountLoadedRef.current) {
      console.warn('[App] Transaksi dibatalkan: akun belum selesai dimuat dari server (!isAccountLoaded).');
      return { ok: false, error: 'Akun masih menyinkronkan data dari server. Tunggu sebentar lalu coba lagi.' };
    }
    const txRes = computeFn(base);
    if (!txRes?.ok || !txRes.nextProgression) {
      return { ok: false, error: txRes?.error || defaultError };
    }
    const nextProg = txRes.nextProgression;
    if (
      nextProg.astralShards < 0 ||
      nextProg.astralPrisms < 0 ||
      nextProg.f2pTickets < 0 ||
      nextProg.paidTickets < 0
    ) {
      return { ok: false, error: 'Saldo tidak mencukupi.' };
    }
    const txSeq = ++txSeqRef.current;
    const snapshot = { ...base, ...nextProg };
    playerRef.current = snapshot;
    setPlayer((prev) => (prev ? { ...prev, ...nextProg } : snapshot));
    return { ...txRes, txSeq, snapshot };
  };

  const handleDummyTopUp = async (packageId) => {
    return withTopUpLock(async () => {
      try {
        const txRes = applyPlayerTransaction(
          (base) => grantDummyTopUp(base, packageId),
          'Top-Up gagal.'
        );
        if (!txRes.ok) return txRes;
        const { txSeq, snapshot } = txRes;

        const savePromise = supabaseSaveChainRef.current
          .catch(() => {})
          .then(() => savePlayerProgression(snapshot, txRes.nextProgression))
          .then((synced) => {
            if (synced) {
              const { _syncError: _ignored, ...cleanSynced } = synced;
              if (txSeqRef.current === txSeq) {
                playerRef.current = cleanSynced;
                setPlayer(cleanSynced);
              }
            }
            return synced;
          });
        supabaseSaveChainRef.current = savePromise;
        const synced = await savePromise;
        if (synced?._syncError) {
          return { ok: false, error: synced._syncError };
        }

        setTopUpFeedback(
          `Berhasil menambah +${txRes.package.prisms.toLocaleString()} Astral Prism (${txRes.package.name})!`
        );
        return txRes;
      } catch (err) {
        return { ok: false, error: err?.message || 'Top-Up gagal diproses.' };
      }
    });
  };

  const handleShardTopUp = async (packageId) => {
    return withTopUpLock(async () => {
      try {
        const txRes = applyPlayerTransaction(
          (base) => grantShardTopUp(base, packageId),
          'Top-Up Shard gagal.'
        );
        if (!txRes.ok) return txRes;
        const { txSeq, snapshot } = txRes;

        const savePromise = supabaseSaveChainRef.current
          .catch(() => {})
          .then(() => savePlayerProgression(snapshot, txRes.nextProgression))
          .then((synced) => {
            if (synced) {
              const { _syncError: _ignored, ...cleanSynced } = synced;
              if (txSeqRef.current === txSeq) {
                playerRef.current = cleanSynced;
                setPlayer(cleanSynced);
              }
            }
            return synced;
          });
        supabaseSaveChainRef.current = savePromise;
        const synced = await savePromise;
        if (synced?._syncError) {
          return { ok: false, error: synced._syncError };
        }

        setTopUpFeedback(
          `Berhasil menambah +${txRes.package.shards.toLocaleString()} Astral Shard (${txRes.package.name})!`
        );
        return txRes;
      } catch (err) {
        return { ok: false, error: err?.message || 'Top-Up Shard gagal diproses.' };
      }
    });
  };

  const handleExchangeTicket = async (ticketType, qty) => {
    return withTopUpLock(async () => {
      try {
        const txRes = applyPlayerTransaction(
          (base) => exchangeTickets(base, ticketType, qty),
          'Penukaran tiket gagal.'
        );
        if (!txRes.ok) return txRes;
        const { txSeq, snapshot } = txRes;

        const savePromise = supabaseSaveChainRef.current
          .catch(() => {})
          .then(() => savePlayerProgression(snapshot, txRes.nextProgression))
          .then((synced) => {
            if (synced) {
              const { _syncError: _ignored, ...cleanSynced } = synced;
              if (txSeqRef.current === txSeq) {
                playerRef.current = cleanSynced;
                setPlayer(cleanSynced);
              }
            }
            return synced;
          });
        supabaseSaveChainRef.current = savePromise;
        const synced = await savePromise;
        if (synced?._syncError) {
          return { ok: false, error: synced._syncError };
        }

        setTopUpFeedback(
          `Berhasil menukar +${qty} ${ticketType === 'paid' ? 'Paid Ticket' : 'Free Ticket'}!`
        );
        return txRes;
      } catch (err) {
        return { ok: false, error: err?.message || 'Penukaran tiket gagal diproses.' };
      }
    });
  };

  const handleBannerSummon = (bannerId, ticketType, count) => {
    if (!isAccountLoadedRef.current) {
      return { ok: false, error: 'Akun masih menyinkronkan data dari server. Tunggu sebentar.' };
    }
    const res = performBannerSummon(
      playerRef.current || player,
      bannerId,
      ticketType,
      count,
      playerRef.current?.username || player?.username
    );
    if (!res.ok) return res;
    persistProgression(res.nextProgression);
    const uname = playerRef.current?.username || player?.username;
    if (uname && Array.isArray(res.summonEntries) && res.summonEntries.length > 0) {
      insertSummonHistoryRecords(uname, res.summonEntries);
    }
    return res;
  };

  const handleBuySkin = async (skinId) => {
    if (skinTxLockRef.current) {
      return { ok: false, error: 'Pembelian skin sedang diproses...' };
    }
    skinTxLockRef.current = true;
    setIsBuyingSkin(true);

    try {
      const txRes = applyPlayerTransaction(
        (base) => buySkinWithPrisms(base, skinId),
        'Pembelian skin gagal.'
      );
      if (!txRes.ok) return txRes;
      const { txSeq, snapshot } = txRes;

      const savePromise = supabaseSaveChainRef.current
        .catch(() => {})
        .then(async () => {
          const synced = await savePlayerProgression(snapshot, txRes.nextProgression);
          if (snapshot.username) {
            await updatePlayerCosmeticsByUsername(snapshot.username, txRes.nextProgression);
          }
          if (synced && txSeqRef.current === txSeq) {
            const { _syncError: _ignored, ...cleanSynced } = synced;
            const safeMerged = {
              ...cleanSynced,
              astralPrisms: txRes.nextProgression.astralPrisms,
              ownedSkins: Array.from(
                new Set([
                  ...(cleanSynced.ownedSkins || []),
                  ...(txRes.nextProgression.ownedSkins || []),
                ])
              ),
              equippedSkins: {
                ...(cleanSynced.equippedSkins || {}),
                ...(txRes.nextProgression.equippedSkins || {}),
              },
            };
            playerRef.current = safeMerged;
            setPlayer(safeMerged);
            return safeMerged;
          }
          return synced || snapshot;
        });

      supabaseSaveChainRef.current = savePromise;
      await savePromise;
      return txRes;
    } catch (err) {
      return { ok: false, error: err?.message || 'Pembelian skin gagal.' };
    } finally {
      skinTxLockRef.current = false;
      setIsBuyingSkin(false);
    }
  };

  const handleToggleEquipSkin = async (skinId) => {
    if (skinTxLockRef.current) {
      return { ok: false, error: 'Perubahan skin sedang diproses...' };
    }
    skinTxLockRef.current = true;
    setIsBuyingSkin(true);

    try {
      const txRes = applyPlayerTransaction(
        (base) => toggleEquipSkin(base, skinId),
        'Gagal mengganti skin.'
      );
      if (!txRes.ok) return txRes;
      const { txSeq, snapshot } = txRes;

      const savePromise = supabaseSaveChainRef.current
        .catch(() => {})
        .then(async () => {
          const synced = await savePlayerProgression(snapshot, txRes.nextProgression);
          if (snapshot.username) {
            await updatePlayerCosmeticsByUsername(snapshot.username, txRes.nextProgression);
          }
          if (synced && txSeqRef.current === txSeq) {
            const { _syncError: _ignored, ...cleanSynced } = synced;
            const safeMerged = {
              ...cleanSynced,
              equippedSkins: txRes.nextProgression.equippedSkins,
            };
            playerRef.current = safeMerged;
            setPlayer(safeMerged);
          }
          return synced || snapshot;
        });

      supabaseSaveChainRef.current = savePromise;
      await savePromise;
      return txRes;
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal mengganti skin.' };
    } finally {
      skinTxLockRef.current = false;
      setIsBuyingSkin(false);
    }
  };

  const handleSelectCharacterSkin = async (characterId, skinId = null) => {
    const txRes = applyPlayerTransaction(
      (base) => selectCharacterSkin(base, characterId, skinId),
      'Gagal memilih skin.'
    );
    if (!txRes.ok) return txRes;
    const { txSeq, snapshot } = txRes;

    const savePromise = supabaseSaveChainRef.current
      .catch(() => {})
      .then(async () => {
        const synced = await savePlayerProgression(snapshot, txRes.nextProgression);
        if (snapshot.username) {
          await updatePlayerCosmeticsByUsername(snapshot.username, txRes.nextProgression);
        }
        if (synced && txSeqRef.current === txSeq) {
          const { _syncError: _ignored, ...cleanSynced } = synced;
          const safeMerged = {
            ...cleanSynced,
            equippedSkins: txRes.nextProgression.equippedSkins,
          };
          playerRef.current = safeMerged;
          setPlayer(safeMerged);
        }
        return synced || snapshot;
      });
    supabaseSaveChainRef.current = savePromise;
    await savePromise;
    return txRes;
  };

  const handleSaveTeamPreset = (presetIndex, payload) => {
    if (!isAccountLoadedRef.current) {
      return { ok: false, error: 'Akun masih menyinkronkan data dari server.' };
    }
    const res = saveTeamPresetSlot(player, presetIndex, payload);
    if (!res.ok) return res;
    persistProgression(res.nextProgression);
    return res;
  };

  const handleSaveProfileCustomization = (customization) => {
    if (!isAccountLoadedRef.current) {
      console.warn('[App] Simpan profil ditolak: akun belum selesai di-load (!isAccountLoaded).');
      return;
    }
    const res = updatePlayerProfileCustomization(player, customization);
    if (!res.ok) return;
    persistProgression(res.nextProgression);
    if (player?.username) {
      updatePlayerCosmeticsByUsername(player.username, res.nextProgression);
    }
  };

  const handleOpenOwnProfile = () => {
    setProfileModalState({
      isOpen: true,
      isViewOnly: false,
      loading: false,
      error: '',
      targetProfile: null,
    });
  };

  const handleViewFriendProfile = async (friendUsername) => {
    if (!friendUsername) return;
    setProfileModalState({
      isOpen: true,
      isViewOnly: true,
      loading: true,
      error: '',
      targetProfile: null,
    });
    const res = await fetchPublicPlayerProfile(friendUsername);
    if (!res.ok) {
      setProfileModalState({
        isOpen: true,
        isViewOnly: true,
        loading: false,
        error: res.error || 'Gagal memuat profil teman.',
        targetProfile: null,
      });
      return;
    }
    setProfileModalState({
      isOpen: true,
      isViewOnly: true,
      loading: false,
      error: '',
      targetProfile: res.profile,
    });
  };

  const handleMatchRecorded = useCallback((updatedOrResult) => {
    const resolved = updatedOrResult?.player || updatedOrResult;
    if (!resolved || !resolved.id || !resolved.username) {
      console.warn('[App] handleMatchRecorded diabaikan: payload profil tidak lengkap.', updatedOrResult);
      return;
    }
    setPlayer((prev) => {
      const merged = prev ? { ...prev, ...resolved } : resolved;
      playerRef.current = merged;
      return merged;
    });
  }, []);

  const handleClaimMahoraga = () => {
    const res = claimMahoragaReward(player);
    if (!res.ok) {
      setQuestFeedback(res.error || 'Gagal mengklaim Mahoraga.');
      return;
    }
    persistProgression(res.nextProgression);
    setQuestFeedback(
      res.alreadyOwned
        ? `Mahoraga sudah dimiliki — dikonversi menjadi +${res.shardBonus} Astral Shard!`
        : 'Mahoraga (S-Limited) berhasil diklaim dan ditambahkan ke koleksimu!'
    );
  };

  const handleChallengeFriendPvp = async (friendUsername, mode = 'card_duel') => {
    if (!player?.username || !friendUsername) return;
    const code = generateRoomCode();
    const resolvedMode = mode === 'rush_break' ? 'rush_break' : 'card_duel';
    setShowFriendsModal(false);
    await startPvpConnection(code, 'host', resolvedMode);
    sendDuelInvite(player.username, friendUsername, code, resolvedMode);
    let copiedToClipboard = false;
    try {
      await navigator.clipboard.writeText(code);
      copiedToClipboard = true;
    } catch {
      // ignore clipboard error
    }
    const modeText = resolvedMode === 'rush_break' ? 'Rush Break 5v5' : 'Card Duel 4v4';
    setChallengeToast(
      `Room ${modeText} (${code}) dibuat & undangan dikirim ke ${friendUsername}${copiedToClipboard ? ' (kode disalin ke clipboard)' : ''}!`
    );
  };

  const renderScreen = () => {
  if (screen === 'AUTH' || !player) {
    return (
      <AuthScreen
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        onAuthenticated={(authPlayer) => {
          markAccountAsLoaded(authPlayer.id);
          playerRef.current = authPlayer;
          isAccountLoadedRef.current = true;
          setIsAccountLoaded(true);
          setPlayer(authPlayer);
          setScreen('MENU');
        }}
      />
    );
  }

  if (screen === 'MENU') {
    return (
      <>
        <MainMenu
          player={player}
          themeMode={themeMode}
          onChangeTheme={setThemeMode}
          pvpRoomState={pvpRoom}
          activeSquadIds={activeSquadIds}
          lineup5v5Ids={lineup5v5Ids}
          pendingFriendCount={friendData.incomingRequests.length}
          unreadMessageCount={unreadMessages.totalUnread}
          hasUnreadPatchNotes={hasUnreadPatchNotes}
          duelInviteBanner={duelInviteBanner}
          challengeToast={challengeToast}
          onDismissChallengeToast={() => setChallengeToast('')}
          onDismissDuelInvite={() => setDuelInviteBanner(null)}
          onAcceptDuelInvite={(invite) => {
            setDuelInviteBanner(null);
            if (invite?.roomCode) {
              startPvpConnection(invite.roomCode, 'guest', invite.mode || 'card_duel');
            }
          }}
          onUpdateActiveSquad={handleUpdateActiveSquad}
          onUpdateLineup5v5={handleUpdateLineup5v5}
          onStartSolo={(preselectedIds) => {
            setSoloDraftedIds(preselectedIds || null);
            setScreen('SOLO_DRAFT');
          }}
          onStartRushBreak={(ids, difficulty = 'normal') => {
            setRushBreakConfig({ ids, difficulty });
            setScreen('RUSH_BREAK');
          }}
          onOpenGuide={() => setShowGuideModal(true)}
          onOpenQuest={() => {
            setQuestFeedback('');
            setShowQuestModal(true);
          }}
          onOpenFriends={() => setShowFriendsModal(true)}
          onOpenPatchNotes={handleOpenPatchNotes}
          onOpenProfile={handleOpenOwnProfile}
          onBuySkin={handleBuySkin}
          onToggleEquipSkin={handleToggleEquipSkin}
          onSelectSkin={handleSelectCharacterSkin}
          onSavePreset={handleSaveTeamPreset}
          onOpenTopUp={(tab = 'prism') => {
            setTopUpFeedback('');
            setTopUpInitialTab(typeof tab === 'string' ? tab : 'prism');
            setShowTopUpModal(true);
          }}
          isProcessingTopUp={isProcessingTopUp}
          isBuyingSkin={isBuyingSkin}
          onExchangeTicket={handleExchangeTicket}
          onSummon={handleBannerSummon}
          onClaimMahoraga={handleClaimMahoraga}
          questFeedback={questFeedback}
          onCreatePvpRoom={(code, mode = 'card_duel') => startPvpConnection(code, 'host', mode)}
          onJoinPvpRoom={(code, mode = 'card_duel') => startPvpConnection(code, 'guest', mode)}
          onCancelPvpRoom={cleanupPvpSession}
          onRefreshStats={async () => {
            const seq = txSeqRef.current;
            const fresh = await fetchPlayerProfile(player.id);
            if (fresh) {
              markAccountAsLoaded(fresh.id);
              isAccountLoadedRef.current = true;
              setIsAccountLoaded(true);
              if (txSeqRef.current === seq) {
                playerRef.current = fresh;
                setPlayer(fresh);
              }
            }
            await refreshFriendData();
          }}
          onLogout={handleLogout}
        />
        <FriendsModal
          isOpen={showFriendsModal}
          currentUsername={player.username}
          currentUser={player}
          friends={friendData.friends}
          incomingRequests={friendData.incomingRequests}
          outgoingRequests={friendData.outgoingRequests}
          unreadMessages={unreadMessages}
          loading={friendData.loading}
          errorMessage={friendData.error}
          onRefresh={refreshFriendData}
          onUnreadChange={refreshUnreadCount}
          onChallengePvp={handleChallengeFriendPvp}
          onViewProfile={handleViewFriendProfile}
          onClose={() => setShowFriendsModal(false)}
        />
        <ProfileModal
          isOpen={profileModalState.isOpen}
          profile={profileModalState.isViewOnly ? profileModalState.targetProfile : player}
          isViewOnly={profileModalState.isViewOnly}
          loading={profileModalState.loading}
          errorMessage={profileModalState.error}
          onSaveCustomization={handleSaveProfileCustomization}
          onClose={() =>
            setProfileModalState((prev) => ({
              ...prev,
              isOpen: false,
              loading: false,
              error: '',
            }))
          }
        />
        <PatchNotesModal
          isOpen={showPatchNotesModal}
          onClose={() => setShowPatchNotesModal(false)}
        />
        <EventQuestModal
          isOpen={showQuestModal}
          eventQuests={player.eventQuests}
          ownedCharacters={player.ownedCharacters}
          feedbackMessage={questFeedback}
          onClaimMahoraga={handleClaimMahoraga}
          onClose={() => setShowQuestModal(false)}
        />
        <TopUpModal
          isOpen={showTopUpModal}
          initialTab={topUpInitialTab}
          astralPrisms={player.astralPrisms}
          astralShards={player.astralShards}
          f2pTickets={player.f2pTickets}
          paidTickets={player.paidTickets}
          isProcessing={isProcessingTopUp}
          feedbackMessage={topUpFeedback}
          onPurchasePackage={handleDummyTopUp}
          onPurchaseShardPackage={handleShardTopUp}
          onExchangeTicket={handleExchangeTicket}
          onClose={() => setShowTopUpModal(false)}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'SUMMON') {
    return (
      <>
        <SummonScreen
          player={player}
          isProcessingTopUp={isProcessingTopUp}
          isBuyingSkin={isBuyingSkin}
          onExchangeTicket={handleExchangeTicket}
          onSummon={handleBannerSummon}
          onOpenTopUp={(tab = 'prism') => {
            setTopUpFeedback('');
            setTopUpInitialTab(typeof tab === 'string' ? tab : 'prism');
            setShowTopUpModal(true);
          }}
          onBackToMenu={() => setScreen('MENU')}
        />
        <TopUpModal
          isOpen={showTopUpModal}
          initialTab={topUpInitialTab}
          astralPrisms={player.astralPrisms}
          astralShards={player.astralShards}
          f2pTickets={player.f2pTickets}
          paidTickets={player.paidTickets}
          isProcessing={isProcessingTopUp}
          feedbackMessage={topUpFeedback}
          onPurchasePackage={handleDummyTopUp}
          onPurchaseShardPackage={handleShardTopUp}
          onExchangeTicket={handleExchangeTicket}
          onClose={() => setShowTopUpModal(false)}
        />
      </>
    );
  }

  if (screen === 'SOLO_DRAFT') {
    return (
      <>
        <SquadDraft
          mode="solo"
          playerName={player.username}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          ownedSkins={player.ownedSkins}
          teamPresets={player.teamPresets}
          initialSelectedIds={soloDraftedIds || activeSquadIds}
          onSelectSkin={handleSelectCharacterSkin}
          onSavePreset={handleSaveTeamPreset}
          onOpenGuide={() => setShowGuideModal(true)}
          onBackToMenu={() => setScreen('MENU')}
          onStartDuel={(ids, difficulty = 'normal') => {
            handleUpdateActiveSquad(ids);
            setSoloDraftedIds(ids);
            setSoloAiDifficulty(difficulty);
            setScreen('SOLO_DUEL');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'SOLO_DUEL' && soloDraftedIds) {
    return (
      <>
        <DuelTable
          mode="solo"
          aiDifficulty={soloAiDifficulty}
          playerCharIds={soloDraftedIds}
          playerProfile={player}
          onOpenGuide={() => setShowGuideModal(true)}
          onMatchRecorded={handleMatchRecorded}
          onBackToDraft={() => setScreen('SOLO_DRAFT')}
          onBackToMenu={() => {
            setSoloDraftedIds(null);
            setScreen('MENU');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'RUSH_BREAK' && rushBreakConfig) {
    return (
      <>
        <PersonaBattle
          playerCharIds={rushBreakConfig.ids}
          ownedCharacterIds={player.ownedCharacters}
          aiDifficulty={rushBreakConfig.difficulty}
          playerProfile={player}
          onOpenGuide={() => setShowGuideModal(true)}
          onMatchRecorded={handleMatchRecorded}
          onBackToMenu={() => {
            setRushBreakConfig(null);
            setScreen('MENU');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'PVP_RUSH_BREAK' && pvpRushMatch) {
    return (
      <>
        <PersonaBattle
          mode="pvp"
          pvpRole={pvpRoom.role}
          roomCode={pvpRoom.roomCode}
          opponentName={pvpRoom.opponentName}
          playerCharIds={pvpRushMatch.localIds}
          opponentCharIds={pvpRushMatch.opponentIds}
          opponentSkins={pvpRushMatch.opponentSkins}
          ownedCharacterIds={player.ownedCharacters}
          aiDifficulty="pvp"
          playerProfile={player}
          opponentReconnecting={pvpRoom.opponentReconnecting}
          opponentLeft={pvpRoom.opponentLeft}
          onSendPvpEvent={(type, payload) => pvpSessionRef.current?.send(type, payload)}
          onRegisterPvpHandler={registerDuelHandler}
          onOpenGuide={() => setShowGuideModal(true)}
          onMatchRecorded={handleMatchRecorded}
          onBackToMenu={async () => {
            await cleanupPvpSession();
            setScreen('MENU');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'PVP_DRAFT') {
    return (
      <>
        <SquadDraft
          mode="pvp"
          roomCode={pvpRoom.roomCode}
          playerName={player.username}
          opponentName={pvpRoom.opponentName}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          ownedSkins={player.ownedSkins}
          teamPresets={player.teamPresets}
          initialSelectedIds={activeSquadIds}
          onSelectSkin={handleSelectCharacterSkin}
          onSavePreset={handleSaveTeamPreset}
          onOpenGuide={() => setShowGuideModal(true)}
          pvpLocalReady={pvpDraft.localReady}
          pvpOpponentReady={pvpDraft.opponentReady}
          pvpOpponentCount={pvpDraft.opponentCount}
          onPvpDraftChange={(ids) => {
            setPvpDraft((prev) => ({ ...prev, localIds: ids }));
            pvpSessionRef.current?.send('DRAFT_PROGRESS', { count: ids.length });
          }}
          onPvpReadyToggle={(ids, nextReady) => {
            if (nextReady) handleUpdateActiveSquad(ids);
            setPvpDraft((prev) => ({
              ...prev,
              localIds: ids,
              localReady: nextReady,
            }));
            pvpSessionRef.current?.send('DRAFT_READY', {
              ids,
              ready: nextReady,
              equippedSkins: player?.equippedSkins || {},
            });
          }}
          onBackToMenu={async () => {
            await cleanupPvpSession();
            setScreen('MENU');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  if (screen === 'PVP_DUEL' && pvpInitialState) {
    return (
      <>
        <DuelTable
          mode="pvp"
          initialDuelState={pvpInitialState}
          pvpRole={pvpRoom.role}
          pvpSession={pvpSessionRef.current}
          pvpOpponentLeft={pvpRoom.opponentLeft}
          playerProfile={player}
          opponentName={pvpRoom.opponentName}
          onOpenGuide={() => setShowGuideModal(true)}
          onRegisterPvpHandler={registerDuelHandler}
          onMatchRecorded={handleMatchRecorded}
          onBackToMenu={async () => {
            await cleanupPvpSession();
            setScreen('MENU');
          }}
        />
        <GuideModal
          isOpen={showGuideModal}
          ownedCharacters={player.ownedCharacters}
          equippedSkins={player.equippedSkins}
          onClose={() => setShowGuideModal(false)}
        />
      </>
    );
  }

  return null;
  };

  return (
    <>
      {renderScreen()}
      <OrientationPrompt />
    </>
  );
}

export default App;
