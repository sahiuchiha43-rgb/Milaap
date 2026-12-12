import React, { useMemo, useState } from 'react';
import { MessageCircle, Phone, Radio, ShieldCheck, Video, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile, PublicUser } from '../types';
import { HostCard } from './HostCard';

interface LiveSectionViewProps {
  hosts: HostProfile[];
  user: PublicUser | null;
  loading: boolean;
  favoriteHostIds: string[];
  onToggleFavorite: (hostId: string) => void;
  onCall: (host: HostProfile, mode: CallMode) => void;
  onChatHost: (host: HostProfile) => void;
  onRequestCallback: (host: HostProfile) => void;
  onSelectHost: (host: HostProfile) => void;
  onInstantMatch: () => void;
  onGoToVerified: () => void;
}

export const LiveSectionView: React.FC<LiveSectionViewProps> = ({
  hosts,
  user,
  loading,
  favoriteHostIds,
  onToggleFavorite,
  onCall,
  onChatHost,
  onRequestCallback,
  onSelectHost,
  onInstantMatch,
  onGoToVerified,
}) => {
  const [liveModeFilter, setLiveModeFilter] = useState<'all' | 'video' | 'audio'>('all');

  const liveHosts = useMemo(() => {
    return hosts
      .filter((h) => {
        if (!h.isOnline) return false;
        if (liveModeFilter === 'video' && !h.supportsVideo) return false;
        if (liveModeFilter === 'audio' && h.supportsVideo) return false;
        return true;
      })
      .sort((a, b) => Number(a.isBusy) - Number(b.isBusy) || b.rating - a.rating);
  }, [hosts, liveModeFilter]);

  const totalLiveCount = useMemo(() => hosts.filter((h) => h.isOnline).length, [hosts]);
  const readyCount = useMemo(
    () => hosts.filter((h) => h.isOnline && !h.isBusy).length,
    [hosts]
  );

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-5 pb-12 space-y-6">
      {/* Dedicated LIVE Lounge Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="ios-glass flex flex-wrap items-center justify-between gap-4 rounded-[26px] p-5 sm:p-6"
      >
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Radio className="h-4 w-4 animate-pulse" />
            <span>LIVE Audio &amp; HD Video Rooms</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F5F5F7] tracking-[-0.025em]">
            {totalLiveCount > 0
              ? `${totalLiveCount} Creators Live Now`
              : 'Live Creators Waiting Room'}
          </h1>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            {readyCount > 0
              ? `${readyCount} ready to pick up right away · Private 1-on-1 audio or video calls.`
              : 'Jump into instant chats or check who comes live next.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="ios-glass-control flex items-center gap-1 rounded-[16px] p-1">
            {(
              [
                { id: 'all', label: `All Live (${totalLiveCount})`, icon: Radio },
                { id: 'video', label: 'HD Video', icon: Video },
                { id: 'audio', label: 'Voice Only', icon: Phone },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = liveModeFilter === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setLiveModeFilter(opt.id)}
                  className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="ios-live-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-[12px] bg-emerald-600 shadow-md shadow-emerald-600/25"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{opt.label}</span>
                </motion.button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onInstantMatch}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[14px] bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#FF2D55]/30 hover:bg-[#E11D48] transition-colors whitespace-nowrap"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Instant Live Match</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Live Creators Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="ios-glass h-[460px] rounded-[24px]" />
          ))}
        </div>
      ) : liveHosts.length === 0 ? (
        <div className="ios-glass rounded-[26px] p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Radio className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">
              No {liveModeFilter === 'video' ? 'Live Video ' : liveModeFilter === 'audio' ? 'Voice-Only ' : ''}Creators Online Right Now
            </h2>
            <p className="mt-1 text-xs text-[#9A9AA4] max-w-md mx-auto">
              You can browse all Verified Girls to send a free chat message or schedule an instant callback when they come online.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {liveModeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setLiveModeFilter('all')}
                className="ios-glass-control rounded-xl px-4 py-2 text-xs font-semibold text-[#F5F5F7]"
              >
                Show All Live
              </button>
            )}
            <button
              type="button"
              onClick={onGoToVerified}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E11D48]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Browse Verified Girls</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {liveHosts.map((host, idx) => (
            <HostCard
              key={host.id}
              host={host}
              index={idx}
              isOwnHost={Boolean(user && host.ownerUserId === user.id)}
              isFavorite={favoriteHostIds.includes(host.id)}
              onToggleFavorite={onToggleFavorite}
              onCall={onCall}
              onChatHost={onChatHost}
              onRequestCallback={onRequestCallback}
              onSelectHost={onSelectHost}
            />
          ))}
        </div>
      )}

      {liveHosts.length > 0 && (
        <div className="ios-glass flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-5 py-3.5 text-xs text-[#9A9AA4]">
          <span className="inline-flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#FF2D55]" />
            <span>Want to browse offline profiles &amp; schedule callbacks too?</span>
          </span>
          <button
            type="button"
            onClick={onGoToVerified}
            className="font-semibold text-[#FF2D55] hover:underline"
          >
            Open Verified Girls Section →
          </button>
        </div>
      )}
    </section>
  );
};
