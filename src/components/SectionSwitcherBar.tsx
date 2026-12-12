import React from 'react';
import { Crown, Radio, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { ActiveTab } from './TopBar';
import { VerifiedBadge } from './VerifiedBadge';

export type DiscoverySectionId = 'discover' | 'live' | 'verified' | 'membership';

interface SectionSwitcherBarProps {
  activeTab: ActiveTab;
  onlineCount: number;
  verifiedCount: number;
  plansCount: number;
  onSelectSection: (tab: DiscoverySectionId) => void;
}

export const SectionSwitcherBar: React.FC<SectionSwitcherBarProps> = ({
  activeTab,
  onlineCount,
  verifiedCount,
  plansCount,
  onSelectSection,
}) => {
  const sections: {
    id: DiscoverySectionId;
    label: string;
    badge?: string;
    badgeTone?: string;
    renderIcon: (isActive: boolean) => React.ReactNode;
  }[] = [
    {
      id: 'discover',
      label: 'For You',
      renderIcon: (isActive) => (
        <Sparkles
          className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-[#FF2D55]'}`}
        />
      ),
    },
    {
      id: 'live',
      label: 'LIVE',
      badge: String(onlineCount),
      badgeTone: 'live',
      renderIcon: (isActive) => (
        <Radio
          className={`h-3.5 w-3.5 ${
            isActive ? 'text-white animate-pulse' : 'text-emerald-400'
          }`}
        />
      ),
    },
    {
      id: 'verified',
      label: 'Verified Girls',
      badge: String(verifiedCount),
      renderIcon: () => <VerifiedBadge size="sm" />,
    },
    {
      id: 'membership',
      label: 'Membership',
      badge: plansCount > 0 ? 'VIP' : undefined,
      badgeTone: 'vip',
      renderIcon: (isActive) => (
        <Crown
          className={`h-3.5 w-3.5 ${isActive ? 'text-amber-200' : 'text-amber-400'}`}
        />
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-4 pb-1">
      <div
        role="tablist"
        aria-label="Milaap Sections"
        className="ios-glass flex items-center gap-1.5 overflow-x-auto rounded-[20px] p-1.5 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.65)]"
      >
        {sections.map((section) => {
          const isActive = activeTab === section.id;
          return (
            <motion.button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelectSection(section.id)}
              className={`relative flex-1 min-w-fit min-h-[40px] inline-flex items-center justify-center gap-2 rounded-[14px] px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55] ${
                isActive ? 'text-white' : 'text-[#AEAEB8] hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="ios-section-switcher-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className={`absolute inset-0 rounded-[14px] shadow-md ${
                    section.id === 'membership'
                      ? 'bg-gradient-to-r from-[#FF2D55] to-amber-500 shadow-[#FF2D55]/30'
                      : section.id === 'live'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 shadow-emerald-500/25'
                        : 'bg-[#FF2D55] shadow-[#FF2D55]/30'
                  }`}
                />
              )}

              <span className="relative z-10 flex items-center">
                {section.renderIcon(isActive)}
              </span>

              <span className="relative z-10">{section.label}</span>

              {section.badge && (
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                    isActive
                      ? 'bg-black/25 text-white'
                      : section.badgeTone === 'live'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : section.badgeTone === 'vip'
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-white/10 text-[#E5E5EA]'
                  }`}
                >
                  {section.badge}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
