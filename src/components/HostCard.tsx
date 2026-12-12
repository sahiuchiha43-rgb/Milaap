import React, { useState } from 'react';
import { Calendar, Heart, MessageCircle, Phone, Star, Video } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface HostCardProps {
  host: HostProfile;
  index?: number;
  isOwnHost: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (hostId: string) => void;
  onCall: (host: HostProfile, mode: CallMode) => void;
  onChatHost: (host: HostProfile) => void;
  onRequestCallback: (host: HostProfile) => void;
  onSelectHost: (host: HostProfile) => void;
}

export const HostCard: React.FC<HostCardProps> = ({
  host,
  index = 0,
  isOwnHost,
  isFavorite = false,
  onToggleFavorite,
  onCall,
  onChatHost,
  onRequestCallback,
  onSelectHost,
}) => {
  const [imgError, setImgError] = useState(false);

  const initials = host.displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const statusText = host.isBusy
    ? 'In a Call'
    : host.isOnline
      ? 'Live Now'
      : 'Available by Chat';

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.04, 0.2),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={{ y: -5, scale: 1.012 }}
      className="ios-glass ios-glass-interactive group flex flex-col overflow-hidden rounded-[30px]"
    >
      {/* iOS Contact Poster Portrait with Frosted Liquid Glass Bottom Overlay */}
      <div
        role="button"
        tabIndex={0}
        data-keep-dark="true"
        onClick={() => onSelectHost(host)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectHost(host);
          }
        }}
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden bg-[#161622] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55]"
      >
        {host.avatarUrl && !imgError ? (
          <img
            src={host.avatarUrl}
            alt={`${host.displayName} — creator in ${host.city}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#231F2B] via-[#191620] to-[#121017] p-6 text-center">
            <svg
              className="mb-4 h-16 w-16 text-[#FF2D55]/60"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M20 34V30M26 39V25M32 44V20M38 39V25M44 34V30"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-display text-3xl font-semibold text-[#F5F5F7]">{initials}</span>
            <span className="mt-1 text-xs text-[#9A9AA4]">{host.city}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

        {onToggleFavorite && !isOwnHost && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(host.id);
            }}
            aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            className="absolute right-3.5 top-3.5 z-10 flex h-11 w-11 items-center justify-center rounded-[15px] border border-white/25 bg-black/40 text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-black/60 transition-colors"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isFavorite ? 'fill-[#FF2D55] text-[#FF2D55]' : 'text-white/90'
              }`}
            />
          </motion.button>
        )}

        {/* iOS Liquid Glass Frosted Poster Footer */}
        <div className="absolute inset-x-3 bottom-3 rounded-[20px] border border-white/22 bg-black/42 px-4 py-3 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-white/85 mb-0.5">
            <span className={host.isOnline && !host.isBusy ? 'font-semibold text-emerald-300' : ''}>
              {statusText}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{host.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{host.totalCalls} calls</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-lg font-semibold text-white truncate">
              {host.displayName}
            </h3>
            {host.verificationStatus === 'verified' && <VerifiedBadge size="sm" />}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs text-[#9A9AA4] truncate mb-1.5">
            {host.city} · {host.languages.join(' · ')}
            {host.topics.length > 0 ? ` · ${host.topics.slice(0, 2).join(' · ')}` : ''}
          </p>
          <p className="text-sm text-[#E5E5EA] leading-relaxed line-clamp-2 mb-4">
            {host.headline}
          </p>
        </div>

        <div className="border-t border-white/10 pt-3.5">
          <div className="flex items-center justify-between text-xs mb-3.5 tabular-nums">
            <div>
              <span className="text-[#9A9AA4]">Audio </span>
              <span className="font-mono font-semibold text-[#F5F5F7]">
                {host.audioRatePerMin}/min
              </span>
            </div>
            {host.supportsVideo ? (
              <div>
                <span className="text-[#9A9AA4]">Video </span>
                <span className="font-mono font-semibold text-[#F5F5F7]">
                  {host.videoRatePerMin}/min
                </span>
              </div>
            ) : (
              <span className="text-[#9A9AA4]">Audio Only</span>
            )}
          </div>

          {isOwnHost ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectHost(host)}
              className="w-full min-h-[44px] rounded-[16px] border border-white/18 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors"
            >
              Your Host Profile
            </motion.button>
          ) : host.isOnline && !host.isBusy ? (
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onChatHost(host)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[16px] border border-white/18 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors whitespace-nowrap"
                title="Direct Chat"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#FF2D55]" />
                <span>Chat</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onCall(host, 'audio')}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[16px] border border-white/18 bg-white/[0.06] px-3 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Audio</span>
              </motion.button>
              {host.supportsVideo && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onCall(host, 'video')}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[16px] bg-[#FF2D55] px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#FF2D55]/25 hover:bg-[#E11D48] transition-colors whitespace-nowrap"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Video</span>
                </motion.button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onChatHost(host)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[16px] bg-[#FF2D55] px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#FF2D55]/25 hover:bg-[#E11D48] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat Now</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onRequestCallback(host)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[16px] border border-white/18 bg-white/[0.06] px-3 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{host.isBusy ? 'Busy · Callback' : 'Callback'}</span>
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
};
