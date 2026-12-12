import React from 'react';
import {
  BadgeIndianRupee,
  Coins,
  Compass,
  IndianRupee,
  LifeBuoy,
  MessageCircle,
  MessagesSquare,
  PhoneCall,
  PhoneIncoming,
  Radio,
  ShieldCheck,
  Sparkles,
  Wallet,
  Wifi,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ActiveTab } from './TopBar';

interface BottomTabBarProps {
  isHostAccount: boolean;
  activeTab: ActiveTab;
  ownerMode: boolean;
  unreadChatsCount?: number;
  onSelectTab: (tab: ActiveTab) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  isHostAccount,
  activeTab,
  ownerMode,
  unreadChatsCount = 0,
  onSelectTab,
}) => {
  const items: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    activeIcon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = isHostAccount
    ? [
        { id: 'desk', label: 'Desk', icon: Radio, activeIcon: Wifi },
        { id: 'chats', label: 'Chats', icon: MessageCircle, activeIcon: MessagesSquare },
        { id: 'earnings', label: 'Earnings', icon: IndianRupee, activeIcon: BadgeIndianRupee },
        { id: 'calls', label: 'Calls', icon: PhoneCall, activeIcon: PhoneIncoming },
        { id: 'safety', label: 'Support', icon: LifeBuoy, activeIcon: ShieldCheck },
      ]
    : [
        { id: 'discover', label: 'Discover', icon: Compass, activeIcon: Sparkles },
        { id: 'chats', label: 'Chats', icon: MessageCircle, activeIcon: MessagesSquare },
        { id: 'wallet', label: 'Wallet', icon: Wallet, activeIcon: Coins },
        { id: 'calls', label: 'Calls', icon: PhoneCall, activeIcon: PhoneIncoming },
        { id: 'safety', label: 'Support', icon: LifeBuoy, activeIcon: ShieldCheck },
      ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="pointer-events-none fixed bottom-2.5 inset-x-0 z-40 px-3 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="pointer-events-auto ios-glass mx-auto grid h-[60px] max-w-[540px] grid-cols-5 items-center rounded-[28px] px-1.5 shadow-[0_24px_52px_-14px_rgba(0,0,0,0.75)]">
        {items.map((item) => {
          const Icon = item.icon;
          const ActiveIcon = item.activeIcon;
          const isDiscoverySection =
            item.id === 'discover' &&
            (activeTab === 'discover' ||
              activeTab === 'live' ||
              activeTab === 'verified' ||
              activeTab === 'membership');
          const isActive = !ownerMode && (activeTab === item.id || isDiscoverySection);
          return (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.88 }}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[22px] px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55]"
            >
              {isActive && (
                <motion.span
                  layoutId="ios-bottom-tab-indicator"
                  transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                  className="absolute inset-x-1 inset-y-1 rounded-[22px] bg-gradient-to-b from-[#FF2D55]/30 to-[#FF2D55]/14 border border-white/25 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.42),0_0_24px_-6px_rgba(255,45,85,0.65)]"
                />
              )}

              <div className="relative z-10 flex h-6 w-6 items-center justify-center">
                {isActive && (
                  <motion.span
                    key={`${item.id}-pulse`}
                    initial={{ scale: 0.5, opacity: 0.65 }}
                    animate={{ scale: 1.7, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[#FF2D55]/40"
                  />
                )}

                {item.id === 'chats' && unreadChatsCount > 0 && (
                  <span className="absolute -right-2 -top-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF2D55] px-1 text-[9.5px] font-bold text-white tabular-nums">
                    {unreadChatsCount > 9 ? '9+' : unreadChatsCount}
                  </span>
                )}

                <AnimatePresence mode="popLayout" initial={false}>
                  {isActive ? (
                    <motion.span
                      key={`${item.id}-active`}
                      initial={{ opacity: 0, scale: 0.45, rotate: -18, y: 4 }}
                      animate={{ opacity: 1, scale: 1.14, rotate: 0, y: -1 }}
                      exit={{ opacity: 0, scale: 0.55, rotate: 14, y: -3 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                      className="flex items-center justify-center text-[#FF2D55] drop-shadow-[0_0_8px_rgba(255,45,85,0.55)]"
                    >
                      <ActiveIcon className="h-5 w-5" strokeWidth={2.25} />
                    </motion.span>
                  ) : (
                    <motion.span
                      key={`${item.id}-idle`}
                      initial={{ opacity: 0, scale: 0.65, rotate: 10 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.55, rotate: -10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center justify-center text-[#9A9AA4]"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.85} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <motion.span
                animate={{
                  y: isActive ? 0 : 0.5,
                  opacity: isActive ? 1 : 0.85,
                }}
                transition={{ duration: 0.16 }}
                className={`relative z-10 text-[10.5px] leading-none whitespace-nowrap ${
                  isActive ? 'font-semibold text-[#F5F5F7]' : 'font-medium text-[#9A9AA4]'
                }`}
              >
                {item.label}
              </motion.span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
