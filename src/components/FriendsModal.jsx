import { useCallback, useEffect, useRef, useState } from 'react';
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
  markMessagesAsRead,
  rejectFriendRequest,
  removeFriend,
  searchPlayersByUsername,
  sendFriendMessage,
  sendFriendRequest,
  subscribeToFriendMessages,
} from '../lib/supabase.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';

const SUB_TABS = [
  { id: 'list', label: 'Friend List' },
  { id: 'requests', label: 'Requests' },
  { id: 'search', label: 'Cari Pemain' },
];

export default function FriendsModal({
  isOpen,
  currentUsername,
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

  const [activeChatFriend, setActiveChatFriend] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState('');
  const chatScrollRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setActiveChatFriend(null);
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

  const loadConversation = useCallback(
    async (friendUsername, silent = false) => {
      if (!currentUsername || !friendUsername) return;
      if (!silent) setChatLoading(true);
      const res = await getFriendConversation(currentUsername, friendUsername);
      if (!silent) setChatLoading(false);
      if (!res.ok) {
        setChatError(res.error || 'Gagal memuat riwayat chat.');
        return;
      }
      setChatError('');
      setChatMessages(res.messages || []);
      await markMessagesAsRead(currentUsername, friendUsername);
      onUnreadChange?.();
    },
    [currentUsername, onUnreadChange]
  );

  useEffect(() => {
    if (!isOpen || !activeChatFriend?.username) return undefined;
    const friendName = activeChatFriend.username;
    loadConversation(friendName, false);

    const unsub = subscribeToFriendMessages(currentUsername, (payload) => {
      const rec = payload?.new || payload?.old || {};
      const sender = String(rec.sender_username || '').toLowerCase();
      const receiver = String(rec.receiver_username || '').toLowerCase();
      const friendLower = friendName.toLowerCase();
      if (sender === friendLower || receiver === friendLower) {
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
  }, [isOpen, activeChatFriend?.username, currentUsername, loadConversation]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, activeChatFriend?.username]);

  if (!isOpen) return null;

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
      currentUsername,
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
    const res = await searchPlayersByUsername(q, currentUsername);
    setSearching(false);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error || 'Pencarian gagal.' });
      setSearchResults([]);
      return;
    }
    setSearchResults(res.players || []);
  };

  const handleSendRequest = async (targetUsername) => {
    const key = `add-${targetUsername}`;
    if (busyKey) return;
    setBusyKey(key);
    setFeedback({ tone: '', text: '' });
    playCardSelect();
    const res = await sendFriendRequest(currentUsername, targetUsername);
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
    const res = await acceptFriendRequest(reqRow.id, currentUsername);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 backdrop-blur-xs sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#182030] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111622] px-4 py-3 sm:px-5">
          {activeChatFriend ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playCardSelect();
                  setActiveChatFriend(null);
                  setChatError('');
                }}
                className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#090C12] p-2 text-slate-300 transition hover:text-white"
                aria-label="Kembali ke Friend List"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#0184FF]/40 bg-[#0184FF]/15 font-display text-xs font-bold text-[#60B0FF]">
                {activeChatFriend.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0184FF]">
                  Direct Chat
                </p>
                <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
                  {activeChatFriend.username}
                </h2>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#0184FF]/40 bg-[#0184FF]/10 text-[#0184FF]">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0184FF]">
                  Jaringan Sosial
                </p>
                <h2 className="font-display text-lg font-bold text-white">
                  Friends & Direct Chat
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#0184FF] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1a92ff]"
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
              className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#090C12] p-2 text-slate-300 transition hover:text-white"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  loading || chatLoading ? 'animate-spin text-[#0184FF]' : ''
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
              className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#090C12] p-2 text-slate-300 transition hover:text-white"
              aria-label="Tutup Panel Friends"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {activeChatFriend ? (
          <div className="flex min-h-0 flex-1 flex-col bg-[#090C12]">
            {chatError && (
              <div className="mx-4 mt-3 shrink-0 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 py-2 font-mono text-xs text-rose-200">
                {chatError}
              </div>
            )}

            <div
              ref={chatScrollRef}
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5"
            >
              {chatLoading && chatMessages.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0184FF]" />
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#111622] px-4 py-8 text-center">
                  <MessageSquare className="mx-auto h-7 w-7 text-slate-600" />
                  <p className="mt-2 font-display text-sm font-bold text-slate-300">
                    Belum ada percakapan dengan {activeChatFriend.username}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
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
                      <div className="mb-0.5 flex items-center gap-1.5 font-mono text-[9.5px] tabular-nums text-slate-500">
                        <span>{isMine ? 'Kamu' : msg.sender_username}</span>
                        {timeStr && <span>· {timeStr}</span>}
                      </div>
                      <div
                        className={`max-w-[82%] break-words rounded-xl border px-3 py-2 text-xs leading-relaxed sm:text-sm ${
                          isMine
                            ? 'border-[#0184FF]/45 bg-[#0184FF]/20 text-sky-50'
                            : 'border-white/[0.08] bg-[#111622] text-slate-200'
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
              className="flex shrink-0 items-center gap-2 border-t border-white/[0.08] bg-[#111622] p-3 sm:px-4"
            >
              <input
                type="text"
                maxLength={400}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Kirim pesan ke ${activeChatFriend.username}...`}
                className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#090C12] px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-[#0184FF] focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={chatSending || !chatInput.trim()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0184FF] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1a92ff] disabled:opacity-45"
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
            <nav className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/[0.08] bg-[#111622] p-2 sm:px-5">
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
                    className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                      active
                        ? 'border-[#0184FF]/60 bg-[#182030] text-white'
                        : 'border-transparent bg-[#090C12]/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'list' && friends.length > 0 && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-slate-200">
                        {friends.length}
                      </span>
                    )}
                    {tab.id === 'requests' && incomingRequests.length > 0 && (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[9.5px] font-black tabular-nums text-white">
                        {incomingRequests.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#090C12] p-4 sm:p-5">
              {(errorMessage || feedback.text) && (
                <div
                  className={`rounded-xl border px-3 py-2 font-mono text-xs ${
                    errorMessage || feedback.tone === 'error'
                      ? 'border-rose-500/40 bg-rose-950/35 text-rose-200'
                      : feedback.tone === 'success'
                        ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                        : 'border-[#0184FF]/40 bg-[#182030] text-sky-200'
                  }`}
                >
                  {errorMessage || feedback.text}
                </div>
              )}

              {subTab === 'list' && (
                <div className="space-y-2.5">
                  {friends.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#111622] px-4 py-8 text-center">
                      <Users className="mx-auto h-8 w-8 text-slate-600" />
                      <p className="mt-2 font-display text-sm font-bold text-slate-200">
                        Belum ada teman aktif
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Buka tab <strong className="text-[#60B0FF]">Cari Pemain</strong> untuk mengirim Add Friend.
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
                          className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#111622] p-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#0184FF]/35 bg-[#090C12] font-display text-xs font-bold text-[#60B0FF]">
                              {friend.username.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-display text-sm font-bold text-white">
                                {friend.username}
                              </p>
                              <p className="font-mono text-[10px] tabular-nums text-slate-400">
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
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#090C12] px-2.5 py-1.5 font-display text-xs font-bold text-slate-200 transition hover:border-[#F59E0B]/50 hover:text-[#F59E0B]"
                            >
                              <User className="h-3.5 w-3.5 text-[#F59E0B]" />
                              <span>Profil</span>
                            </button>
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => handleOpenChatWithFriend(friend)}
                              className="relative inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#090C12] px-2.5 py-1.5 font-display text-xs font-bold text-slate-200 transition hover:border-[#0184FF]/55 hover:text-white"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-[#0184FF]" />
                              <span>Chat</span>
                              {friendUnread > 0 && (
                                <span className="inline-flex min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-black leading-4 tabular-nums text-white">
                                  {friendUnread > 99 ? '99+' : friendUnread}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => {
                                playCardDrop();
                                onChallengePvp?.(friend.username);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0184FF] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1a92ff] active:scale-95"
                            >
                              <Swords className="h-3.5 w-3.5" />
                              Tantang
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `rem-${friend.friendshipId}`}
                              onClick={() => handleRemoveFriend(friend)}
                              title={isConfirming ? 'Klik lagi untuk konfirmasi hapus' : 'Hapus Teman'}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                                isConfirming
                                  ? 'border-rose-400 bg-rose-600 text-white'
                                  : 'border-white/[0.08] bg-[#090C12] text-slate-400 hover:border-rose-500/40 hover:text-rose-300'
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
                    <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#F59E0B] tabular-nums">
                      Permintaan Masuk ({incomingRequests.length})
                    </h3>
                    {incomingRequests.length === 0 ? (
                      <p className="rounded-xl border border-white/[0.08] bg-[#111622] px-3 py-3 font-mono text-xs text-slate-500">
                        Tidak ada permintaan pertemanan masuk.
                      </p>
                    ) : (
                      incomingRequests.map((reqRow) => (
                        <div
                          key={reqRow.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#111622] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-white">
                              {reqRow.requester_username}
                            </p>
                            <p className="font-mono text-[10px] text-[#F59E0B]">
                              Ingin menambahkanmu sebagai teman
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(busyKey)}
                              onClick={() => handleAccept(reqRow)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold uppercase text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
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
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/35 px-2.5 py-1.5 font-mono text-xs font-bold text-rose-200 hover:bg-rose-900/50 disabled:opacity-50"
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
                    <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                      Permintaan Keluar ({outgoingRequests.length})
                    </h3>
                    {outgoingRequests.length === 0 ? (
                      <p className="rounded-xl border border-white/[0.08] bg-[#111622] px-3 py-3 font-mono text-xs text-slate-500">
                        Tidak ada permintaan keluar yang menunggu.
                      </p>
                    ) : (
                      outgoingRequests.map((reqRow) => (
                        <div
                          key={reqRow.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#111622] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-white">
                              {reqRow.addressee_username}
                            </p>
                            <p className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                              <Clock className="h-3 w-3 text-[#F59E0B]" />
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
                            className="cursor-pointer rounded-lg border border-white/[0.08] bg-[#090C12] px-3 py-1.5 font-mono text-[11px] font-bold text-slate-300 hover:border-rose-500/40 hover:text-rose-200 disabled:opacity-50"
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
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari username operatif..."
                        className="w-full rounded-xl border border-white/[0.08] bg-[#111622] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-600 focus:border-[#0184FF] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searching || !searchQuery.trim()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0184FF] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1a92ff] disabled:opacity-50"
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
                    <p className="rounded-xl border border-white/[0.08] bg-[#111622] px-3 py-4 text-center font-mono text-xs text-slate-400">
                      Tidak ditemukan pemain dengan username "{searchQuery.trim()}".
                    </p>
                  )}

                  <div className="space-y-2">
                    {searchResults.map((p) => {
                      const lower = p.username.toLowerCase();
                      const isFriend = friendNameSet.has(lower);
                      const isOutgoingPending = Boolean(outgoingMap[lower]);
                      const incomingReq = incomingMap[lower];
                      const isBusy = busyKey === `add-${p.username}`;

                      return (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#111622] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-white">
                              {p.username}
                            </p>
                            <p className="font-mono text-[10px] tabular-nums text-slate-400">
                              {Number(p.wins || 0)}W / {Number(p.losses || 0)}L
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onMouseEnter={playMenuHover}
                              onClick={() => {
                                playCardSelect();
                                onViewProfile?.(p.username);
                              }}
                              title="Lihat Profil & Pajangan Pemain"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#090C12] px-2.5 py-1.5 font-display text-xs font-bold text-slate-200 transition hover:border-[#F59E0B]/50 hover:text-[#F59E0B]"
                            >
                              <User className="h-3.5 w-3.5 text-[#F59E0B]" />
                              <span>Profil</span>
                            </button>

                            {isFriend ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Berteman
                              </span>
                            ) : isOutgoingPending ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1.5 font-mono text-[11px] font-bold text-[#F59E0B]">
                                <Clock className="h-3.5 w-3.5" />
                                Pending
                              </span>
                            ) : incomingReq ? (
                              <button
                                type="button"
                                disabled={Boolean(busyKey)}
                                onClick={() => handleAccept(incomingReq)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Terima
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy || Boolean(busyKey)}
                                onClick={() => handleSendRequest(p.username)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0184FF] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1a92ff] disabled:opacity-50"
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
    </div>
  );
}
