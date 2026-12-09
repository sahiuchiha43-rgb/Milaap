import React, { useState } from 'react';
import { Check, Copy, LogOut, Plus, QrCode, X } from 'lucide-react';
import {
  CoinPack,
  CoinPaymentRequest,
  PlatformSettings,
  PublicUser,
  WalletTransaction,
} from '../types';
import { UpiQrCode } from './UpiQrCode';

interface WalletViewProps {
  user: PublicUser | null;
  coinPacks: CoinPack[];
  settings: PlatformSettings | null;
  paymentRequests: CoinPaymentRequest[];
  transactions: WalletTransaction[];
  onOpenAuth: () => void;
  onTopUp: (packId: string) => Promise<void>;
  onSubmitUpiPayment: (payload: {
    packId: string;
    utr: string;
    note: string;
  }) => Promise<void>;
  onSignOut: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  user,
  coinPacks,
  settings,
  paymentRequests,
  transactions,
  onOpenAuth,
  onTopUp,
  onSubmitUpiPayment,
  onSignOut,
}) => {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [selectedUpiPack, setSelectedUpiPack] = useState<CoinPack | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [payerNote, setPayerNote] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upiModeActive = Boolean(
    settings?.upiPaymentsEnabled &&
      (settings.upiId.trim().length > 0 || settings.scannerImageDataUrl)
  );

  const handleBuyPack = async (pack: CoinPack) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setNotice(null);
    setError(null);

    if (upiModeActive) {
      setSelectedUpiPack(pack);
      setUtrInput('');
      setPayerNote('');
      return;
    }

    setLoadingPackId(pack.id);
    try {
      await onTopUp(pack.id);
      setNotice(
        `Added ${(pack.coins + pack.bonusCoins).toLocaleString()} coins to your wallet (${pack.label}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete top-up.');
    } finally {
      setLoadingPackId(null);
    }
  };

  const handleCopyUpi = () => {
    if (!settings?.upiId) return;
    navigator.clipboard?.writeText(settings.upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUpiPack) return;
    setSubmittingUtr(true);
    setError(null);
    setNotice(null);
    try {
      await onSubmitUpiPayment({
        packId: selectedUpiPack.id,
        utr: utrInput.trim(),
        note: payerNote.trim(),
      });
      setNotice(
        `UTR "${utrInput.trim()}" submitted for ${selectedUpiPack.label} (₹${selectedUpiPack.priceInr}). Coins will be credited once verified by Owner.`
      );
      setSelectedUpiPack(null);
      setUtrInput('');
      setPayerNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment reference.');
    } finally {
      setSubmittingUtr(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <p className="text-xs text-[#A8A29E] mb-2">Wallet & Coin Packs</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
            {user ? `${user.coinBalance.toLocaleString()} Coins Available` : 'Coin Wallet'}
          </h1>
          <p className="mt-2 text-sm text-[#A8A29E] max-w-xl">
            {user
              ? `Signed in as ${user.name} (${user.email}). Coins are billed per minute at each creator's listed rate.`
              : 'Sign in to check your coin balance, recharge packs, and view your call ledger.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors"
            >
              Sign In to Recharge
            </button>
          )}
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

      {/* Selected UPI & QR Scanner Payment Drawer */}
      {upiModeActive && selectedUpiPack && settings && (
        <div className="mt-8 rounded-2xl border border-[#E11D48]/40 bg-[#16141B] p-6">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                <QrCode className="h-4 w-4" />
                <span>Pay via UPI / QR Scanner</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F1EC]">
                {selectedUpiPack.label} · ₹{selectedUpiPack.priceInr}
              </h2>
              <p className="mt-1 text-xs text-[#A8A29E]">
                Credits {(selectedUpiPack.coins + selectedUpiPack.bonusCoins).toLocaleString()} coins after Owner verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedUpiPack(null)}
              aria-label="Close UPI checkout"
              className="rounded-lg p-1.5 text-[#A8A29E] hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0D0C10] p-5 text-center">
              <UpiQrCode
                upiId={settings.upiId}
                payeeName={settings.payeeName}
                amountInr={selectedUpiPack.priceInr}
                note={`${selectedUpiPack.label} Coins`}
                scannerImageDataUrl={settings.scannerImageDataUrl}
                size={190}
              />
              {settings.upiId && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="font-mono text-xs text-[#F4F1EC]">{settings.upiId}</span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#F4F1EC] hover:bg-white/10"
                  >
                    {copiedUpi ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy UPI'}</span>
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleUpiSubmit} className="md:col-span-7 space-y-4">
              {settings.paymentNote && (
                <p className="rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-xs text-[#E5E0D8] leading-relaxed">
                  {settings.paymentNote}
                </p>
              )}

              <div>
                <label
                  htmlFor="upi-utr"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                >
                  UTR / UPI Transaction Reference ID
                </label>
                <input
                  id="upi-utr"
                  type="text"
                  required
                  minLength={6}
                  maxLength={60}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g. 432198765432"
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 font-mono text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="upi-note"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                >
                  Sender Name / Note (optional)
                </label>
                <input
                  id="upi-note"
                  type="text"
                  maxLength={160}
                  value={payerNote}
                  onChange={(e) => setPayerNote(e.target.value)}
                  placeholder="e.g. Paid via PhonePe"
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingUtr}
                className="w-full rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
              >
                {submittingUtr ? 'Submitting UTR...' : `Submit ₹${selectedUpiPack.priceInr} Payment for Verification`}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EC]">
            Select a Coin Pack
          </h2>
          <p className="text-xs text-[#A8A29E]">
            {upiModeActive
              ? 'UPI & QR Scanner Checkout · Verified by Platform Owner'
              : 'Preview recharge mode · Instant server wallet credit'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {coinPacks.map((pack) => {
            const totalCoins = pack.coins + pack.bonusCoins;
            const isLoading = loadingPackId === pack.id;
            return (
              <div
                key={pack.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#16141B] p-5"
              >
                <div>
                  <p className="text-xs text-[#A8A29E]">{pack.label}</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#F4F1EC] tabular-nums">
                    {totalCoins.toLocaleString()} Coins
                  </p>
                  {pack.bonusCoins > 0 ? (
                    <p className="mt-1 text-xs text-emerald-400 tabular-nums">
                      Includes +{pack.bonusCoins} bonus coins
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-[#A8A29E]">Standard rate</p>
                  )}
                  <p className="mt-3 text-xs text-[#A8A29E] leading-relaxed">{pack.subtitle}</p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between gap-3">
                  <span className="font-mono text-base font-semibold text-[#F4F1EC] tabular-nums">
                    ₹{pack.priceInr}
                  </span>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleBuyPack(pack)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {isLoading ? 'Adding...' : upiModeActive ? 'Pay via UPI' : 'Add Coins'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {user && paymentRequests.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EC] mb-4">
            Your UPI Payment Submissions
          </h2>
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#A8A29E]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Pack</th>
                  <th className="px-4 py-3 font-medium">UTR / Ref ID</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paymentRequests.map((pr) => (
                  <tr key={pr.id}>
                    <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                      {new Date(pr.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#F4F1EC]">
                      {pr.packLabel} ({(pr.coins + pr.bonusCoins).toLocaleString()} coins)
                    </td>
                    <td className="px-4 py-3 font-mono text-[#E5E0D8]">{pr.utr}</td>
                    <td className="px-4 py-3 font-mono text-right text-[#F4F1EC] tabular-nums">
                      ₹{pr.amountInr}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <span
                        className={
                          pr.status === 'approved'
                            ? 'text-emerald-400 font-semibold'
                            : pr.status === 'rejected'
                              ? 'text-rose-400'
                              : 'text-amber-300 font-semibold'
                        }
                      >
                        {pr.status === 'pending' ? 'Pending Owner Review' : pr.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-12">
        <h2 className="font-display text-xl font-semibold text-[#F4F1EC] mb-4">
          Transaction Ledger
        </h2>

        {!user ? (
          <div className="rounded-xl border border-white/10 bg-[#16141B] p-8 text-center">
            <p className="text-sm text-[#A8A29E] mb-4">
              Sign in to see your coin recharges, call debits, and creator earnings.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
            >
              Sign In
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#16141B] p-8 text-center text-sm text-[#A8A29E]">
            No wallet transactions recorded yet. Add a coin pack above to get started.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#A8A29E]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#F4F1EC]">{tx.description}</td>
                    <td className="px-4 py-3 font-mono text-[#A8A29E] whitespace-nowrap">
                      {tx.referenceId}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono font-semibold text-right whitespace-nowrap tabular-nums ${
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
    </section>
  );
};
