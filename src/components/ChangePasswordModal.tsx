import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { motion } from 'motion/react';

interface ChangePasswordModalProps {
  userEmail: string;
  onClose: () => void;
  onSubmit: (payload: { currentPassword: string; newPassword: string }) => Promise<void>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  userEmail,
  onClose,
  onSubmit,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      await onSubmit({ currentPassword, newPassword });
      setSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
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
      aria-labelledby="change-pw-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="ios-glass relative w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 pb-8 sm:pb-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close password reset"
          className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF2D55] mb-1.5">
          <KeyRound className="h-4 w-4" />
          <span>Account Security</span>
        </div>
        <h2 id="change-pw-title" className="font-display text-2xl font-semibold text-[#F5F5F7]">
          Reset Your Password
        </h2>
        <p className="mt-1 text-xs text-[#9A9AA4]">
          Updating password for <strong className="text-[#F5F5F7]">{userEmail}</strong>
        </p>

        {success ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300 leading-relaxed">
              Your account password has been updated. Please use your new password the next time you sign in.
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="cp-current" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                Current Password
              </label>
              <input
                id="cp-current"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cp-new" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                New Password (min 6 characters)
              </label>
              <input
                id="cp-new"
                type="password"
                required
                minLength={6}
                maxLength={100}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cp-confirm" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="cp-confirm"
                type="password"
                required
                minLength={6}
                maxLength={100}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-2xl bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
            >
              {loading ? 'Updating Password...' : 'Save New Password'}
            </motion.button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
};
