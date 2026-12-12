import React, { useState } from 'react';
import { CalendarClock, PhoneCall } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CallbackRequest, CallRecord, PublicUser } from '../types';
import { CallbacksView } from './CallbacksView';
import { CallHistoryView } from './CallHistoryView';

interface CallsHubViewProps {
  portal: 'viewer' | 'host';
  user: PublicUser | null;
  callbacks: CallbackRequest[];
  calls: CallRecord[];
  onOpenAuth: () => void;
}

export const CallsHubView: React.FC<CallsHubViewProps> = ({
  portal,
  user,
  callbacks,
  calls,
  onOpenAuth,
}) => {
  const [subTab, setSubTab] = useState<'callbacks' | 'history'>('callbacks');

  return (
    <div className="mx-auto max-w-[1280px]">
      <div className="px-5 sm:px-6 pt-6 flex items-center justify-between gap-4">
        <div className="ios-glass-control inline-flex items-center gap-1 rounded-[18px] p-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setSubTab('callbacks')}
            className={`relative inline-flex min-h-[38px] items-center gap-1.5 rounded-[14px] px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'callbacks' ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            {subTab === 'callbacks' && (
              <motion.span
                layoutId="calls-subtab-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className="absolute inset-0 rounded-[14px] bg-[#FF2D55] shadow-md shadow-[#FF2D55]/30"
              />
            )}
            <CalendarClock className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">Callbacks ({callbacks.length})</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setSubTab('history')}
            className={`relative inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'history' ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            {subTab === 'history' && (
              <motion.span
                layoutId="calls-subtab-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-[#FF2D55]"
              />
            )}
            <PhoneCall className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">Call History ({calls.length})</span>
          </motion.button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {subTab === 'callbacks' ? (
          <motion.div
            key="sub-callbacks"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <CallbacksView
              portal={portal}
              user={user}
              callbacks={callbacks}
              onOpenAuth={onOpenAuth}
            />
          </motion.div>
        ) : (
          <motion.div
            key="sub-history"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <CallHistoryView user={user} calls={calls} onOpenAuth={onOpenAuth} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
