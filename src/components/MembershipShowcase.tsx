import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Gem,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MembershipPlan, PlatformSettings, PublicUser } from '../types';
import { UpiQrCode } from './UpiQrCode';

interface MembershipShowcaseProps {
  user: PublicUser | null;
  plans: MembershipPlan[];
  heroPosterUrl: string;
  settings: PlatformSettings | null;
  onOpenAuth: () => void;
  onSubscribe: (payload: {
    tierId: MembershipPlan['id'];
    utr?: string;
    note?: string;
  }) => Promise<void>;
}

export const MembershipShowcase: React.FC<MembershipShowcaseProps> = ({
  user,
  plans,
  heroPosterUrl,
  settings,
  onOpenAuth,
  onSubscribe,
}) => {
  const [loadingTierId, setLoadingTierId] = useState<string | null>(null);
  const [selectedUpiPlan, setSelectedUpiPlan] = useState<MembershipPlan | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (plans.length === 0) return null;

  const upiModeActive = Boolean(
    settings?.upiPaymentsEnabled &&
      (settings.upiId.trim().length > 0 || settings.scannerImageDataUrl)
  );

  const activeTier =
    user?.membershipTier && user.membershipTier !== 'none' ? user.membershipTier : null;

  const handleSelectPlan = async (plan: MembershipPlan) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setNotice(null);
    setError(null);

    if (upiModeActive) {
      setSelectedUpiPlan(plan);
      setUtrInput('');
      setNoteInput('');
      return;
    }

    setLoadingTierId(plan.id);
    try {
      await onSubscribe({ tierId: plan.id });
      setNotice(
        `${plan.name} VIP Membership activated! +${plan.monthlyBonusCoins} coins added & ${plan.callDiscountPercent}% call discount is now live.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to activate membership.');
    } finally {
      setLoadingTierId(null);
    }
  };

  const handleUpiMembershipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUpiPlan) return;
    setLoadingTierId(selectedUpiPlan.id);
    setNotice(null);
    setError(null);
    try {
      await onSubscribe({
        tierId: selectedUpiPlan.id,
        utr: utrInput.trim(),
        note: noteInput.trim(),
      });
      setNotice(
        `UTR "${utrInput.trim()}" submitted for ${selectedUpiPlan.name} Membership (₹${selectedUpiPlan.priceInr}). Owner approval will activate your VIP badge & coins.`
      );
      setSelectedUpiPlan(null);
      setUtrInput('');
      setNoteInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment.');
    } finally {
      setLoadingTierId(null);
    }
  };

  const handleCopyUpi = () => {
    if (!settings?.upiId) return;
    navigator.clipboard?.writeText(settings.upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 pt-5 pb-14">
      {/* Luxury Membership Hero Campaign Poster */}
      <motion.div
        data-keep-dark="true"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative mb-8 overflow-hidden rounded-[28px] border border-white/15 bg-[#12101A] shadow-2xl"
      >
        <div className="relative h-64 sm:h-80 w-full overflow-hidden">
          <img
            src={heroPosterUrl}
            alt="Milaap Privé Luxury Membership Campaign Poster"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />
          <div
            aria-hidden="true"
            className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-transparent via-white/15 to-transparent"
          />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 tracking-wide mb-2">
                <Crown className="h-4 w-4" />
                <span>Milaap Privé · VIP Membership Club</span>
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight text-balance">
                Unlock lower call rates, monthly coins & priority access.
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-white/80 max-w-lg">
                Save up to 30% on every live audio and video call while receiving guaranteed monthly coin drops and exclusive VIP profile status.
              </p>
            </div>

            {activeTier ? (
              <div className="rounded-2xl border border-amber-400/35 bg-black/55 backdrop-blur-xl px-4 py-3 text-xs text-white">
                <p className="font-semibold text-amber-300 capitalize">
                  Active Pass: {activeTier} VIP
                </p>
                <p className="mt-0.5 text-white/80 tabular-nums">
                  {user?.membershipDiscountPercent || 0}% Call Discount Live
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/20 bg-black/50 backdrop-blur-xl px-4 py-3 text-xs text-white/90">
                <p className="font-semibold">Instant Monthly Privileges</p>
                <p className="mt-0.5 text-white/70">Silver · Gold · Diamond</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300"
          >
            {notice}
          </motion.div>
        )}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3 Luxury Membership Poster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, index) => {
          const isCurrent = activeTier === plan.id;
          const isGold = plan.id === 'gold';
          const isDiamond = plan.id === 'diamond';

          return (
            <motion.article
              key={plan.id}
              data-keep-dark="true"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                delay: index * 0.07,
                duration: 0.32,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -6 }}
              className={`group relative flex flex-col overflow-hidden rounded-[28px] border bg-[#111018] shadow-2xl transition-shadow ${
                isGold
                  ? 'border-amber-400/45 shadow-amber-500/15'
                  : isDiamond
                    ? 'border-sky-400/40 shadow-sky-500/15'
                    : 'border-white/15'
              }`}
            >
              {/* Luxury 3:4 Poster Header */}
              <div className="relative aspect-[3/3.4] w-full overflow-hidden bg-gradient-to-br from-[#191625] to-[#0B0A10]">
                <img
                  src={plan.posterUrl}
                  alt={`${plan.name} VIP Membership Poster`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111018] via-black/40 to-black/15" />
                <div
                  aria-hidden="true"
                  className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/12 to-transparent"
                />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] font-semibold text-white/90">
                  <span className="inline-flex items-center gap-1.5 backdrop-blur-md bg-black/45 border border-white/15 rounded-xl px-2.5 py-1">
                    {isDiamond ? (
                      <Gem className="h-3.5 w-3.5 text-sky-300" />
                    ) : isGold ? (
                      <Crown className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-slate-300" />
                    )}
                    <span>{plan.badgeLabel}</span>
                  </span>

                  {(plan.isPopular || isCurrent) && (
                    <span
                      className={`rounded-xl px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur-md ${
                        isCurrent
                          ? 'bg-emerald-500/80 text-white'
                          : 'bg-[#FF2D55] text-white'
                      }`}
                    >
                      {isCurrent ? 'Active Pass' : 'Most Chosen'}
                    </span>
                  )}
                </div>

                <div className="absolute inset-x-5 bottom-4">
                  <h3 className="font-display text-2xl font-bold text-white">{plan.name}</h3>
                  <p className="mt-1 text-xs text-white/75 line-clamp-2">{plan.tagline}</p>
                </div>
              </div>

              {/* Membership Specs & Subscribe CTA */}
              <div className="flex flex-1 flex-col justify-between p-5 pt-3 space-y-5">
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
                    <div>
                      <span className="font-display text-3xl font-bold text-white tabular-nums">
                        ₹{plan.priceInr.toLocaleString()}
                      </span>
                      <span className="ml-1 text-xs text-white/60">/ 30 days</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                      +{plan.monthlyBonusCoins} Coins · -{plan.callDiscountPercent}% Calls
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-white/85">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <Check className="h-4 w-4 shrink-0 text-[#FF2D55] mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={loadingTierId === plan.id}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'border border-emerald-400/40 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/28'
                      : isGold
                        ? 'bg-gradient-to-r from-[#FF2D55] to-amber-500 text-white shadow-lg shadow-[#FF2D55]/25 hover:opacity-95'
                        : isDiamond
                          ? 'bg-gradient-to-r from-[#7C3AED] to-sky-500 text-white shadow-lg shadow-sky-500/20 hover:opacity-95'
                          : 'bg-white/12 text-white hover:bg-white/20 border border-white/15'
                  }`}
                >
                  <Crown className="h-4 w-4" />
                  <span>
                    {loadingTierId === plan.id
                      ? 'Activating...'
                      : isCurrent
                        ? 'Extend Pass (+30 Days)'
                        : upiModeActive
                          ? `Pay ₹${plan.priceInr} via UPI`
                          : `Unlock ${plan.name}`}
                  </span>
                </motion.button>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* UPI Checkout Modal for Membership when UPI Verification is enabled */}
      <AnimatePresence>
        {selectedUpiPlan && settings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Complete Membership UPI Payment"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="ios-glass relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedUpiPlan(null)}
                aria-label="Close Membership Checkout"
                className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
                <QrCode className="h-4 w-4" />
                <span>UPI VIP Membership Checkout</span>
              </div>

              <h3 className="mt-1 font-display text-2xl font-semibold text-[#F5F5F7]">
                {selectedUpiPlan.name} — ₹{selectedUpiPlan.priceInr}
              </h3>
              <p className="mt-1 text-xs text-[#9A9AA4]">
                Includes +{selectedUpiPlan.monthlyBonusCoins} coins & {selectedUpiPlan.callDiscountPercent}% call discount for 30 days.
              </p>

              <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                {settings.scannerImageDataUrl ? (
                  <img
                    src={settings.scannerImageDataUrl}
                    alt="Owner UPI Scanner QR"
                    className="h-40 w-40 rounded-2xl border border-white/15 bg-white object-contain p-1.5"
                  />
                ) : (
                  <UpiQrCode
                    upiId={settings.upiId}
                    payeeName={settings.payeeName}
                    amountInr={selectedUpiPlan.priceInr}
                    note={`${selectedUpiPlan.name} VIP Membership`}
                  />
                )}

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <p className="text-xs font-medium text-[#9A9AA4]">Pay to {settings.payeeName}</p>
                  {settings.upiId && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                      <span className="font-mono text-xs text-[#F5F5F7]">{settings.upiId}</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="text-[#FF2D55] hover:opacity-80"
                        aria-label="Copy UPI ID"
                      >
                        {copiedUpi ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  )}
                  <p className="text-[11px] text-[#9A9AA4]">
                    Pay exact ₹{selectedUpiPlan.priceInr} on GPay, PhonePe, or Paytm, then enter UTR below.
                  </p>
                </div>
              </div>

              <form onSubmit={handleUpiMembershipSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor="mem-utr" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    UTR / UPI Transaction ID
                  </label>
                  <input
                    id="mem-utr"
                    type="text"
                    required
                    minLength={6}
                    maxLength={50}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 418920394812"
                    className="w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mem-note" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Note (Optional)
                  </label>
                  <input
                    id="mem-note"
                    type="text"
                    maxLength={120}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Payer name or UPI app used"
                    className="w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={loadingTierId === selectedUpiPlan.id}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF2D55] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {loadingTierId === selectedUpiPlan.id
                      ? 'Submitting UTR...'
                      : 'Submit Payment for VIP Activation'}
                  </span>
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
