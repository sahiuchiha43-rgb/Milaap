import React, { useState } from 'react';
import { Calendar, Flag, Heart, MessageCircle, Phone, Star, Video, X } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface HostDetailModalProps {
  host: HostProfile;
  isOwnHost: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (hostId: string) => void;
  onClose: () => void;
  onCall: (host: HostProfile, mode: CallMode) => void;
  onChatHost: (host: HostProfile) => void;
  onRequestCallback: (host: HostProfile) => void;
  onReportHost: (host: HostProfile) => void;
}

export const HostDetailModal: React.FC<HostDetailModalProps> = ({
  host,
  isOwnHost,
  isFavorite = false,
  onToggleFavorite,
  onClose,
  onCall,
  onChatHost,
  onRequestCallback,
  onReportHost,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-detail-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="ios-glass-sheet relative w-full max-w-2xl overflow-hidden rounded-t-[32px] sm:rounded-[32px] shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto mt-2.5 mb-1 h-1.5 w-10 rounded-full bg-white/30"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-[14px] border border-white/20 bg-black/50 text-white/85 hover:bg-black/75 hover:text-white transition-colors backdrop-blur-xl"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div data-keep-dark="true" className="md:col-span-5 bg-[#1D1A24] aspect-[3/4] md:aspect-auto">
            {host.avatarUrl && !imgError ? (
              <img
                src={host.avatarUrl}
                alt={host.displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[240px] items-center justify-center font-display text-4xl text-[#F5F5F7]">
                {host.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="md:col-span-7 flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9A9AA4] mb-2">
                <span>{host.isOnline ? 'Online Now' : 'Currently Offline'}</span>
                <span aria-hidden="true">·</span>
                <span>{host.city}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#F5F5F7] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {host.rating.toFixed(1)} ({host.totalCalls})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <h2 id="host-detail-title" className="font-display text-2xl font-semibold text-[#F5F5F7]">
                  {host.displayName}
                </h2>
                {host.verificationStatus === 'verified' && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-400">
                    <VerifiedBadge size="sm" />
                    <span>Verified</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-[#E5E5EA]">{host.headline}</p>
              <p className="mt-4 text-sm text-[#9A9AA4] leading-relaxed">{host.bio}</p>

              <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs">
                <p className="text-[#9A9AA4]">
                  <span className="text-[#F5F5F7] font-medium">Languages: </span>
                  {host.languages.join(' · ')}
                </p>
                <p className="text-[#9A9AA4]">
                  <span className="text-[#F5F5F7] font-medium">Topics: </span>
                  {host.topics.join(' · ')}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-xs mb-4 tabular-nums">
                <span>
                  Audio: <strong className="font-mono text-[#F5F5F7]">{host.audioRatePerMin} coins/min</strong>
                </span>
                {host.supportsVideo && (
                  <span>
                    Video: <strong className="font-mono text-[#F5F5F7]">{host.videoRatePerMin} coins/min</strong>
                  </span>
                )}
              </div>

              {!isOwnHost && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onChatHost(host)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[14px] border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#FF2D55]" />
                    <span>Chat</span>
                  </motion.button>
                  {host.isOnline && !host.isBusy ? (
                    <>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onCall(host, 'audio')}
                        className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[14px] border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Audio Call</span>
                      </motion.button>
                      {host.supportsVideo && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onCall(host, 'video')}
                          className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Video Call</span>
                        </motion.button>
                      )}
                    </>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onRequestCallback(host)}
                      className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Schedule Callback</span>
                    </motion.button>
                  )}

                  {onToggleFavorite && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => onToggleFavorite(host.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[14px] border border-white/10 px-3 py-2.5 text-xs text-[#9A9AA4] hover:text-white transition-colors"
                      title={isFavorite ? 'Remove favorite' : 'Save favorite'}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isFavorite ? 'fill-[#FF2D55] text-[#FF2D55]' : ''
                        }`}
                      />
                      <span>{isFavorite ? 'Saved' : 'Save'}</span>
                    </motion.button>
                  )}

                  <button
                    type="button"
                    onClick={() => onReportHost(host)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[14px] border border-white/10 px-3 py-2.5 text-xs text-[#9A9AA4] hover:text-white transition-colors"
                    title="Report profile"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
