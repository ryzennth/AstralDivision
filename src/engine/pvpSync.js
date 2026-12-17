import { supabase } from '../lib/supabase.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Buat kode room unik 5 karakter dengan prefix ASTRAL- (misal: ASTRAL-7X9M4).
 */
export function generateRoomCode() {
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    const idx = Math.floor(Math.random() * ROOM_CODE_CHARS.length);
    suffix += ROOM_CODE_CHARS[idx];
  }
  return `ASTRAL-${suffix}`;
}

export function normalizeRoomCode(input) {
  const clean = (input || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!clean) return '';
  return clean.startsWith('ASTRAL-') ? clean : `ASTRAL-${clean}`;
}

/**
 * Buat sesi sinkronisasi Supabase Realtime Broadcast untuk room PvP.
 */
export function createPvpRoomSession({
  roomCode,
  role, // 'host' | 'guest'
  player,
  pvpMode = 'card_duel',
  lineup5v5Ids = [],
  onStatus,
  onEvent,
  onOpponentLeave,
}) {
  const channelName = `room:${roomCode}`;
  const channel = supabase.channel(channelName, {
    config: {
      broadcast: { self: false },
      presence: { key: `${role}-${player.id}` },
    },
  });

  let destroyed = false;
  let peerDetected = false;
  let leaveGraceTimer = null;
  let keepaliveTimer = null;
  const LEAVE_GRACE_MS = 12000;
  const KEEPALIVE_MS = 10000;

  const handlersRef = {
    current: { onStatus, onEvent, onOpponentLeave },
  };

  const clearLeaveGraceTimer = () => {
    if (leaveGraceTimer) {
      clearTimeout(leaveGraceTimer);
      leaveGraceTimer = null;
    }
  };

  const markPeerAlive = (opponentInfo = null) => {
    const wasGraceActive = Boolean(leaveGraceTimer);
    clearLeaveGraceTimer();
    if (!peerDetected) {
      peerDetected = true;
      handlersRef.current.onStatus?.('PEER_CONNECTED', opponentInfo);
    } else if (wasGraceActive) {
      handlersRef.current.onStatus?.('PEER_RECONNECTED', opponentInfo);
    }
  };

  const setHandlers = (nextHandlers = {}) => {
    handlersRef.current = {
      ...handlersRef.current,
      ...nextHandlers,
    };
  };

  const send = async (type, payload = {}) => {
    if (destroyed) return;
    try {
      await channel.send({
        type: 'broadcast',
        event: 'pvp_event',
        payload: {
          type,
          payload,
          senderRole: role,
          senderId: player.id,
          senderName: player.username,
          sentAt: Date.now(),
        },
      });
    } catch (err) {
      console.warn('[PvP] Gagal mengirim event:', type, err);
    }
  };

  channel
    .on('broadcast', { event: 'pvp_event' }, ({ payload: msg }) => {
      if (destroyed || !msg) return;
      if (msg.type === 'PEER_EXITED') {
        clearLeaveGraceTimer();
        peerDetected = false;
        handlersRef.current.onOpponentLeave?.();
        return;
      }
      if (msg.type === 'PEER_KEEPALIVE') {
        markPeerAlive({ username: msg.senderName, role: msg.senderRole });
        return;
      }
      markPeerAlive({ username: msg.senderName, role: msg.senderRole });
      handlersRef.current.onEvent?.(msg);
    })
    .on('presence', { event: 'sync' }, () => {
      if (destroyed) return;
      const state = channel.presenceState();
      const presences = Object.values(state).flat();
      const opponent = presences.find((p) => p.role !== role);
      if (opponent) {
        markPeerAlive(opponent);
      }
    })
    .on('presence', { event: 'join' }, ({ newPresences }) => {
      if (destroyed) return;
      const opponent = newPresences.find((p) => p.role !== role);
      if (opponent) {
        markPeerAlive(opponent);
      }
    })
    .on('presence', { event: 'leave' }, ({ leftPresences }) => {
      if (destroyed) return;
      const opponentLeft = leftPresences.some((p) => p.role !== role);
      if (opponentLeft && peerDetected) {
        // Beri masa tenggang 12 detik agar reconnect / jitter singkat di mobile tidak memutus duel
        if (!leaveGraceTimer) {
          handlersRef.current.onStatus?.('PEER_RECONNECTING');
          leaveGraceTimer = setTimeout(() => {
            leaveGraceTimer = null;
            if (destroyed) return;
            const state = channel.presenceState();
            const stillPresent = Object.values(state)
              .flat()
              .some((p) => p.role !== role);
            if (stillPresent) {
              markPeerAlive();
              return;
            }
            peerDetected = false;
            handlersRef.current.onOpponentLeave?.();
          }, LEAVE_GRACE_MS);
        }
      }
    })
    .subscribe(async (status) => {
      if (destroyed) return;
      if (status === 'SUBSCRIBED') {
        try {
          await channel.track({
            id: player.id,
            username: player.username,
            role,
            joinedAt: Date.now(),
          });
        } catch (err) {
          console.warn('[PvP] channel.track warning:', err);
        }
        if (!keepaliveTimer) {
          keepaliveTimer = setInterval(() => {
            if (!destroyed) {
              send('PEER_KEEPALIVE', {});
            }
          }, KEEPALIVE_MS);
        }
        handlersRef.current.onStatus?.('SUBSCRIBED');
        if (role === 'guest') {
          await send('JOIN_HELLO', { player, pvpMode, lineup5v5Ids });
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        handlersRef.current.onStatus?.('ERROR', status);
      }
    });

  const destroy = async () => {
    if (destroyed) return;
    clearLeaveGraceTimer();
    if (keepaliveTimer) {
      clearInterval(keepaliveTimer);
      keepaliveTimer = null;
    }
    try {
      await channel.send({
        type: 'broadcast',
        event: 'pvp_event',
        payload: {
          type: 'PEER_EXITED',
          payload: {},
          senderRole: role,
          senderId: player.id,
          senderName: player.username,
          sentAt: Date.now(),
        },
      });
    } catch {
      // ignore broadcast exit errors
    }
    destroyed = true;
    try {
      await channel.untrack();
    } catch {
      // ignore untrack errors during teardown
    }
    supabase.removeChannel(channel);
  };

  return {
    roomCode,
    role,
    send,
    setHandlers,
    destroy,
  };
}
