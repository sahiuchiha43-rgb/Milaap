import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Headphones, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { PublicUser } from '../types';

export const TELEGRAM_SUPPORT_HANDLE = 'Milaapsupport';
export const TELEGRAM_SUPPORT_URL = `https://t.me/${TELEGRAM_SUPPORT_HANDLE}`;

export function buildTelegramSupportUrl(
  topic: string,
  customNote: string,
  user: PublicUser | null
): string {
  const parts: string[] = [];
  parts.push(`Hi Milaap Support (@${TELEGRAM_SUPPORT_HANDLE}),`);
  if (topic) parts.push(`Topic: ${topic}`);
  if (user) {
    parts.push(`Account: ${user.name} (${user.email})`);
  }
  if (customNote.trim()) {
    parts.push(`Details: ${customNote.trim()}`);
  }
  const text = encodeURIComponent(parts.join('\n'));
  return `${TELEGRAM_SUPPORT_URL}?text=${text}`;
}

export const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="tg-brand-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="11" fill="url(#tg-brand-grad)" />
    <path
      d="M17.2 7.4L6.3 11.6c-.74.3-.73.72-.14.9l2.8.87 6.48-4.08c.31-.19.59-.09.36.12l-5.25 4.74-.2 2.95c.29 0 .42-.13.58-.29l1.4-1.35 2.9 2.14c.54.3.92.14 1.05-.5l1.91-8.98c.2-.79-.3-1.15-.99-.82z"
      fill="#FFFFFF"
    />
  </svg>
);

interface TelegramSupportModalProps {
  user: PublicUser | null;
  onClose: () => void;
}

const SUPPORT_TOPICS = [
  'Coin Top-up / UPI Verification',
  'Audio / Video Call Issue',
  'Host Verification / Payouts',
  'Safety & Account Help',
];

export const TelegramSupportModal: React.FC<TelegramSupportModalProps> = ({
  user,
  onClose,
}) => {
  const [selectedTopic, setSelectedTopic] = useState(SUPPORT_TOPICS[0]);
  const [customNote, setCustomNote] = useState('');
  const [copied, setCopied] = useState(false);

  const directChatUrl = buildTelegramSupportUrl(selectedTopic, customNote, user);

  const handleCopyHandle = () => {
    navigator.clipboard?.writeText(`@${TELEGRAM_SUPPORT_HANDLE}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Milaap Telegram Support"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="ios-glass w-full max-w-lg rounded-[28px] p-6 sm:p-7 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <TelegramIcon className="h-10 w-10 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F5F7]">
                24×7 Telegram Support
              </h2>
              <p className="text-xs text-[#9A9AA4]">
                Direct chat with official Milaap Help Desk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Official Handle Card */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Headphones className="h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <p className="text-[11px] text-[#9A9AA4]">Official Telegram ID</p>
              <p className="font-mono text-sm font-semibold text-[#F5F5F7]">
                @{TELEGRAM_SUPPORT_HANDLE}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={handleCopyHandle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copied!' : 'Copy ID'}</span>
          </motion.button>
        </div>

        {/* Quick Issue Selector */}
        <div className="mt-5">
          <p className="text-xs font-medium text-[#E5E5EA] mb-2">
            Select Help Topic (Optional)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUPPORT_TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-sky-400/50 bg-sky-500/15 text-[#F5F5F7]'
                      : 'border-white/10 bg-white/[0.03] text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note */}
        <div className="mt-4">
          <label
            htmlFor="tg-support-note"
            className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
          >
            Message / UTR ID / Issue Details (Pre-filled in Telegram)
          </label>
          <textarea
            id="tg-support-note"
            rows={2}
            maxLength={300}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. Paid ₹99 via UPI, UTR 4321..., please verify coins"
            className="w-full rounded-2xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-sky-400 focus:outline-none"
          />
        </div>

        {/* Direct Telegram Chat CTAs */}
        <div className="mt-5 space-y-2.5">
          <a
            href={directChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-[#0088CC] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0088CC]/30 hover:bg-[#0077B5] transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Open Direct Chat on Telegram</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-85" />
          </a>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#9A9AA4]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Instant redirect to t.me/{TELEGRAM_SUPPORT_HANDLE}
            </span>
            <a
              href={TELEGRAM_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-400 hover:underline"
            >
              Open blank chat →
            </a>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
