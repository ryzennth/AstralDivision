import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Swords,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  acceptFriendRequest,
  getFriendConversation,
  getStoredPlayerSession,
  markMessagesAsRead,
  rejectFriendRequest,
  removeFriend,
  searchPlayersByUsername,
  sendFriendMessage,
  sendFriendRequest,
  subscribeToFriendMessages,
} from '../lib/supabase.js';
import { playSfx } from '../lib/sfx.js';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';

const SUB_TABS = [
  { id: 'list', label: 'Friend List' },
  { id: 'requests', label: 'Requests' },
  { id: 'search', label: 'Cari Pemain' },
];

export default function FriendsModal({
  isOpen,
  currentUsername,
  currentUser = null,
  friends = [],
  incomingRequests = [],
  outgoingRequests = [],
  unreadMessages = { totalUnread: 0, unreadBySender: {} },
  loading = false,
  errorMessage = '',
  onRefresh,
  onUnreadChange,
  onChallengePvp,
  onViewProfile,
  onClose,
}) {
  const [subTab, setSubTab] = useState('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [feedback, setFeedback] = useState({ tone: '', text: '' });
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [challengeTargetFriend, setChallengeTargetFriend] = useState(null);

  const [activeChatFriend, setActiveChatFriend] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState('');
  const chatScrollRef = useRef(null);
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      setActiveChatFriend(null);
      setChallengeTargetFriend(null);
      setChatMessages([]);
      setChatInput('');
      setChatError('');
      return undefined;
    }
    onRefresh?.();
    const timer = setInterval(() => {
      onRefresh?.();
    }, 10000);
    return () => clearInterval(timer);
  }, [isOpen, onRefresh]);

  const resolvedCurrentUsername = String(
    currentUsername ||
      currentUser?.username ||
      currentUser?.name ||
      currentUser?.display_name ||
      getStoredPlayerSession()?.username ||
      ''
  ).trim();

  const loadConversation = useCallback(
    async (friendUsername, silent = false) => {
      if (!resolvedCurrentUsername || !friendUsername) return;
      if (!silent) setChatLoading(true);
      const res = await getFriendConversation(resolvedCurrentUsername, friendUsername);
      if (!silent) setChatLoading(false);
      if (!res.ok) {
        setChatError(res.error || 'Gagal memuat riwayat chat.');
        return;
      }
      setChatError('');
      setChatMessages(res.messages || []);
      await markMessagesAsRead(resolvedCurrentUsername, friendUsername);
      onUnreadChange?.();
    },
    [resolvedCurrentUsername, onUnreadChange]
  );

  useEffect(() => {
    if (!isOpen || !activeChatFriend?.username || !resolvedCurrentUsername) return undefined;
    const friendName = activeChatFriend.username;
    loadConversation(friendName, false);

    const unsub = subscribeToFriendMessages(resolvedCurrentUsername, (payload) => {
      const rec = payload?.new || payload?.old || {};
      const sender = String(rec.sender_username || '').toLowerCase();
      const receiver = String(rec.receiver_username || '').toLowerCase();
      const friendLower = friendName.toLowerCase();
      if (sender === friendLower || receiver === friendLower) {
        if (sender === friendLower) {
          playSfx('chat_notif');
        }
        loadConversation(friendName, true);
      }
    });

    const pollId = setInterval(() => {
      loadConversation(friendName, true);
    }, 6000);

    return () => {
      unsub();
      clearInterval(pollId);
    };
  }, [isOpen, activeChatFriend?.username, resolvedCurrentUsername, loadConversation]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, activeChatFriend?.username]);

  if (!isOpen || typeof document === 'undefined') return null;

  const unreadBySender = unreadMessages?.unreadBySender || {};

  const handleOpenChatWithFriend = (friend) => {
    playCardSelect();
    setChatError('');
    setChatInput('');
    setActiveChatFriend(friend);
  };

  const handleSendDirectMessage = async (e) => {
    e?.preventDefault?.();
    if (!activeChatFriend?.username || chatSending) return;
    const clean = chatInput.trim();
    if (!clean) return;

    setChatSending(true);
    setChatError('');
    playCardSelect();
    const res = await sendFriendMessage(
      resolvedCurrentUsername,
      activeChatFriend.username,
      clean
    );
    setChatSending(false);
    if (!res.ok) {
      setChatError(res.error || 'Gagal mengirim pesan.');
      return;
    }
    setChatInput('');
    if (res.message) {
      setChatMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
    }
  };

  const friendNameSet = new Set(friends.map((f) => f.username.toLowerCase()));
  const outgoingMap = Object.fromEntries(
    outgoingRequests.map((r) => [r.addressee_username.toLowerCase(), r])
  );
  const incomingMap = Object.fromEntries(
    incomingRequests.map((r) => [r.requester_username.toLowerCase(), r])
  );

  const handleSearch = async (e) => {
    e?.preventDefault?.();
    const q = searchQuery.trim();
    if (!q || searching) return;
    setSearching(true);
    setHasSearched(true);
    setFeedback({ tone: '', text: '' });
    const res = await searchPlayersByUsername(q, resolvedCurrentUsername);
    setSearching(false);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Pencarian gagal.' });
      setSearchResults([]);
      return;
    }
    setSearchResults(res.players || []);
  };

  const handleSendRequest = async (targetPlayerOrName) => {
    const targetUsername =
      typeof targetPlayerOrName === 'string'
        ? targetPlayerOrName.trim()
        : String(
            targetPlayerOrName?.username ||
              targetPlayerOrName?.name ||
              targetPlayerOrName?.display_name ||
              ''
          ).trim();
    const senderUsername = resolvedCurrentUsername;
    if (!senderUsername || !targetUsername) {
      console.warn('[Friends] Add Friend dibatalkan — username kosong:', {
        senderUsername,
        targetUsername,
        targetPlayerOrName,
      });
      setFeedback({
        tone: 'error',
        text: !senderUsername
          ? 'Username pengirim (akunmu) kosong / belum siap.'
          : 'Username pemain tujuan tidak valid.',
      });
      return;
    }
    const key = `add-${targetUsername}`;
    if (busyKey) return;
    setBusyKey(key);
    setFeedback({ tone: '', text: '' });
    playCardSelect();
    const res = await sendFriendRequest(senderUsername, targetUsername);
    setBusyKey('');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Gagal mengirim permintaan.' });
      return;
    }
    playCardDrop();
    setFeedback({
      tone: 'success',
      text: `Permintaan pertemanan terkirim ke ${targetUsername}.`,
    });
    await onRefresh?.();
  };

  const handleAccept = async (reqRow) => {
    if (busyKey) return;
    setBusyKey(`acc-${reqRow.id}`);
    setFeedback({ tone: '', text: '' });
    playCardDrop();
    const res = await acceptFriendRequest(reqRow.id, resolvedCurrentUsername);
    setBusyKey('');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Gagal menerima permintaan.' });
      return;
    }
    setFeedback({
      tone: 'success',
      text: `${reqRow.requester_username} sekarang ada di Friend List!`,
    });
    await onRefresh?.();
  };

  const handleReject = async (reqRow, label) => {
    if (busyKey) return;
    setBusyKey(`rej-${reqRow.id}`);
    setFeedback({ tone: '', text: '' });
    playCardSelect();
    const res = await rejectFriendRequest(reqRow.id);
    setBusyKey('');
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Gagal memproses permintaan.' });
      return;
    }
    setFeedback({ tone: 'info', text: label });
    await onRefresh?.();
  };

  const handleRemoveFriend = async (friend) => {
    if (busyKey) return;
    if (confirmRemoveId !== friend.friendshipId) {
      playCardSelect();
      setConfirmRemoveId(friend.friendshipId);
      return;
    }
    setBusyKey(`rem-${friend.friendshipId}`);
    setFeedback({ tone: '', text: '' });
    playCardSelect();
    const res = await removeFriend(friend.friendshipId);
    setBusyKey('');
    setConfirmRemoveId(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Gagal menghapus teman.' });
      return;
    }
    setFeedback({
      tone: 'info',
      text: `${friend.username} dihapus dari Friend List.`,
    });
    await onRefresh?.();
  };

  return createPortal(
    <div
      className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-5">
          {activeChatFriend ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setActiveChatFriend(null);
                  setChatError('');
                }}
                className="cursor-pointer rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
                aria-label="Kembali ke Friend List"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-[var(--accent-astral)]/45 bg-[var(--bg-elevated)] font-display text-xs font-bold text-[var(--accent-astral)]">
                {activeChatFriend.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[var(--accent-astral)]">
                  Direct Chat
                </p>
                <h2 className="truncate font-display text-[18px] font-bold text-[var(--text-primary)]">
                  {activeChatFriend.username}
                </h2>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--bg-elevated)] text-[var(--accent-astral)]">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Social & Direct Messages
                </p>
                <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
                  Friends & Chat
                </h2>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {activeChatFriend && (
              <button
                type="button"
                onMouseEnter={playMenuHover}
                onClick={() => {
                  playCardDrop();
                  onChallengePvp?.(activeChatFriend.username);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--cta-bg)] px-3 py-1.5 font-display text-[12px] font-bold text-[var(--cta-text)] hover:opacity-90 active:scale-[0.97]"
              >
                <Swords className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tantang PvP</span>
              </button>
            )}
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                if (activeChatFriend) {
                  loadConversation(activeChatFriend.username, false);
                } else {
                  onRefresh?.();
                }
              }}
              title="Refresh"
              className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  loading || chatLoading ? 'animate-spin text-[var(--accent-astral)]' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onClose();
              }}
              className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
              aria-label="Tutup Panel Friends"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {activeChatFriend ? (
          <div className="flex min-h-0 flex-1 flex-col bg-[var(--bg-canvas)]">
            {chatError && (
              <div className="mx-4 mt-3 shrink-0 rounded-[4px] bg-[var(--accent-coral)]/12 px-3 py-2 text-[13px] text-[var(--accent-coral)]">
                {chatError}
              </div>
            )}

            <div
              ref={chatScrollRef}
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5"
            >
              {chatLoading && chatMessages.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-[var(--text-secondary)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-astral)]" />
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-center">
                  <MessageSquare className="mx-auto h-7 w-7 text-[var(--text-secondary)]/60" />
                  <p className="mt-2 font-display text-[15px] font-bold text-[var(--text-primary)]">
                    Belum ada percakapan dengan {activeChatFriend.username}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                    Mulai obrolan atau ajak duel PvP sekarang!
                  </p>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isMine =
                    msg.sender_username?.toLowerCase() ===
                    currentUsername?.toLowerCase();
                  const timeStr = msg.created_at
                    ? new Date(msg.created_at).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="mb-0.5 flex items-center gap-1.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
                        <span>{isMine ? 'Kamu' : msg.sender_username}</span>
                        {timeStr && <span>· {timeStr}</span>}
                      </div>
                      <div
                        className={`max-w-[82%] break-words rounded-[4px] px-3.5 py-2 text-[13px] leading-relaxed sm:text-[14px] ${
                          isMine
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendDirectMessage}
              className="flex shrink-0 items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:px-4"
            >
              <input
                type="text"
                maxLength={400}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Kirim pesan ke ${activeChatFriend.username}...`}
                className="min-w-0 flex-1 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/55 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)] sm:text-[14px]"
              />
              <button
                type="submit"
                disabled={chatSending || !chatInput.trim()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--cta-bg)] px-3.5 py-2 font-display text-[13px] font-bold text-[var(--cta-text)] transition hover:opacity-90 disabled:opacity-45 active:scale-[0.97]"
              >
                {chatSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Kirim</span>
              </button>
            </form>
          </div>
        ) : (
          <>
            <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 sm:px-5">
              {SUB_TABS.map((tab) => {
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => {
                      playCardSelect();
                      setSubTab(tab.id);
                      setConfirmRemoveId(null);
                      setFeedback({ tone: '', text: '' });
                    }}
                    className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2 py-2 font-display text-[13px] font-semibold transition active:scale-[0.97] ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'list' && friends.length > 0 && (
                      <span className="rounded-[3px] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--text-primary)]">
                        {friends.length}
                      </span>
                    )}
                    {tab.id === 'requests' && incomingRequests.length > 0 && (
                      <span className="rounded-[3px] bg-[var(--accent-coral)] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
                        {incomingRequests.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-5">
              {(errorMessage || feedback.text) && (
                <div
                  className={`rounded-[4px] px-3 py-2 text-[13px] ${
                    errorMessage || feedback.tone === 'error'
                      ? 'bg-[var(--accent-coral)]/12 text-[var(--accent-coral)]'
                      : feedback.tone === 'success'
                        ? 'bg-[var(--accent-sage)]/12 text-[var(--accent-sage)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  {errorMessage || feedback.text}
                </div>
              )}

              {subTab === 'list' && (
                <div className="space-y-2.5">
                  {friends.length === 0 ? (
                    <div className="rounded-[4px] bg-[var(--bg-surface)] px-4 py-8 text-center">
                      <Users className="mx-auto h-8 w-8 text-[var(--text-secondary)]/55" />
                      <p className="mt-2 font-display text-[15px] font-bold text-[var(--text-primary)]">
                        Belum ada teman aktif
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                        Buka tab <strong className="text-[var(--accent-astral)]">Cari Pemain</strong> untuk mengirim Add Friend.
                      </p>
                    </div>
                  ) : (
                    friends.map((friend) => {
                      const total = friend.wins + friend.losses;
                      const wr = total > 0 ? Math.round((friend.wins / total) * 100) : 0;
                      const isConfirming = confirmRemoveId === friend.friendshipId;
                      const friendUnread = unreadBySender[friend.username.toLowerCase()] || 0;
                      return (
                        <div
                          key={friend.friendshipId}
                          className="flex flex-wrap items-center justify-between gap-2.5 rounded-[4px] bg-[var(--bg-surface)] p-3.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--bg-canvas)] font-display text-[13px] font-bold text-[var(--accent-astral)]">
                              {friend.username.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-display text-[15px] font-bold text-[var(--text-primary)]">
                                {friend.username}
                              </p>
                              <p className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                                {friend.wins}W / {friend.losses}L · WR {wr}%
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => {
                                playCardSelect();
                                onViewProfile?.(friend.username);
                              }}
                              title="Lihat Profil & Pajangan Teman"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-display text-[13px] font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent-gold)] active:scale-[0.97]"
                            >
                              <User className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                              <span>Profil</span>
                            </button>
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => handleOpenChatWithFriend(friend)}
                              className="relative inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-display text-[13px] font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent-astral)] active:scale-[0.97]"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-astral)]" />
                              <span>Chat</span>
                              {friendUnread > 0 && (
                                <span className="inline-flex min-w-[16px] items-center justify-center rounded-[3px] bg-[var(--accent-coral)] px-1 text-[10px] font-bold leading-4 tabular-nums text-white">
                                  {friendUnread > 99 ? '99+' : friendUnread}
                                </span>
                              )}
                            </button>
                            {challengeTargetFriend === friend.username ? (
                              <div className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                                <button
                                  type="button"
                                  onMouseEnter={playMenuHover}
                                  onClick={() => {
                                    playCardDrop();
                                    setChallengeTargetFriend(null);
                                    onChallengePvp?.(friend.username, 'card_duel');
                                  }}
                                  className="cursor-pointer rounded-[2px] bg-[var(--cta-bg)] px-2 py-1 font-display text-[11px] font-bold text-[var(--cta-text)] transition hover:opacity-90"
                                >
                                  Card Duel (4v4)
                                </button>
                                <button
                                  type="button"
                                  onMouseEnter={playMenuHover}
                                  onClick={() => {
                                    playCardDrop();
                                    setChallengeTargetFriend(null);
                                    onChallengePvp?.(friend.username, 'rush_break');
                                  }}
                                  className="cursor-pointer rounded-[2px] bg-[#0184FF] px-2 py-1 font-display text-[11px] font-bold text-white transition hover:brightness-110"
                                >
                                  Rush Break (5v5)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setChallengeTargetFriend(null)}
                                  className="cursor-pointer px-1.5 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onMouseEnter={playMenuHover}
                                onClick={() => {
                                  playCardSelect();
                                  setChallengeTargetFriend(friend.username);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--cta-bg)] px-3 py-1.5 font-display text-[13px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
                              >
                                <Swords className="h-3.5 w-3.5" />
                                Tantang
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyKey === `rem-${friend.friendshipId}`}
                              onClick={() => handleRemoveFriend(friend)}
                              title={isConfirming ? 'Klik lagi untuk konfirmasi hapus' : 'Hapus Teman'}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-[4px] px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-[0.97] ${
                                isConfirming
                                  ? 'bg-[var(--accent-coral)] text-white'
                                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--accent-coral)]'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {isConfirming && <span>Konfirmasi</span>}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {subTab === 'requests' && (
                <div className="space-y-4">
                  <section className="space-y-2">
                    <h3 className="text-[13px] font-semibold text-[var(--accent-gold)] tabular-nums">
                      Permintaan Masuk ({incomingRequests.length})
                    </h3>
                    {incomingRequests.length === 0 ? (
                      <p className="rounded-[4px] bg-[var(--bg-surface)] px-3.5 py-3 text-[13px] text-[var(--text-secondary)]">
                        Tidak ada permintaan pertemanan masuk.
                      </p>
                    ) : (
                      incomingRequests.map((reqRow) => (
                        <div
                          key={reqRow.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] p-3.5 ring-1 ring-[var(--accent-gold)]/40"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-[15px] font-bold text-[var(--text-primary)]">
                              {reqRow.requester_username}
                            </p>
                            <p className="text-[12px] text-[var(--accent-gold)]">
                              Ingin menambahkanmu sebagai teman
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(busyKey)}
                              onClick={() => handleAccept(reqRow)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[#6BA384] px-3 py-1.5 font-display text-[13px] font-bold text-[#111317] hover:opacity-90 disabled:opacity-50 active:scale-[0.97]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Terima
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(busyKey)}
                              onClick={() =>
                                handleReject(
                                  reqRow,
                                  `Permintaan dari ${reqRow.requester_username} ditolak.`
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--accent-coral)] hover:bg-[var(--bg-elevated)] disabled:opacity-50 active:scale-[0.97]"
                            >
                              <X className="h-3.5 w-3.5" />
                              Tolak
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-[13px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      Permintaan Keluar ({outgoingRequests.length})
                    </h3>
                    {outgoingRequests.length === 0 ? (
                      <p className="rounded-[4px] bg-[var(--bg-surface)] px-3.5 py-3 text-[13px] text-[var(--text-secondary)]">
                        Tidak ada permintaan keluar yang menunggu.
                      </p>
                    ) : (
                      outgoingRequests.map((reqRow) => (
                        <div
                          key={reqRow.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-[15px] font-bold text-[var(--text-primary)]">
                              {reqRow.addressee_username}
                            </p>
                            <p className="inline-flex items-center gap-1 text-[12px] text-[var(--text-secondary)]">
                              <Clock className="h-3 w-3 text-[var(--accent-gold)]" />
                              Menunggu konfirmasi
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(busyKey)}
                            onClick={() =>
                              handleReject(
                                reqRow,
                                `Permintaan ke ${reqRow.addressee_username} dibatalkan.`
                              )
                            }
                            className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-coral)] disabled:opacity-50 active:scale-[0.97]"
                          >
                            Batalkan
                          </button>
                        </div>
                      ))
                    )}
                  </section>
                </div>
              )}

              {subTab === 'search' && (
                <div className="space-y-3">
                  <form onSubmit={handleSearch} className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari username pemain..."
                        className="w-full rounded-[4px] bg-[var(--bg-surface)] py-2.5 pl-9 pr-3 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/55 focus:outline-none focus:ring-1 focus:ring-[var(--accent-astral)]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searching || !searchQuery.trim()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--cta-bg)] px-4 py-2 font-display text-[13px] font-bold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 active:scale-[0.97]"
                    >
                      {searching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Cari
                    </button>
                  </form>

                  {hasSearched && !searching && searchResults.length === 0 && (
                    <p className="rounded-[4px] bg-[var(--bg-surface)] px-3 py-4 text-center text-[13px] text-[var(--text-secondary)]">
                      Tidak ditemukan pemain dengan username "{searchQuery.trim()}".
                    </p>
                  )}

                  <div className="space-y-2">
                    {searchResults.map((p) => {
                      const targetUsername = String(
                        p?.username || p?.name || p?.display_name || ''
                      ).trim();
                      const lower = targetUsername.toLowerCase();
                      const isFriend = lower ? friendNameSet.has(lower) : false;
                      const isOutgoingPending = lower ? Boolean(outgoingMap[lower]) : false;
                      const incomingReq = lower ? incomingMap[lower] : null;
                      const isBusy = busyKey === `add-${targetUsername}`;

                      return (
                        <div
                          key={p.id || p.user_id || targetUsername}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-[15px] font-bold text-[var(--text-primary)]">
                              {targetUsername || '(Tanpa Username)'}
                            </p>
                            <p className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                              {Number(p.wins || 0)}W / {Number(p.losses || 0)}L
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => {
                                playCardSelect();
                                if (targetUsername) onViewProfile?.(targetUsername);
                              }}
                              title="Lihat Profil & Pajangan Pemain"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-display text-[13px] font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent-gold)] active:scale-[0.97]"
                            >
                              <User className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                              <span>Profil</span>
                            </button>

                            {isFriend ? (
                              <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--accent-sage)]/15 px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-sage)]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Berteman
                              </span>
                            ) : isOutgoingPending ? (
                              <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--accent-gold)]/12 px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-gold)]">
                                <Clock className="h-3.5 w-3.5" />
                                Pending
                              </span>
                            ) : incomingReq ? (
                              <button
                                type="button"
                                disabled={Boolean(busyKey)}
                                onClick={() => handleAccept(incomingReq)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[#6BA384] px-3 py-1.5 font-display text-[13px] font-bold text-[#111317] hover:opacity-90 active:scale-[0.97]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Terima
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!targetUsername || isBusy || Boolean(busyKey)}
                                onClick={() => handleSendRequest(p)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[var(--cta-bg)] px-3 py-1.5 font-display text-[13px] font-bold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 active:scale-[0.97]"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <UserPlus className="h-3.5 w-3.5" />
                                )}
                                Add Friend
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
