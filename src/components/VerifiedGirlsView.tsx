import React, { useMemo, useState } from 'react';
import { Heart, Search, Users, Video } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile, PublicUser } from '../types';
import { HostCard } from './HostCard';
import { VerifiedBadge } from './VerifiedBadge';

interface VerifiedGirlsViewProps {
  hosts: HostProfile[];
  user: PublicUser | null;
  loading: boolean;
  favoriteHostIds: string[];
  onToggleFavorite: (hostId: string) => void;
  onCall: (host: HostProfile, mode: CallMode) => void;
  onChatHost: (host: HostProfile) => void;
  onRequestCallback: (host: HostProfile) => void;
  onSelectHost: (host: HostProfile) => void;
}

export const VerifiedGirlsView: React.FC<VerifiedGirlsViewProps> = ({
  hosts,
  user,
  loading,
  favoriteHostIds,
  onToggleFavorite,
  onCall,
  onChatHost,
  onRequestCallback,
  onSelectHost,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'video' | 'saved'>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const verifiedHosts = useMemo(
    () => hosts.filter((h) => h.verificationStatus === 'verified'),
    [hosts]
  );

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>(['All']);
    verifiedHosts.forEach((h) => h.languages.forEach((l) => langs.add(l)));
    return Array.from(langs);
  }, [verifiedHosts]);

  const availableTopics = useMemo(() => {
    const topics = new Set<string>(['All']);
    verifiedHosts.forEach((h) => h.topics.forEach((t) => topics.add(t)));
    return Array.from(topics).slice(0, 8);
  }, [verifiedHosts]);

  const filteredVerified = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return verifiedHosts
      .filter((h) => {
        if (filterMode === 'video' && !h.supportsVideo) return false;
        if (filterMode === 'saved' && !favoriteHostIds.includes(h.id)) return false;
        if (languageFilter !== 'All' && !h.languages.includes(languageFilter)) return false;
        if (topicFilter !== 'All' && !h.topics.includes(topicFilter)) return false;
        if (q) {
          const haystack = `${h.displayName} ${h.city} ${h.headline} ${h.topics.join(' ')} ${h.languages.join(' ')}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || b.rating - a.rating);
  }, [verifiedHosts, filterMode, languageFilter, topicFilter, searchQuery, favoriteHostIds]);

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-5 pb-12 space-y-6">
      {/* Dedicated Verified Girls Header & Filter Control Center */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="ios-glass rounded-[26px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-400">
              <VerifiedBadge size="md" />
              <span>100% Selfie &amp; ID Verified Female Creators</span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F5F5F7] tracking-[-0.025em]">
              Verified Girls Directory ({verifiedHosts.length})
            </h1>
            <p className="mt-1 text-xs text-[#9A9AA4]">
              Every creator here is manually verified · Chat free or connect via private calls &amp; callbacks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9AA4]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, city, vibe..."
                className="ios-glass-control w-52 sm:w-56 rounded-[15px] py-2.5 pl-8 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="ios-glass-control flex items-center gap-1 rounded-[16px] p-1 overflow-x-auto">
              {(
                [
                  { id: 'all', label: `All (${verifiedHosts.length})`, icon: Users },
                  { id: 'video', label: 'Video', icon: Video },
                  { id: 'saved', label: `Saved (${favoriteHostIds.length})`, icon: Heart },
                ] as const
              ).map((seg) => {
                const SegIcon = seg.icon;
                const isSelected = filterMode === seg.id;
                return (
                  <motion.button
                    key={seg.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setFilterMode(seg.id)}
                    className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      isSelected ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="ios-verified-filter-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-[12px] bg-[#FF2D55] shadow-md shadow-[#FF2D55]/30"
                      />
                    )}
                    <SegIcon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{seg.label}</span>
                  </motion.button>
                );
              })}
            </div>

            <select
              aria-label="Filter verified creators by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="ios-glass-control rounded-[15px] px-3.5 py-2.5 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
            >
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang === 'All' ? 'All Languages' : lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {availableTopics.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pt-1">
            {availableTopics.map((topic) => {
              const active = topicFilter === topic;
              return (
                <motion.button
                  key={topic}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setTopicFilter(topic)}
                  className={`shrink-0 rounded-[14px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FF2D55]/22 text-[#FF2D55] border border-[#FF2D55]/40'
                      : 'ios-glass-control text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  {topic === 'All' ? 'All Vibes' : topic}
                </motion.button>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Verified Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="ios-glass h-[460px] rounded-[24px]" />
          ))}
        </div>
      ) : filteredVerified.length === 0 ? (
        <div className="ios-glass rounded-[24px] p-12 text-center">
          <p className="text-sm text-[#9A9AA4]">
            {filterMode === 'saved'
              ? 'No saved creators yet. Tap the heart icon on any creator card to bookmark them.'
              : 'No verified creators match your current filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setLanguageFilter('All');
              setTopicFilter('All');
              setSearchQuery('');
            }}
            className="mt-4 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVerified.map((host, idx) => (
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
    </section>
  );
};
