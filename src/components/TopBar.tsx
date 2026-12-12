import React from 'react';
import { Coins, LogIn, Moon, Power, Radio, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HostProfile, PublicUser } from '../types';
import { TelegramIcon } from './TelegramSupportModal';

export type ViewerTab =
  | 'discover'
  | 'live'
  | 'verified'
  | 'membership'
  | 'chats'
  | 'wallet'
  | 'calls'
  | 'safety';
export type HostTab = 'desk' | 'chats' | 'earnings' | 'calls' | 'safety';
export type ActiveTab = ViewerTab | HostTab;

interface TopBarProps {
  isHostAccount: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  user: PublicUser | null;
  myHostProfile: HostProfile | null;
  onOpenAuth: () => void;
  onToggleHostOnline: () => void;
  onOpenSupport: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  isHostAccount,
  onSelectTab,
  user,
  myHostProfile,
  onOpenAuth,
  onToggleHostOnline,
  onOpenSupport,
  theme,
  onToggleTheme,
}) => {
  const renderPrimaryAction = () => {
    if (!user) {
      return (
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onOpenAuth}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#E11D48] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Sign In</span>
        </motion.button>
      );
    }

    if (isHostAccount && myHostProfile) {
      return (
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onToggleHostOnline}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            myHostProfile.isOnline
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-[#FF2D55] hover:bg-[#E11D48]'
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {myHostProfile.isOnline ? (
              <motion.span
                key="online-icon"
                initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.5, rotate: 20 }}
                transition={{ type: 'spring', stiffness: 500, damping: 26 }}
                className="flex items-center"
              >
                <Radio className="h-3.5 w-3.5 animate-pulse" />
              </motion.span>
            ) : (
              <motion.span
                key="offline-icon"
                initial={{ opacity: 0, scale: 0.5, rotate: 20 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.5, rotate: -20 }}
                transition={{ type: 'spring', stiffness: 500, damping: 26 }}
                className="flex items-center"
              >
                <Power className="h-3.5 w-3.5" />
              </motion.span>
            )}
          </AnimatePresence>
          <span>{myHostProfile.isOnline ? 'Live Online' : 'Go Online'}</span>
        </motion.button>
      );
    }

    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={() => onSelectTab('wallet')}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E11D48] whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <motion.span
          key={user.coinBalance}
          initial={{ scale: 0.7, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 22 }}
          className="flex items-center"
        >
          <Coins className="h-3.5 w-3.5" />
        </motion.span>
        <span>{user.coinBalance.toLocaleString()} Coins</span>
      </motion.button>
    );
  };

  return (
    <header className="sticky top-0 z-30 h-[56px] border-b border-white/[0.15] bg-[#0B0B10]/60 backdrop-blur-3xl backdrop-saturate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_30px_-18px_rgba(0,0,0,0.75)] transition-colors duration-200">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-6">
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelectTab(isHostAccount ? 'desk' : 'discover')}
          className="font-display text-[22px] font-bold tracking-[-0.035em] text-[#F5F5F7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55] rounded-lg"
        >
          Milaap
        </motion.button>

        <div className="flex items-center gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={onOpenSupport}
            aria-label="Telegram Support @Milaapsupport"
            title="Telegram Support (@Milaapsupport)"
            className="ios-glass-control flex h-10 w-10 items-center justify-center rounded-[14px] hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <TelegramIcon className="h-5 w-5" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
            title={theme === 'dark' ? 'iOS Light Glass' : 'iOS Dark Glass'}
            className="ios-glass-control flex h-10 w-10 items-center justify-center rounded-[14px] text-[#F5F5F7] hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2D55]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span
                  key="moon-icon"
                  initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 25 }}
                  className="flex items-center justify-center"
                >
                  <Moon className="h-4 w-4 text-sky-300" />
                </motion.span>
              ) : (
                <motion.span
                  key="sun-icon"
                  initial={{ opacity: 0, rotate: 45, scale: 0.6 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 25 }}
                  className="flex items-center justify-center"
                >
                  <Sun className="h-4 w-4 text-amber-500" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {renderPrimaryAction()}
        </div>
      </div>
    </header>
  );
};
