import React, { useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { CallMode, HostProfile } from '../types';

interface CallbackModalProps {
  host: HostProfile;
  onClose: () => void;
  onSubmit: (payload: {
    hostId: string;
    mode: CallMode;
    preferredTime: string;
    note: string;
  }) => Promise<void>;
}

export const CallbackModal: React.FC<CallbackModalProps> = ({
  host,
  onClose,
  onSubmit,
}) => {
  const [mode, setMode] = useState<CallMode>(host.supportsVideo ? 'video' : 'audio');
  const [preferredTime, setPreferredTime] = useState('Tonight · 8:00 PM – 10:00 PM');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        hostId: host.id,
        mode,
        preferredTime,
        note,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="ios-glass relative w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 pb-8 sm:pb-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close callback request"
          className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-2xl font-semibold text-[#F5F5F7]">
          Request Callback from {host.displayName}
        </h2>
        <p className="mt-1 text-xs text-[#9A9AA4]">
          {host.displayName} is not live on the line right now. Send a call slot request and she will see it in her Host Desk.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Call Mode
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('audio')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === 'audio'
                    ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                    : 'border-white/10 bg-black/35 text-[#9A9AA4]'
                }`}
              >
                Audio ({host.audioRatePerMin} coins/min)
              </button>
              {host.supportsVideo && (
                <button
                  type="button"
                  onClick={() => setMode('video')}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'video'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                      : 'border-white/10 bg-black/35 text-[#9A9AA4]'
                  }`}
                >
                  Video ({host.videoRatePerMin} coins/min)
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="cb-time" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Preferred Window
            </label>
            <select
              id="cb-time"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
            >
              <option>Next 30 Minutes</option>
              <option>Tonight · 8:00 PM – 10:00 PM</option>
              <option>Tomorrow Morning · 10:00 AM – 12:00 PM</option>
              <option>Weekend Evening</option>
            </select>
          </div>

          <div>
            <label htmlFor="cb-note" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Topic or Note (optional)
            </label>
            <textarea
              id="cb-note"
              rows={2}
              maxLength={220}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Would love to practice spoken English or chat about travel"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: 0.97 }}
            className="w-full min-h-[44px] rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Sending Request...' : 'Send Callback Request'}
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  );
};
