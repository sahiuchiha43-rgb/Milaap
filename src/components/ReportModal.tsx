import React, { useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { HostProfile } from '../types';

interface ReportModalProps {
  host: HostProfile;
  onClose: () => void;
  onSubmit: (payload: {
    targetHostId: string;
    reason: string;
    details: string;
  }) => Promise<void>;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  host,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState('Inappropriate conduct');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        targetHostId: host.id,
        reason,
        details,
      });
      onClose();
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
          aria-label="Close report dialog"
          className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
          Report {host.displayName}
        </h2>
        <p className="mt-1 text-xs text-[#9A9AA4]">
          Our trust & safety team reviews every submission promptly.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="rep-reason" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Reason
            </label>
            <select
              id="rep-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
            >
              <option>Inappropriate conduct</option>
              <option>Misleading profile information</option>
              <option>Off-platform payment solicitation</option>
              <option>Audio/Video abuse</option>
            </select>
          </div>

          <div>
            <label htmlFor="rep-details" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Details
            </label>
            <textarea
              id="rep-details"
              rows={3}
              required
              maxLength={400}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Briefly describe what happened..."
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: 0.97 }}
            className="w-full min-h-[44px] rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Safety Report'}
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  );
};
