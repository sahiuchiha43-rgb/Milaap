import React, { useState } from 'react';
import { ArrowUpRight, ExternalLink, LogOut } from 'lucide-react';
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
      <section className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#16141B] p-8 text-center">
          <h1 className="font-display text-3xl font-semibold text-[#F4F1EC]">
            Host Earnings & Payouts
          </h1>
          <p className="mt-3 text-sm text-[#A8A29E]">
            Sign in with your Host account to track earned coins, review your {hostSharePercent}% creator split, and request UPI or Bank payouts.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-lg bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C]"
          >
            Host Sign In
          </button>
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
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <p className="text-xs text-[#A8A29E] mb-2">
            Creator Payouts · {hostSharePercent}% Revenue Share
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
            {user.coinBalance.toLocaleString()} Coins Withdrawable
          </h1>
          <p className="mt-2 text-sm text-[#A8A29E] max-w-2xl">
            Every minute a Viewer calls you, {hostSharePercent}% of the billed coins are credited directly here (1 Coin = ₹{coinToInr.toFixed(2)} payout value). Request settlement via UPI or Bank transfer anytime after {minPayoutCoins} coins.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Summary strip */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs text-[#A8A29E]">Available Balance</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#F4F1EC] tabular-nums">
            {user.coinBalance.toLocaleString()} Coins (₹{Math.round(user.coinBalance * coinToInr)})
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A8A29E]">Lifetime Host Earnings</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {(myHostProfile?.totalEarnedCoins || 0).toLocaleString()} Coins
          </p>
        </div>
        <div>
          <p className="text-xs text-[#A8A29E]">Completed Calls</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#F4F1EC] tabular-nums">
            {myHostProfile?.totalCalls || 0}
          </p>
        </div>
      </div>

      {notice && (
        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl border border-white/10 bg-[#16141B] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#F4F1EC]">
            Request UPI / Bank Payout
          </h2>
          <p className="text-xs text-[#A8A29E]">
            Minimum withdrawal is {minPayoutCoins} coins (₹{Math.round(minPayoutCoins * coinToInr)}).
          </p>

          <div>
            <span className="block text-xs font-medium text-[#E5E0D8] mb-2">
              Payout Method
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod('upi')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  method === 'upi'
                    ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                    : 'border-white/10 bg-[#0D0C10] text-[#A8A29E]'
                }`}
              >
                UPI Transfer
              </button>
              <button
                type="button"
                onClick={() => setMethod('bank')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  method === 'bank'
                    ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                    : 'border-white/10 bg-[#0D0C10] text-[#A8A29E]'
                }`}
              >
                Bank Account
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="payout-dest" className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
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
              className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] placeholder:text-[#6B6661] focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="payout-coins" className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
              Coins to Withdraw
            </label>
            <input
              id="payout-coins"
              type="number"
              min={minPayoutCoins}
              max={Math.max(minPayoutCoins, user.coinBalance)}
              value={amountCoins}
              onChange={(e) => setAmountCoins(Number(e.target.value))}
              className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 font-mono text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none tabular-nums"
            />
            <p className="mt-1.5 font-mono text-xs text-emerald-400 tabular-nums">
              Estimated Payout: ₹{estimatedInr.toLocaleString()}
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting || user.coinBalance < minPayoutCoins}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50 transition-colors"
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Payout Request'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F1EC] mb-4">
              Payout Requests
            </h2>
            {payouts.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#16141B] p-6 text-xs text-[#A8A29E]">
                No withdrawal requests submitted yet. Once you earn {minPayoutCoins}+ coins from calls, submit a request on the left.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A8A29E]">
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
                        <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-[#F4F1EC]">
                          {p.method.toUpperCase()} · {p.destination}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-[#F4F1EC] tabular-nums">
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
            <h2 className="font-display text-xl font-semibold text-[#F4F1EC] mb-4">
              Recent Earnings Ledger
            </h2>
            {transactions.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#16141B] p-6 text-xs text-[#A8A29E]">
                Earnings from completed audio and video calls will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A8A29E]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Activity</th>
                      <th className="px-4 py-3 font-medium text-right">Coins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F4F1EC]">{tx.description}</td>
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
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#16141B] p-5">
        <div className="flex items-center gap-3">
          <TelegramIcon className="h-9 w-9 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#F4F1EC]">
              Host Payout or Verification Support
            </p>
            <p className="text-xs text-[#A8A29E]">
              Direct chat with @{TELEGRAM_SUPPORT_HANDLE} on Telegram
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors"
            >
              Write Message
            </button>
          )}
          <a
            href={TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0088CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077B5] transition-colors whitespace-nowrap"
          >
            <span>Open Telegram</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};
