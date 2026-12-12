import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  MessageCircle,
  Phone,
  Shuffle,
  Sparkles,
  Star,
  Video,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CallMode, HostProfile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface HeroSectionProps {
  hosts: HostProfile[];
  onlineCount: number;
  isSignedIn: boolean;
  onSelectStoryHost: (host: HostProfile) => void;
  onChatHost?: (host: HostProfile) => void;
  onCallHost?: (host: HostProfile, mode: CallMode) => void;
  onInstantMatch: () => void;
  onOpenChats: () => void;
  onSignInClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  hosts,
  onlineCount,
  isSignedIn,
  onSelectStoryHost,
  onChatHost,
  onCallHost,
  onInstantMatch,
  onOpenChats,
  onSignInClick,
}) => {
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const [activeSuggestIdx, setActiveSuggestIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const suggestedHosts = useMemo(() => {
    const sorted = [...hosts].sort(
      (a, b) => Number(b.isOnline) - Number(a.isOnline) || b.rating - a.rating
    );
    if (sorted.length <= 1) return sorted;
    const shift = shuffleOffset % sorted.length;
    return [...sorted.slice(shift), ...sorted.slice(0, shift)].slice(0, 6);
  }, [hosts, shuffleOffset]);

  useEffect(() => {
    if (suggestedHosts.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveSuggestIdx((prev) => (prev + 1) % suggestedHosts.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [suggestedHosts.length, isPaused]);

  const handleShuffle = () => {
    setShuffleOffset((prev) => prev + 1);
    setActiveSuggestIdx(0);
  };

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-5 pb-8 space-y-7">
      {/* iOS Liquid Glass ID Suggestions Showcase (Replaces Instagram-style Circles) */}
      {suggestedHosts.length > 0 && (
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F5F5F7] tracking-[-0.02em]">
                Suggested IDs
              </h2>
              <p className="text-xs text-[#9A9AA4]">
                Curated live &amp; verified creators for you · Tap any card to preview or connect
              </p>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleShuffle}
              className="ios-glass-control inline-flex min-h-[38px] items-center gap-1.5 rounded-[14px] px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:border-white/30 transition-colors shrink-0 whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#FF2D55]" />
              <span>Next IDs</span>
            </motion.button>
          </div>

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={shuffleOffset}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-stretch gap-3.5 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory"
            >
              {suggestedHosts.map((host, idx) => {
                const isSpotlight = idx === activeSuggestIdx % suggestedHosts.length;
                const initials = host.displayName
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <motion.div
                    key={host.id}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{
                      opacity: 1,
                      y: isSpotlight ? -3 : 0,
                      scale: isSpotlight ? 1.015 : 1,
                    }}
                    transition={{
                      delay: Math.min(idx * 0.045, 0.22),
                      type: 'spring',
                      stiffness: 380,
                      damping: 26,
                    }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    onMouseEnter={() => setActiveSuggestIdx(idx)}
                    className={`ios-glass relative w-[268px] sm:w-[285px] shrink-0 snap-start overflow-hidden rounded-[24px] p-3.5 transition-all ${
                      isSpotlight
                        ? 'ring-1 ring-[#FF2D55]/55 shadow-[0_24px_50px_-18px_rgba(255,45,85,0.34)]'
                        : ''
                    }`}
                  >
                    {isSpotlight && (
                      <div
                        aria-hidden="true"
                        className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/14 to-transparent"
                      />
                    )}

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectStoryHost(host)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectStoryHost(host);
                        }
                      }}
                      className="relative z-10 flex items-center gap-3.5 cursor-pointer text-left focus-visible:outline-none"
                    >
                      {/* iOS Squircle Portrait Thumbnail (No Instagram Circles) */}
                      <div
                        data-keep-dark="true"
                        className="relative h-[74px] w-[62px] shrink-0 overflow-hidden rounded-[16px] border border-white/20 bg-[#1A1A26] shadow-md"
                      >
                        {host.avatarUrl ? (
                          <img
                            src={host.avatarUrl}
                            alt={host.displayName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#272036] to-[#161522] text-sm font-bold text-white">
                            {initials}
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 rounded-[16px] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-display text-[15px] font-semibold text-[#F5F5F7]">
                            {host.displayName}
                          </h3>
                          {host.verificationStatus === 'verified' && <VerifiedBadge size="sm" />}
                        </div>

                        <p className="mt-0.5 truncate text-[11.5px] text-[#9A9AA4]">
                          {host.city} · {host.languages[0] || 'Hindi'} ·{' '}
                          <span className={host.isOnline ? 'font-semibold text-emerald-400' : ''}>
                            {host.isOnline ? 'Live' : 'Chat'}
                          </span>
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-[#E5E5EA]">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span>{host.rating.toFixed(1)}</span>
                            <span className="text-[#9A9AA4]">· {host.audioRatePerMin}/m</span>
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#9A9AA4]" />
                        </div>
                      </div>
                    </div>

                    {/* iOS Frosted Quick-Connect Action Row */}
                    <div className="relative z-10 mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5">
                      {onChatHost && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => onChatHost(host)}
                          className="flex-1 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[12px] border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#FF2D55]" />
                          <span>Chat</span>
                        </motion.button>
                      )}

                      {onCallHost && host.isOnline && !host.isBusy ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => onCallHost(host, host.supportsVideo ? 'video' : 'audio')}
                          className="flex-1 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[12px] bg-[#FF2D55] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#E11D48] transition-colors whitespace-nowrap"
                        >
                          {host.supportsVideo ? (
                            <Video className="h-3.5 w-3.5" />
                          ) : (
                            <Phone className="h-3.5 w-3.5" />
                          )}
                          <span>{host.supportsVideo ? 'Video' : 'Audio'}</span>
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => onSelectStoryHost(host)}
                          className="flex-1 inline-flex min-h-[36px] items-center justify-center rounded-[12px] border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors whitespace-nowrap"
                        >
                          View ID
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Apple iOS Liquid Glass Social Lounge Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="ios-glass lg:col-span-6 flex flex-col justify-center rounded-[30px] p-6 sm:p-8"
        >
          <p className="text-[13px] font-semibold text-[#FF2D55] tracking-[-0.01em] mb-2">
            Social Voice, Chat &amp; Live Video Lounge
          </p>
          <h1 className="font-display text-[32px] sm:text-[44px] font-bold tracking-[-0.032em] text-[#F5F5F7] leading-[1.08] text-balance mb-3.5">
            Meet real voices. Chat first, or go live anytime.
          </h1>
          <p className="text-[15px] sm:text-base text-[#AEAEB8] leading-[1.55] tracking-[-0.011em] max-w-xl mb-6">
            Send a quick message to break the ice, enjoy cozy late-night audio rooms, or switch to private HD video with verified creators whenever you feel like talking.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onInstantMatch}
              className="relative overflow-hidden inline-flex min-h-[46px] items-center gap-2 rounded-[18px] bg-[#FF2D55] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF2D55]/30 transition-colors hover:bg-[#E11D48] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span
                aria-hidden="true"
                className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
              <Zap className="relative z-10 h-4 w-4" />
              <span className="relative z-10">
                {onlineCount > 0 ? 'Instant Live Match' : 'Explore Creators'}
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={isSignedIn ? onOpenChats : onSignInClick}
              className="ios-glass-control inline-flex min-h-[46px] items-center gap-2 rounded-[18px] px-5 py-3 text-sm font-semibold text-[#F5F5F7] hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4 text-[#FF2D55]" />
              <span>{isSignedIn ? 'Open Chats' : 'Join Free'}</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Right Showcase with iOS FaceTime / iMessage Frosted Live Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <div
            data-keep-dark="true"
            className="relative h-72 sm:h-96 lg:h-full min-h-[320px] w-full overflow-hidden rounded-[30px] border border-white/25 bg-[#16161D] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.8)]"
          >
            <img
              src="/src/assets/images/hero_social_video_call_1796816489123.jpg"
              alt="Creator smiling during a live evening chat and video call"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[30px] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.38)]"
            />

            {/* iOS Translucent Frosted Live Activity Overlays */}
            <div className="absolute bottom-4 left-4 right-4 space-y-2.5">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0, y: [0, -3, 0] }}
                transition={{
                  opacity: { delay: 0.14, duration: 0.25 },
                  x: { delay: 0.14, duration: 0.25 },
                  y: { delay: 0.4, duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="max-w-[85%] rounded-[20px] rounded-bl-[6px] border border-white/25 bg-black/45 px-4 py-2.5 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
              >
                <p className="text-[11px] font-semibold text-[#FF2D55]">Ananya Sharma · Mumbai</p>
                <p className="text-xs text-white/95">
                  &ldquo;Hey! Up for some music &amp; late-night conversation?&rdquo;
                </p>
              </motion.div>

              <div className="flex items-center justify-between gap-3 rounded-[20px] border border-white/25 bg-black/45 px-4 py-2.5 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF2D55]" />
                  <span>{hosts.length} Verified Creators · Chat, Audio &amp; Video</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90 whitespace-nowrap">
                  <Video className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{onlineCount > 0 ? `${onlineCount} Live Now` : 'Ready'}</span>
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
