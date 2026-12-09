import React, { useState } from 'react';
import { Calendar, Phone, ShieldCheck, Star, Video } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile } from '../types';

interface HostCardProps {
  host: HostProfile;
  index?: number;
  isOwnHost: boolean;
  onCall: (host: HostProfile, mode: CallMode) => void;
  onRequestCallback: (host: HostProfile) => void;
  onSelectHost: (host: HostProfile) => void;
}

export const HostCard: React.FC<HostCardProps> = ({
  host,
  index = 0,
  isOwnHost,
  onCall,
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
      : 'Offline · Callback';

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.04, 0.2),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={{ y: -3 }}
      className="ios-glass group flex flex-col overflow-hidden rounded-[24px]"
    >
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
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden bg-[#1D1A24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55]"
      >
        {host.avatarUrl && !imgError ? (
          <img
            src={host.avatarUrl}
            alt={`${host.displayName} — conversational host in ${host.city}`}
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

        <div className="absolute inset-0 bg-gradient-to-t from-[#08080C] via-black/25 to-transparent" />

        <div className="absolute bottom-4 left-4 right-4">
          <div className="flex items-center justify-between gap-2 text-xs text-white/85 mb-1">
            <span>{statusText}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{host.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{host.totalCalls} calls</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-xl font-semibold text-white truncate">
              {host.displayName}
            </h3>
            {host.verificationStatus === 'verified' && (
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-label="Verified Real Host"
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs text-[#9A9AA4] truncate mb-2">
            {host.city} · {host.languages.join(' · ')}
          </p>
          <p className="text-sm text-[#E5E5EA] leading-relaxed line-clamp-2 mb-4">
            {host.headline}
          </p>
        </div>

        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between text-xs mb-4 tabular-nums">
            <div>
              <span className="text-[#9A9AA4]">Audio </span>
              <span className="font-mono font-semibold text-[#F5F5F7]">
                {host.audioRatePerMin} coins/min
              </span>
            </div>
            {host.supportsVideo ? (
              <div>
                <span className="text-[#9A9AA4]">Video </span>
                <span className="font-mono font-semibold text-[#F5F5F7]">
                  {host.videoRatePerMin} coins/min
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
              className="w-full min-h-[42px] rounded-[14px] border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
            >
              Your Host Profile
            </motion.button>
          ) : host.isOnline && !host.isBusy ? (
            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onCall(host, 'audio')}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[14px] border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Audio Call</span>
              </motion.button>
              {host.supportsVideo && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onCall(host, 'video')}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[14px] bg-[#FF2D55] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors whitespace-nowrap"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Video Call</span>
                </motion.button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onRequestCallback(host)}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[14px] border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{host.isBusy ? 'Busy · Request Callback' : 'Request Callback'}</span>
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
};
