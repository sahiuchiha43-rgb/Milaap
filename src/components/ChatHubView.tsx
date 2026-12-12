import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Video,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CallMode, DirectMessage, HostProfile, PublicUser } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface ChatHubViewProps {
  user: PublicUser | null;
  hosts: HostProfile[];
  messages: DirectMessage[];
  selectedPeerId: string | null;
  onSelectPeer: (peerId: string | null) => void;
  onSendMessage: (peerUserId: string, text: string) => Promise<void>;
  onCallHost: (host: HostProfile, mode: CallMode) => void;
  onOpenAuth: () => void;
}

const ICEBREAKERS = [
  'Hey! Free for a quick chat?',
  'Would love to do a voice call soon!',
  'How is your evening going?',
];

export const ChatHubView: React.FC<ChatHubViewProps> = ({
  user,
  hosts,
  messages,
  selectedPeerId,
  onSelectPeer,
  onSendMessage,
  onCallHost,
  onOpenAuth,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const threads = useMemo(() => {
    if (!user) return [];
    const map = new Map<
      string,
      {
        peerId: string;
        peerName: string;
        host: HostProfile | undefined;
        lastMessage: DirectMessage | null;
        count: number;
      }
    >();

    for (const msg of messages) {
      const isMine = msg.senderId === user.id;
      const peerId = isMine ? msg.receiverId : msg.senderId;
      const peerName = isMine ? msg.receiverName : msg.senderName;
      const host = hosts.find((h) => h.ownerUserId === peerId);
      const existing = map.get(peerId);
      if (!existing) {
        map.set(peerId, {
          peerId,
          peerName: host?.displayName || peerName,
          host,
          lastMessage: msg,
          count: 1,
        });
      } else {
        existing.lastMessage = msg;
        existing.count += 1;
      }
    }

    if (selectedPeerId && !map.has(selectedPeerId)) {
      const host = hosts.find((h) => h.ownerUserId === selectedPeerId);
      if (host) {
        map.set(selectedPeerId, {
          peerId: selectedPeerId,
          peerName: host.displayName,
          host,
          lastMessage: null,
          count: 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      const ta = a.lastMessage ? new Date(a.lastMessage.sentAt).getTime() : Date.now();
      const tb = b.lastMessage ? new Date(b.lastMessage.sentAt).getTime() : Date.now();
      return tb - ta;
    });
  }, [user, messages, hosts, selectedPeerId]);

  const activeThread = useMemo(
    () => threads.find((t) => t.peerId === selectedPeerId) || null,
    [threads, selectedPeerId]
  );

  const activeMessages = useMemo(() => {
    if (!user || !selectedPeerId) return [];
    return messages.filter(
      (m) =>
        (m.senderId === user.id && m.receiverId === selectedPeerId) ||
        (m.senderId === selectedPeerId && m.receiverId === user.id)
    );
  }, [user, messages, selectedPeerId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, selectedPeerId]);

  const quickSuggestHosts = useMemo(
    () =>
      hosts
        .filter((h) => !user || h.ownerUserId !== user.id)
        .sort((a, b) => Number(b.isOnline) - Number(a.isOnline))
        .slice(0, 6),
    [hosts, user]
  );

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || !selectedPeerId || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSendMessage(selectedPeerId, trimmed);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-12">
        <div className="ios-glass mx-auto max-w-lg rounded-[28px] p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF2D55]/15 text-[#FF2D55]">
            <MessageCircle className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F7]">
            Direct Chats & Voice Invites
          </h1>
          <p className="mt-2 text-sm text-[#9A9AA4] leading-relaxed">
            Sign in to message creators directly, send icebreakers, and jump from text chat straight into live audio or video calls.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenAuth}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#FF2D55] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF2D55]/25 hover:bg-[#E11D48] transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            <span>Sign In to Start Chatting</span>
          </motion.button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F7]">
            Messages
          </h1>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            Real-time 1-on-1 chat · Tap a creator to say hi or start a call
          </p>
        </div>
      </div>

      {/* iOS Quick-Start Squircle Creator Dock */}
      {quickSuggestHosts.length > 0 && (
        <div className="mb-5 flex items-center gap-3 overflow-x-auto pb-1">
          {quickSuggestHosts.map((h) => {
            const isSelected = selectedPeerId === h.ownerUserId;
            return (
              <motion.button
                key={h.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onSelectPeer(h.ownerUserId)}
                className={`flex shrink-0 items-center gap-2.5 rounded-[18px] px-3 py-2 text-left transition-all min-h-[48px] ${
                  isSelected
                    ? 'border border-[#FF2D55]/50 bg-[#FF2D55]/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                    : 'ios-glass-control hover:border-white/30'
                }`}
              >
                <div
                  data-keep-dark="true"
                  className="relative h-9 w-9 overflow-hidden rounded-[12px] border border-white/20 bg-[#1D1A24] shrink-0"
                >
                  {h.avatarUrl ? (
                    <img
                      src={h.avatarUrl}
                      alt={h.displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-white">
                      {h.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F5F5F7] truncate max-w-[96px]">
                    {h.displayName.split(' ')[0]}
                  </p>
                  <p className={`text-[10.5px] ${h.isOnline ? 'text-emerald-400 font-medium' : 'text-[#9A9AA4]'}`}>
                    {h.isOnline ? 'Online' : 'Message'}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="ios-glass overflow-hidden rounded-[26px] grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        {/* Left: Conversation List */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col ${
            selectedPeerId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="border-b border-white/10 px-5 py-3.5">
            <p className="text-xs font-semibold text-[#9A9AA4]">
              Conversations ({threads.length})
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <MessageCircle className="h-8 w-8 text-[#9A9AA4]/60 mb-3" />
                <p className="text-sm font-medium text-[#F5F5F7]">No chats yet</p>
                <p className="mt-1 text-xs text-[#9A9AA4]">
                  Select any creator above or tap Chat on a profile card to start messaging.
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = thread.peerId === selectedPeerId;
                return (
                  <button
                    key={thread.peerId}
                    type="button"
                    onClick={() => onSelectPeer(thread.peerId)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors min-h-[64px] ${
                      isSelected ? 'bg-[#FF2D55]/12' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#1D1A24]">
                      {thread.host?.avatarUrl ? (
                        <img
                          src={thread.host.avatarUrl}
                          alt={thread.peerName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-white">
                          {thread.peerName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-sm font-semibold text-[#F5F5F7] truncate">
                          {thread.peerName}
                          {thread.host?.verificationStatus === 'verified' && (
                            <VerifiedBadge size="xs" />
                          )}
                        </span>
                        {thread.lastMessage && (
                          <span className="text-[10.5px] text-[#9A9AA4] shrink-0 tabular-nums">
                            {new Date(thread.lastMessage.sentAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#9A9AA4] truncate">
                        {thread.lastMessage
                          ? thread.lastMessage.text
                          : thread.host?.isOnline
                            ? 'Online now · Say hello!'
                            : 'Tap to send a message'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Chat Thread */}
        <div
          className={`lg:col-span-8 flex flex-col ${
            selectedPeerId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeThread ? (
            <>
              {/* Chat Thread Header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-5 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectPeer(null)}
                    aria-label="Back to conversations"
                    className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F5F5F7]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#1D1A24]">
                    {activeThread.host?.avatarUrl ? (
                      <img
                        src={activeThread.host.avatarUrl}
                        alt={activeThread.peerName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-white">
                        {activeThread.peerName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[#F5F5F7] truncate">
                      {activeThread.peerName}
                    </h2>
                    <p className="text-[11px] text-[#9A9AA4] truncate">
                      {activeThread.host
                        ? activeThread.host.isOnline
                          ? `Online · ${activeThread.host.audioRatePerMin} coins/min`
                          : `${activeThread.host.city} · Message anytime`
                        : 'Direct Chat'}
                    </p>
                  </div>
                </div>

                {activeThread.host && activeThread.host.isOnline && !activeThread.host.isBusy && (
                  <div className="flex items-center gap-2 shrink-0">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      onClick={() => onCallHost(activeThread.host!, 'audio')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="hidden sm:inline">Audio</span>
                    </motion.button>
                    {activeThread.host.supportsVideo && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        onClick={() => onCallHost(activeThread.host!, 'video')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#FF2D55] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Video</span>
                      </motion.button>
                    )}
                  </div>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5 max-h-[380px]">
                {activeMessages.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-[#F5F5F7]">
                      Start chatting with {activeThread.peerName}
                    </p>
                    <p className="mt-1 text-xs text-[#9A9AA4]">
                      Tap an icebreaker below or type your own message.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {ICEBREAKERS.map((line) => (
                        <motion.button
                          key={line}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleSend(line)}
                          className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs text-[#F5F5F7] hover:bg-white/10 transition-colors"
                        >
                          {line}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {activeMessages.map((msg) => {
                      const isMine = msg.senderId === user.id;
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'rounded-br-md bg-[#FF2D55] text-white shadow-sm'
                                : 'rounded-bl-md border border-white/10 bg-white/[0.06] text-[#F5F5F7]'
                            }`}
                          >
                            <p>{msg.text}</p>
                            <p
                              className={`mt-1 text-[10px] tabular-nums ${
                                isMine ? 'text-white/75 text-right' : 'text-[#9A9AA4]'
                              }`}
                            >
                              {new Date(msg.sentAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
                <div ref={endRef} />
              </div>

              {error && (
                <p className="px-5 py-1.5 text-xs text-rose-300">{error}</p>
              )}

              {/* Quick Greeting Bar */}
              <div className="flex items-center gap-2 overflow-x-auto border-t border-white/[0.07] px-4 py-2">
                {['👋 Hey!', '☕ Free to talk?', '🎵 Music chat?', '✨ Great vibe!'].map((quick) => (
                  <motion.button
                    key={quick}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    disabled={sending}
                    onClick={() => handleSend(quick)}
                    className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-[#E5E5EA] hover:bg-white/10 transition-colors"
                  >
                    {quick}
                  </motion.button>
                ))}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(draft);
                }}
                className="flex items-center gap-2.5 border-t border-white/10 p-3.5 sm:p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={500}
                  placeholder={`Message ${activeThread.peerName}...`}
                  className="flex-1 min-h-[44px] rounded-2xl border border-white/12 bg-black/25 px-4 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.92 }}
                  disabled={!draft.trim() || sending}
                  aria-label="Send message"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF2D55] text-white hover:bg-[#E11D48] disabled:opacity-45 transition-colors"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF2D55]/12 text-[#FF2D55]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
                Select a conversation
              </h2>
              <p className="mt-1.5 max-w-xs text-xs text-[#9A9AA4]">
                Pick any creator from the list or tap the quick circle bar above to message before calling.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
