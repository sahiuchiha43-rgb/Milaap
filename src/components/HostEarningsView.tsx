import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, ExternalLink, KeyRound, LogOut } from 'lucide-react';
import {
  HostProfile,
  PayoutRequest,
  PlatformSettings,
  PublicUser,
  WalletTransaction,
} from '../types';
import {
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  TelegramIcon,
} from './TelegramSupportModal';

interface HostEarningsViewProps {
  user: PublicUser | null;
  myHostProfile: HostProfile | null;
  settings: PlatformSettings | null;
  payouts: PayoutRequest[];
  transactions: WalletTransaction[];
  onOpenAuth: () => void;
  onRequestPayout: (payload: {
    amountCoins: number;
    method: 'upi' | 'bank';
    destination: string;
  }) => Promise<void>;
  onSignOut: () => void;
  onOpenSupport?: () => void;
  onOpenChangePassword?: () => void;
}

export const HostEarningsView: React.FC<HostEarningsViewProps> = ({
  user,
  myHostProfile,
  settings,
  payouts,
  transactions,
  onOpenAuth,
  onRequestPayout,
  onSignOut,
  onOpenSupport,
  onOpenChangePassword,
}) => {
  const hostSharePercent = settings?.hostSharePercent ?? 75;
  const coinToInr = settings?.coinToInrPayoutRate ?? 0.6;
  const minPayoutCoins = settings?.minPayoutCoins ?? 100;

  const [amountCoins, setAmountCoins] = useState(minPayoutCoins);
  const [method, setMethod] = useState<'upi' | 'bank'>('upi');
  const [destination, setDestination] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-14">
        <div className="mx-auto max-w-xl rounded-[28px] ios-glass p-8 text-center">
          <h1 className="font-display text-3xl font-semibold text-[#F5F5F7]">
            Host Earnings & Payouts
          </h1>
          <p className="mt-3 text-sm text-[#9A9AA4]">
            Sign in with your Host account to track earned coins, review your {hostSharePercent}% creator split, and request UPI or Bank payouts.
          </p>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-2xl bg-[#FF2D55] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] shadow-lg shadow-[#FF2D55]/25"
          >
            Host Sign In
          </motion.button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setSubmitting(true);
    try {
      await onRequestPayout({
        amountCoins: Number(amountCoins),
        method,
        destination,
      });
      setNotice(
        `Payout request submitted for ${amountCoins} coins (₹${Math.round(amountCoins * coinToInr)}).`
      );
      setDestination('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payout request.');
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedInr = Math.round((Number(amountCoins) || 0) * coinToInr);

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-8">
      <div className="relative overflow-hidden rounded-[28px] ios-glass p-6 sm:p-7">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
          <div className="ios-liquid-sheen absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
        </div>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#FF2D55] mb-2">
              Creator Payouts · {hostSharePercent}% Revenue Share
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F7]">
              {user.coinBalance.toLocaleString()} Coins Withdrawable
            </h1>
            <p className="mt-2 text-sm text-[#9A9AA4] max-w-2xl">
              Every minute a Viewer calls you, {hostSharePercent}% of the billed coins are credited directly here (1 Coin = ₹{coinToInr.toFixed(2)} payout value). Request settlement via UPI or Bank transfer anytime after {minPayoutCoins} coins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenChangePassword && (
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Reset Password</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary strip */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ios-glass ios-glass-interactive rounded-[22px] p-5">
          <p className="text-xs text-[#9A9AA4]">Available Balance</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#F5F5F7] tabular-nums">
            {user.coinBalance.toLocaleString()} Coins (₹{Math.round(user.coinBalance * coinToInr)})
          </p>
        </div>
        <div className="ios-glass ios-glass-interactive rounded-[22px] p-5">
          <p className="text-xs text-[#9A9AA4]">Lifetime Host Earnings</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {(myHostProfile?.totalEarnedCoins || 0).toLocaleString()} Coins
          </p>
        </div>
        <div className="ios-glass ios-glass-interactive rounded-[22px] p-5">
          <p className="text-xs text-[#9A9AA4]">Completed Calls</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#F5F5F7] tabular-nums">
            {myHostProfile?.totalCalls || 0}
          </p>
        </div>
      </div>

      {notice && (
        <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-[26px] ios-glass p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
            Request UPI / Bank Payout
          </h2>
          <p className="text-xs text-[#9A9AA4]">
            Minimum withdrawal is {minPayoutCoins} coins (₹{Math.round(minPayoutCoins * coinToInr)}).
          </p>

          <div>
            <span className="block text-xs font-medium text-[#E5E5EA] mb-2">
              Payout Method
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod('upi')}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  method === 'upi'
                    ? 'border-[#FF2D55] bg-[#FF2D55]/20 text-[#F5F5F7]'
                    : 'border-white/10 bg-black/25 text-[#9A9AA4]'
                }`}
              >
                UPI Transfer
              </button>
              <button
                type="button"
                onClick={() => setMethod('bank')}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  method === 'bank'
                    ? 'border-[#FF2D55] bg-[#FF2D55]/20 text-[#F5F5F7]'
                    : 'border-white/10 bg-black/25 text-[#9A9AA4]'
                }`}
              >
                Bank Account
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="payout-dest" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              {method === 'upi' ? 'Your UPI ID' : 'Bank Account No. & IFSC'}
            </label>
            <input
              id="payout-dest"
              type="text"
              required
              minLength={4}
              maxLength={100}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={
                method === 'upi' ? 'e.g. ananya@okicici' : 'e.g. 1234567890 · HDFC0001234'
              }
              className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="payout-coins" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Coins to Withdraw
            </label>
            <input
              id="payout-coins"
              type="number"
              min={minPayoutCoins}
              max={Math.max(minPayoutCoins, user.coinBalance)}
              value={amountCoins}
              onChange={(e) => setAmountCoins(Number(e.target.value))}
              className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none tabular-nums"
            />
            <p className="mt-1.5 font-mono text-xs text-emerald-400 tabular-nums">
              Estimated Payout: ₹{estimatedInr.toLocaleString()}
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={submitting || user.coinBalance < minPayoutCoins}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF2D55] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50 transition-colors shadow-lg shadow-[#FF2D55]/25"
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Payout Request'}</span>
          </motion.button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F5F7] mb-4">
              Payout Requests
            </h2>
            {payouts.length === 0 ? (
              <div className="rounded-[24px] ios-glass p-6 text-xs text-[#9A9AA4]">
                No withdrawal requests submitted yet. Once you earn {minPayoutCoins}+ coins from calls, submit a request on the left.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[24px] ios-glass">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#9A9AA4]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Destination</th>
                      <th className="px-4 py-3 font-medium text-right">Coins</th>
                      <th className="px-4 py-3 font-medium text-right">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-[#F5F5F7]">
                          {p.method.toUpperCase()} · {p.destination}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-[#F5F5F7] tabular-nums">
                          {p.amountCoins}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-emerald-400 tabular-nums">
                          ₹{p.amountInr}
                        </td>
                        <td className="px-4 py-3 capitalize text-amber-300">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F5F7] mb-4">
              Recent Earnings Ledger
            </h2>
            {transactions.length === 0 ? (
              <div className="rounded-[24px] ios-glass p-6 text-xs text-[#9A9AA4]">
                Earnings from completed audio and video calls will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[24px] ios-glass">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#9A9AA4]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Activity</th>
                      <th className="px-4 py-3 font-medium text-right">Coins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F5F5F7]">{tx.description}</td>
                        <td
                          className={`px-4 py-3 font-mono font-semibold text-right tabular-nums ${
                            tx.amountCoins >= 0 ? 'text-emerald-400' : 'text-rose-300'
                          }`}
                        >
                          {tx.amountCoins >= 0 ? `+${tx.amountCoins}` : tx.amountCoins}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Host Support on Telegram */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[24px] ios-glass ios-glass-interactive p-5">
        <div className="flex items-center gap-3">
          <TelegramIcon className="h-9 w-9 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#F5F5F7]">
              Host Payout or Verification Support
            </p>
            <p className="text-xs text-[#9A9AA4]">
              Direct chat with @{TELEGRAM_SUPPORT_HANDLE} on Telegram
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
            >
              Write Message
            </button>
          )}
          <a
            href={TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0088CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077B5] transition-colors whitespace-nowrap"
          >
            <span>Open Telegram</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};
