import { useCallback, useEffect, useRef, useState } from 'react';
import AuthScreen from './components/AuthScreen.jsx';
import MainMenu from './components/MainMenu.jsx';
import SquadDraft from './components/SquadDraft.jsx';
import DuelTable from './components/DuelTable.jsx';
import {
  clearPlayerSession,
  fetchPlayerProfile,
  getStoredPlayerSession,
} from './lib/supabase.js';
import { createPvpDuelState } from './engine/cardDuelEngine.js';
import { createPvpRoomSession } from './engine/pvpSync.js';

function App() {
  const [player, setPlayer] = useState(() => getStoredPlayerSession());
  const [screen, setScreen] = useState(() =>
    getStoredPlayerSession() ? 'MENU' : 'AUTH'
  );

  // Solo state
  const [soloDraftedIds, setSoloDraftedIds] = useState(null);

  // PvP state
  const [pvpRoom, setPvpRoom] = useState({
    active: false,
    connecting: false,
    role: null, // 'host' | 'guest'
    roomCode: '',
    opponentName: 'Lawan',
    opponentLeft: false,
    error: '',
  });
  const [pvpDraft, setPvpDraft] = useState({
    localIds: [],
    localReady: false,
    opponentIds: [],
    opponentReady: false,
    opponentCount: 0,
  });
  const [pvpInitialState, setPvpInitialState] = useState(null);

  const pvpSessionRef = useRef(null);
  const duelHandlerRef = useRef(null);
  const pvpDraftRef = useRef(pvpDraft);
  pvpDraftRef.current = pvpDraft;
  const pvpRoomRef = useRef(pvpRoom);
  pvpRoomRef.current = pvpRoom;
  const playerRef = useRef(player);
  playerRef.current = player;

  // Refresh profil terbaru dari Supabase saat startup bila ada sesi tersimpan
  useEffect(() => {
    if (!player?.id) return;
    fetchPlayerProfile(player.id).then((fresh) => {
      if (fresh) setPlayer(fresh);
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
      opponentName: 'Lawan',
      opponentLeft: false,
      error: '',
    });
    setPvpDraft({
      localIds: [],
      localReady: false,
      opponentIds: [],
      opponentReady: false,
      opponentCount: 0,
    });
    setPvpInitialState(null);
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
      pvpDraft.localIds.length === 4 &&
      pvpDraft.opponentIds.length === 4 &&
      pvpSessionRef.current
    ) {
      const initialState = createPvpDuelState(
        pvpDraft.localIds,
        pvpDraft.opponentIds,
        player?.username || 'Host',
        pvpRoom.opponentName || 'Guest'
      );
      setPvpInitialState(initialState);
      pvpSessionRef.current.send('INITIAL_STATE', { initialState });
      setScreen('PVP_DUEL');
    }
  }, [screen, pvpRoom.role, pvpRoom.opponentName, pvpDraft, player?.username]);

  const startPvpConnection = useCallback(
    async (roomCode, role) => {
      await cleanupPvpSession();

      setPvpRoom({
        active: true,
        connecting: role === 'guest',
        role,
        roomCode,
        opponentName: 'Lawan',
        opponentLeft: false,
        error: '',
      });

      const session = createPvpRoomSession({
        roomCode,
        role,
        player: playerRef.current,
        onStatus: (status, info) => {
          if (status === 'PEER_CONNECTED') {
            setPvpRoom((prev) => ({
              ...prev,
              connecting: false,
              opponentName: info?.username || prev.opponentName,
              opponentLeft: false,
            }));
            if (role === 'host') {
              session.send('JOIN_ACK', { hostPlayer: playerRef.current });
            }
            setScreen((curr) => (curr === 'MENU' ? 'PVP_DRAFT' : curr));
          } else if (status === 'ERROR') {
            setPvpRoom((prev) => ({
              ...prev,
              connecting: false,
              error: 'Gagal terhubung ke channel Supabase Realtime.',
            }));
          }
        },
        onEvent: (msg) => {
          const { type, payload, senderName } = msg;
          if (type === 'JOIN_HELLO' && role === 'host') {
            setPvpRoom((prev) => ({
              ...prev,
              connecting: false,
              opponentName: payload?.player?.username || senderName || 'Guest',
              opponentLeft: false,
            }));
            session.send('JOIN_ACK', { hostPlayer: playerRef.current });
            setScreen('PVP_DRAFT');
          } else if (type === 'JOIN_ACK' && role === 'guest') {
            setPvpRoom((prev) => ({
              ...prev,
              connecting: false,
              opponentName: payload?.hostPlayer?.username || senderName || 'Host',
              opponentLeft: false,
            }));
            setScreen('PVP_DRAFT');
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
            }));
          } else if (type === 'INITIAL_STATE' && role === 'guest') {
            setPvpInitialState(payload.initialState);
            setScreen('PVP_DUEL');
          } else {
            duelHandlerRef.current?.(msg);
          }
        },
        onOpponentLeave: () => {
          setPvpRoom((prev) => ({ ...prev, opponentLeft: true }));
        },
      });

      pvpSessionRef.current = session;
    },
    [cleanupPvpSession]
  );

  const registerDuelHandler = useCallback((fn) => {
    duelHandlerRef.current = fn;
    return () => {
      if (duelHandlerRef.current === fn) {
        duelHandlerRef.current = null;
      }
    };
  }, []);

  const handleLogout = async () => {
    await cleanupPvpSession();
    clearPlayerSession();
    setPlayer(null);
    setSoloDraftedIds(null);
    setScreen('AUTH');
  };

  if (screen === 'AUTH' || !player) {
    return (
      <AuthScreen
        onAuthenticated={(authPlayer) => {
          setPlayer(authPlayer);
          setScreen('MENU');
        }}
      />
    );
  }

  if (screen === 'MENU') {
    return (
      <MainMenu
        player={player}
        pvpRoomState={pvpRoom}
        onStartSolo={() => {
          setSoloDraftedIds(null);
          setScreen('SOLO_DRAFT');
        }}
        onCreatePvpRoom={(code) => startPvpConnection(code, 'host')}
        onJoinPvpRoom={(code) => startPvpConnection(code, 'guest')}
        onCancelPvpRoom={cleanupPvpSession}
        onRefreshStats={async () => {
          const fresh = await fetchPlayerProfile(player.id);
          if (fresh) setPlayer(fresh);
        }}
        onLogout={handleLogout}
      />
    );
  }

  if (screen === 'SOLO_DRAFT') {
    return (
      <SquadDraft
        mode="solo"
        playerName={player.username}
        onBackToMenu={() => setScreen('MENU')}
        onStartDuel={(ids) => {
          setSoloDraftedIds(ids);
          setScreen('SOLO_DUEL');
        }}
      />
    );
  }

  if (screen === 'SOLO_DUEL' && soloDraftedIds) {
    return (
      <DuelTable
        mode="solo"
        playerCharIds={soloDraftedIds}
        playerProfile={player}
        onMatchRecorded={(updated) => setPlayer(updated)}
        onBackToDraft={() => setScreen('SOLO_DRAFT')}
        onBackToMenu={() => {
          setSoloDraftedIds(null);
          setScreen('MENU');
        }}
      />
    );
  }

  if (screen === 'PVP_DRAFT') {
    return (
      <SquadDraft
        mode="pvp"
        roomCode={pvpRoom.roomCode}
        playerName={player.username}
        opponentName={pvpRoom.opponentName}
        pvpLocalReady={pvpDraft.localReady}
        pvpOpponentReady={pvpDraft.opponentReady}
        pvpOpponentCount={pvpDraft.opponentCount}
        onPvpDraftChange={(ids) => {
          setPvpDraft((prev) => ({ ...prev, localIds: ids }));
          pvpSessionRef.current?.send('DRAFT_PROGRESS', { count: ids.length });
        }}
        onPvpReadyToggle={(ids, nextReady) => {
          setPvpDraft((prev) => ({
            ...prev,
            localIds: ids,
            localReady: nextReady,
          }));
          pvpSessionRef.current?.send('DRAFT_READY', {
            ids,
            ready: nextReady,
          });
        }}
        onBackToMenu={async () => {
          await cleanupPvpSession();
          setScreen('MENU');
        }}
      />
    );
  }

  if (screen === 'PVP_DUEL' && pvpInitialState) {
    return (
      <DuelTable
        mode="pvp"
        initialDuelState={pvpInitialState}
        pvpRole={pvpRoom.role}
        pvpSession={pvpSessionRef.current}
        pvpOpponentLeft={pvpRoom.opponentLeft}
        playerProfile={player}
        opponentName={pvpRoom.opponentName}
        onRegisterPvpHandler={registerDuelHandler}
        onMatchRecorded={(updated) => setPlayer(updated)}
        onBackToMenu={async () => {
          await cleanupPvpSession();
          setScreen('MENU');
        }}
      />
    );
  }

  return null;
}

export default App;
