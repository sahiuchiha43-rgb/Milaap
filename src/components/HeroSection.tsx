import React from 'react';
import { MessageCircle, Sparkles, Video, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { HostProfile } from '../types';

interface HeroSectionProps {
  hosts: HostProfile[];
  onlineCount: number;
  isSignedIn: boolean;
  onSelectStoryHost: (host: HostProfile) => void;
  onInstantMatch: () => void;
  onOpenChats: () => void;
  onSignInClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  hosts,
  onlineCount,
  isSignedIn,
  onSelectStoryHost,
  onInstantMatch,
  onOpenChats,
  onSignInClick,
}) => {
  const storyHosts = [...hosts]
    .sort((a, b) => Number(b.isOnline) - Number(a.isOnline))
    .slice(0, 8);

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-5 pb-8">
      {/* Live Social Story Circles Strip */}
      {storyHosts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 flex items-center gap-4 overflow-x-auto pb-2"
        >
          {storyHosts.map((host, idx) => (
            <motion.button
              key={host.id}
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(idx * 0.03, 0.2), duration: 0.2 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => onSelectStoryHost(host)}
              className="group flex shrink-0 flex-col items-center gap-1.5 text-center focus-visible:outline-none"
            >
              <div
                className={`rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105 ${
                  host.isOnline ? 'story-ring' : 'bg-white/15'
                }`}
              >
                <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-[#07070D] bg-[#1D1A24]">
                  {host.avatarUrl ? (
                    <img
                      src={host.avatarUrl}
                      alt={host.displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      data-keep-dark="true"
                      className="flex h-full w-full items-center justify-center text-sm font-bold text-white"
                    >
                      {host.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <span className="max-w-[68px] truncate text-[11px] font-medium text-[#E5E5EA]">
                {host.displayName.split(' ')[0]}
              </span>
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* Social Lounge Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col justify-center py-1"
        >
          <p className="text-[13px] font-semibold text-[#FF2D55] tracking-[-0.01em] mb-2">
            Social Voice, Chat & Live Video Lounge
          </p>
          <h1 className="font-display text-[32px] sm:text-5xl font-bold tracking-[-0.03em] text-[#F5F5F7] leading-[1.08] text-balance mb-3.5">
            Meet real voices. Chat first, or go live anytime.
          </h1>
          <p className="text-[15px] sm:text-base text-[#AEAEB8] leading-[1.5] tracking-[-0.011em] max-w-xl mb-6">
            Send a quick message to break the ice, enjoy cozy late-night audio rooms, or switch to private HD video with verified creators whenever you feel like talking.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onInstantMatch}
              className="relative overflow-hidden inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#FF2D55] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF2D55]/30 transition-colors hover:bg-[#E11D48] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span
                aria-hidden="true"
                className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
              <Zap className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{onlineCount > 0 ? 'Instant Live Match' : 'Explore Creators'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={isSignedIn ? onOpenChats : onSignInClick}
              className="ios-glass inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4 text-[#FF2D55]" />
              <span>{isSignedIn ? 'Open Chats' : 'Join Free'}</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Right Showcase with Live Chat Bubble Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <div
            data-keep-dark="true"
            className="relative h-72 sm:h-96 lg:h-full min-h-[320px] w-full overflow-hidden rounded-[28px] border border-white/20 bg-[#16161D] shadow-2xl"
          >
            <img
              src="/src/assets/images/hero_social_video_call_1796816489123.jpg"
              alt="Creator smiling during a live evening chat and video call"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[28px] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
            />

            {/* Floating Social Chat Preview Bubbles */}
            <div className="absolute bottom-4 left-4 right-4 space-y-2.5">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0, y: [0, -3, 0] }}
                transition={{
                  opacity: { delay: 0.14, duration: 0.25 },
                  x: { delay: 0.14, duration: 0.25 },
                  y: { delay: 0.4, duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="max-w-[85%] rounded-2xl rounded-bl-md border border-white/25 bg-black/45 px-3.5 py-2.5 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
              >
                <p className="text-[11px] font-semibold text-[#FF2D55]">Ananya Sharma · Mumbai</p>
                <p className="text-xs text-white/95">
                  &ldquo;Hey! Up for some music & late-night conversation?&rdquo;
                </p>
              </motion.div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-black/45 px-3.5 py-2.5 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF2D55]" />
                  <span>{hosts.length} Verified Creators · Chat, Audio & Video</span>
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
