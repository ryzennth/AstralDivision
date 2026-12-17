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
  const handlersRef = {
    current: { onStatus, onEvent, onOpponentLeave },
  };

  const setHandlers = (nextHandlers = {}) => {
    handlersRef.current = {
      ...handlersRef.current,
      ...nextHandlers,
    };
  };

  const send = async (type, payload = {}) => {
    if (destroyed) return;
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
  };

  channel
    .on('broadcast', { event: 'pvp_event' }, ({ payload: msg }) => {
      if (destroyed || !msg) return;
      handlersRef.current.onEvent?.(msg);
    })
    .on('presence', { event: 'sync' }, () => {
      if (destroyed) return;
      const state = channel.presenceState();
      const presences = Object.values(state).flat();
      const opponent = presences.find((p) => p.role !== role);
      if (opponent && !peerDetected) {
        peerDetected = true;
        handlersRef.current.onStatus?.('PEER_CONNECTED', opponent);
      }
    })
    .on('presence', { event: 'join' }, ({ newPresences }) => {
      if (destroyed) return;
      const opponent = newPresences.find((p) => p.role !== role);
      if (opponent && !peerDetected) {
        peerDetected = true;
        handlersRef.current.onStatus?.('PEER_CONNECTED', opponent);
      }
    })
    .on('presence', { event: 'leave' }, ({ leftPresences }) => {
      if (destroyed) return;
      const opponentLeft = leftPresences.some((p) => p.role !== role);
      if (opponentLeft && peerDetected) {
        peerDetected = false;
        handlersRef.current.onOpponentLeave?.();
      }
    })
    .subscribe(async (status) => {
      if (destroyed) return;
      if (status === 'SUBSCRIBED') {
        await channel.track({
          id: player.id,
          username: player.username,
          role,
          joinedAt: Date.now(),
        });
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
