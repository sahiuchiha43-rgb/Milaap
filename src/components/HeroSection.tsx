import React from 'react';
import { ArrowRight, Video } from 'lucide-react';
import { motion } from 'motion/react';

interface HeroSectionProps {
  onlineCount: number;
  totalHosts: number;
  isSignedIn: boolean;
  onExploreClick: () => void;
  onSignInClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onlineCount,
  totalHosts,
  isSignedIn,
  onExploreClick,
  onSignInClick,
}) => {
  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-8 pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col justify-center py-2"
        >
          <p className="text-[13px] font-semibold text-[#FF2D55] tracking-[-0.01em] mb-2.5">
            1-on-1 Live Audio & Video · India & Global
          </p>
          <h1 className="font-display text-[34px] sm:text-5xl font-bold tracking-[-0.03em] text-[#F5F5F7] leading-[1.08] text-balance mb-4">
            Real voices, private video calls, billed clearly by the minute.
          </h1>
          <p className="text-[15px] sm:text-base text-[#AEAEB8] leading-[1.5] tracking-[-0.011em] max-w-xl mb-7">
            Connect directly with verified female hosts and conversational creators for unhurried voice chats, music sessions, language fluency, and evening company. Top up coins once and pay only for the minutes you talk.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onExploreClick}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[14px] bg-[#FF2D55] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF2D55]/25 transition-colors hover:bg-[#E11D48] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Browse Creators</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            {!isSignedIn && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onSignInClick}
                className="min-h-[44px] px-2 text-sm font-medium text-[#F5F5F7] underline decoration-white/30 underline-offset-4 hover:decoration-[#FF2D55] transition-colors whitespace-nowrap shrink-0"
              >
                Create Account
              </motion.button>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <div
            data-keep-dark="true"
            className="relative h-72 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-[26px] border border-white/15 bg-[#16161D] shadow-2xl"
          >
            <img
              src="/src/assets/images/hero_social_video_call_1796816489123.jpg"
              alt="Creator smiling during an evening one-on-one video call"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 rounded-2xl border border-white/15 bg-black/45 p-3.5 backdrop-blur-xl">
              <div>
                <p className="text-sm font-semibold text-white">Ananya Sharma</p>
                <p className="text-xs text-white/80">
                  Mumbai · Hindi & English · Audio 15/min · Video 35/min
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90 whitespace-nowrap">
                <Video className="h-3.5 w-3.5 text-[#FF2D55]" />
                <span>HD WebRTC</span>
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 4-column iOS glass summary strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="ios-glass mt-8 grid grid-cols-2 lg:grid-cols-4 gap-6 rounded-[22px] p-5 sm:p-6"
      >
        <div>
          <p className="font-mono text-xl font-semibold text-[#F5F5F7] tabular-nums">
            {totalHosts} Creators
          </p>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            {onlineCount > 0 ? `${onlineCount} online right now` : 'Available for calls & callbacks'}
          </p>
        </div>
        <div>
          <p className="font-mono text-xl font-semibold text-[#F5F5F7] tabular-nums">
            From 10 / min
          </p>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            Transparent coin rates per minute
          </p>
        </div>
        <div>
          <p className="font-mono text-xl font-semibold text-[#F5F5F7] tabular-nums">
            Peer-to-Peer
          </p>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            Direct WebRTC audio & video streams
          </p>
        </div>
        <div>
          <p className="font-mono text-xl font-semibold text-[#F5F5F7] tabular-nums">
            Instant Top-Up
          </p>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            Pay only for the minutes you talk
          </p>
        </div>
      </motion.div>
    </section>
  );
};
