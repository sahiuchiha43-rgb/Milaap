import React from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Headphones,
  Lock,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { PublicUser } from '../types';
import {
  buildTelegramSupportUrl,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  TelegramIcon,
} from './TelegramSupportModal';

interface SafetyViewProps {
  user: PublicUser | null;
  onOpenSupportModal: () => void;
}

const QUICK_HELP_ACTIONS = [
  {
    label: 'Coin / UPI Pending',
    desc: 'Share UTR for fast coin verification',
    topic: 'Coin Top-up / UPI Verification',
  },
  {
    label: 'Call / Audio Help',
    desc: 'Troubleshoot mic, video or connection',
    topic: 'Audio / Video Call Issue',
  },
  {
    label: 'Host Payouts & Verification',
    desc: 'Blue badge check or withdrawal help',
    topic: 'Host Verification / Payouts',
  },
  {
    label: 'Report / Safety Help',
    desc: 'Urgent abuse report or block review',
    topic: 'Safety & Account Help',
  },
];

export const SafetyView: React.FC<SafetyViewProps> = ({ user, onOpenSupportModal }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(`@${TELEGRAM_SUPPORT_HANDLE}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Direct Telegram Support Desk */}
      <div
        data-keep-dark="true"
        className="relative overflow-hidden rounded-[28px] border border-sky-400/25 bg-gradient-to-br from-[#0E1E2E] via-[#121624] to-[#171224] p-6 sm:p-8 shadow-2xl"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Headphones className="h-4 w-4" />
              <span>24×7 Official Support Desk</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <TelegramIcon className="h-9 w-9 shrink-0" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Telegram Support · @{TELEGRAM_SUPPORT_HANDLE}
              </h1>
            </div>
            <p className="mt-2.5 text-sm text-white/80 leading-relaxed">
              Kisi bhi coin recharge, UPI verification, call issue, ya account madad ke liye direct humare official Telegram support par chat karein.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <motion.a
              whileTap={{ scale: 0.96 }}
              href={TELEGRAM_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#0088CC] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#0088CC]/30 hover:bg-[#0077B5] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Open Telegram Chat</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-85" />
            </motion.a>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onOpenSupportModal}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <span>Write Issue First</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleCopy}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border border-white/15 bg-black/25 px-3.5 py-2.5 text-xs font-medium text-white/90 hover:bg-black/40 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? 'Copied!' : `@${TELEGRAM_SUPPORT_HANDLE}`}</span>
            </motion.button>
          </div>
        </div>

        {/* 1-Tap Direct Issue Shortcuts */}
        <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-white/10 pt-5">
          {QUICK_HELP_ACTIONS.map((item) => (
            <a
              key={item.topic}
              href={buildTelegramSupportUrl(item.topic, '', user)}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-white/12 bg-white/[0.06] p-3.5 hover:bg-white/[0.12] hover:border-sky-400/40 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{item.label}</span>
                <ExternalLink className="h-3.5 w-3.5 text-sky-300 opacity-75 group-hover:opacity-100 shrink-0" />
              </div>
              <p className="mt-1 text-[11px] text-white/70">{item.desc}</p>
            </a>
          ))}
        </div>
      </div>

      {/* Community Standards */}
      <div>
        <div className="border-b border-white/10 pb-6">
          <p className="text-xs text-[#9A9AA4] mb-1.5">Community Standards &amp; Privacy</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F7]">
            Safety &amp; Respectful Conduct
          </h2>
          <p className="mt-2 text-sm text-[#9A9AA4] max-w-2xl">
            Milaap is built around consent, mutual respect, and transparent per-minute billing. Every audio and video call includes instant one-tap disconnect and reporting controls.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="ios-glass rounded-[24px] p-6">
            <ShieldCheck className="h-6 w-6 text-[#FF2D55] mb-4" />
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
              18+ Respectful Conversation Only
            </h3>
            <p className="mt-2 text-sm text-[#9A9AA4] leading-relaxed">
              Harassment, non-consensual behavior, abusive language, or off-platform solicitation is strictly prohibited. Hosts may end any call immediately without penalty.
            </p>
          </div>

          <div className="ios-glass rounded-[24px] p-6">
            <Lock className="h-6 w-6 text-[#FF2D55] mb-4" />
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
              Encrypted Peer-to-Peer Streams
            </h3>
            <p className="mt-2 text-sm text-[#9A9AA4] leading-relaxed">
              Live audio and video media flows directly between participants over encrypted WebRTC channels. Milaap does not store or record your private call streams.
            </p>
          </div>

          <div className="ios-glass rounded-[24px] p-6">
            <UserCheck className="h-6 w-6 text-[#FF2D55] mb-4" />
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
              Transparent Coin Metering
            </h3>
            <p className="mt-2 text-sm text-[#9A9AA4] leading-relaxed">
              Callers see exact per-minute coin rates before dialing and a live elapsed timer during the call. Calls automatically conclude if wallet coins reach zero.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
